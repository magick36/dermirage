/**
 * Pinta los vasos con WebGL 2. Cada fotograma: la sombra de los vasos gruesos, el
 * resplandor de la onda (se pinta en pequeño, se desenfoca y se suma) y los vasos.
 */
import { type Cara, creaMalla, CUERPO, estiron, POR_VERTICE, type Vaso } from './geometria.ts'
import { SANGRE } from './sangre.ts'

export const MAX_ZONAS = 16
/** Bloques de texto por debajo de los cuales pasan los vasos. */
const MAX_TEXTOS = 4

/** Dónde cae el cuerpo dentro del lienzo, en píxeles CSS. */
export interface Encuadre {
  ancho: number
  alto: number
  /** Píxeles por unidad del dibujo (el cuerpo mide 1000 unidades). */
  escala: number
  x: number
  y: number
  /** Rectángulos de texto [izquierda, arriba, derecha, abajo]: los vasos pasan por debajo, atenuados. */
  textos: readonly (readonly [number, number, number, number])[]
}

export interface Objetivo {
  /** Por zona: parte de las ramas con sangre (0-1), o −1 si no hay casos para medirla. null: todas con sangre. */
  riego: ArrayLike<number> | null
  /** Por zona: 1 si está señalada. */
  foco: ArrayLike<number>
}

/**
 * El giro es el de una carta: el mismo que hace el CSS `perspective() rotateY()` sobre el
 * contorno, para que los vasos y el cuerpo giren a la vez.
 */
export const PERSPECTIVA = 1600
/** De 0 (de frente) a 1 (de espaldas): qué cara se ve y cuánto está girada, en grados. */
export const caraDe = (giro: number): Cara => (giro < 0.5 ? 'frente' : 'espalda')
export const gradosDe = (giro: number) => (giro < 0.5 ? giro : giro - 1) * 180

const COMUN = /* glsl */ `#version 300 es
precision highp float;
uniform float uAvance, uLargo, uCola, uFrente, uEco;
float golpe(float f) { return exp(-f * uCola) + exp(-(1. - f) * uFrente); }
/* La onda sale del corazón por las arterias y vuelve por las venas. */
float onda(float d, float vena) {
  float f = fract((uAvance + (vena > .5 ? d + uLargo * .5 : -d)) / uLargo);
  return min(1., golpe(f) + uEco * golpe(fract(f - .2)));
}
`

const VERTICES = `${COMUN}
layout(location = 0) in vec4 aSitio;  // x, y, normal
layout(location = 1) in vec4 aForma;  // lado, radio, distancia, umbral
layout(location = 2) in vec4 aTipo;   // vena, fase, zona, fuera
uniform vec2 uLienzo, uOrigen, uEstira;
uniform vec4 uGiro;                   // coseno, seno / perspectiva, altura del centro
uniform float uEscala, uDensidad, uMinimo, uLatido, uPase, uHayFoco, uFuera;
uniform float uRiego[${MAX_ZONAS}], uFoco[${MAX_ZONAS}], uDato[${MAX_ZONAS}];
uniform vec4 uFases;
out float vLado, vAncho, vTotal, vD, vVena, vLleno, vDato, vAlfa, vFino;
const float CUERPO = ${CUERPO}.;
void main() {
  int zona = int(aTipo.z);
  float foco = uFoco[zona];
  vLleno = 1. - smoothstep(-.03, .03, aForma.w - uRiego[zona]);
  vDato = uDato[zona];
  if (aTipo.w > .5 || aTipo.y < .5) vLleno = vDato = 1.;
  float golpeAqui = onda(aForma.z, aTipo.x) * vLleno * vDato;

  /* El cuerpo gira como una carta; lo que sale por los lados sigue pegado a él y al borde. */
  vec2 p = aSitio.xy;
  float cerca = 1. / (1. + p.x * uEscala * uGiro.y);
  float plano = uGiro.x;
  if (aTipo.w > .5 && abs(p.x) > CUERPO) {
    float resto = abs(p.x) - CUERPO;
    cerca = mix(1. / (1. + sign(p.x) * CUERPO * uEscala * uGiro.y), 1., smoothstep(0., 220., resto));
    p.x = sign(p.x) * (CUERPO * uGiro.x + resto * (p.x < 0. ? uEstira.x : uEstira.y));
    plano = 1.;
  } else p.x *= uGiro.x;

  float radio = aForma.y * uEscala * (1. + uLatido * golpeAqui) * (1. + .25 * foco);
  vAncho = max(radio, uMinimo);
  vFino = min(1., radio / uMinimo);
  vTotal = uPase < 1.5 ? vAncho + 1. : vAncho * 1.6 + 6. * uDensidad;
  vLado = aForma.x;
  vD = aForma.z;
  vVena = aTipo.x;

  vAlfa = aTipo.w > .5 ? uFuera : uFases[int(aTipo.y)];
  vAlfa *= mix(1., mix(.5, 1.15, foco), uHayFoco * (aTipo.w > .5 ? .8 : 1.));
  if (uPase > 1.5 && (aTipo.y > .5 || aTipo.w > .5)) vAlfa = 0.;

  vec2 q = p * uEscala + aSitio.zw * vec2(plano, 1.) * aForma.x * vTotal;
  q = vec2(q.x * cerca, (q.y - uGiro.z) * cerca + uGiro.z) + uOrigen;
  if (uPase > 1.5) q += vec2(1., 3.5) * uDensidad;
  gl_Position = vec4(q / uLienzo * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`

const PIXELES = `${COMUN}
in float vLado, vAncho, vTotal, vD, vVena, vLleno, vDato, vAlfa, vFino;
uniform vec3 uArteriaCerca, uArteriaLejos, uVenaCerca, uVenaLejos, uVacio, uSinDato, uOndaArteria, uOndaVena, uSombra;
uniform float uPase, uOnda, uSombraAlfa, uVolumen, uReflejo, uDensidad;
uniform vec2 uLienzo;
uniform vec4 uTextos[${MAX_TEXTOS}];
out vec4 color;
void main() {
  if (vAlfa <= .001) discard;
  float e = vLado * vTotal;          // px desde el eje
  float s = clamp(e / vAncho, -1., 1.);
  float p = onda(vD, vVena) * vLleno * vDato;
  vec3 c;
  float a = (1. - smoothstep(vAncho - .5, vAncho + .5, abs(e))) * vFino;
  float grueso = smoothstep(.8, 3., vAncho / uDensidad);
  if (uPase < .5) {
    float lejos = smoothstep(0., 1., vD / 820.);
    c = vVena > .5 ? mix(uVenaCerca, uVenaLejos, lejos) : mix(uArteriaCerca, uArteriaLejos, lejos);
    c = mix(c, vVena > .5 ? uOndaVena : uOndaArteria, p * uOnda);
    c *= 1. - uVolumen * grueso * pow(abs(s), 3.);
    c += uReflejo * grueso * smoothstep(.45, 0., abs(s + .32)) * vLleno;
    c = mix(uSinDato, mix(uVacio, c, vLleno), vDato);
    a *= mix(.6, mix(1.6, 1., vLleno), vDato);   // lo azul, algo más firme: las ramas finas apenas se verían
  } else if (uPase < 1.5) {
    c = vVena > .5 ? uOndaVena : uOndaArteria;   // solo la luz de la onda, para el resplandor
    a *= p;
  } else {
    float q = abs(vLado);
    c = uSombra;
    a = exp(-q * q * 4.5) * (1. - q * q) * uSombraAlfa * vLleno * vDato;
  }
  /* Bajo el texto, los vasos se atenúan para que se lea. */
  vec2 px = vec2(gl_FragCoord.x, uLienzo.y - gl_FragCoord.y);
  vec2 borde = vec2(56., 36.) * uDensidad;
  a *= vAlfa;
  for (int i = 0; i < ${MAX_TEXTOS}; i++) {
    vec4 t = uTextos[i];
    vec2 dentro = smoothstep(t.xy - borde, t.xy, px) * (1. - smoothstep(t.zw, t.zw + borde, px));
    a *= 1. - .88 * dentro.x * dentro.y;
  }
  a = clamp(a, 0., 1.);
  color = vec4(clamp(c, 0., 1.) * a, a);
}`

/** Un triángulo que cubre todo el lienzo. */
const TODO = /* glsl */ `#version 300 es
out vec2 vUv;
void main() {
  vUv = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  gl_Position = vec4(vUv * 2. - 1., 0., 1.);
}`

const DESENFOCA = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uLuz;
uniform vec2 uPaso;
out vec4 color;
void main() {
  color = texture(uLuz, vUv) * .2270270;
  color += (texture(uLuz, vUv + uPaso * 1.3846154) + texture(uLuz, vUv - uPaso * 1.3846154)) * .3162162;
  color += (texture(uLuz, vUv + uPaso * 3.2307692) + texture(uLuz, vUv - uPaso * 3.2307692)) * .0702703;
}`

const SUMA = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uLuz;
uniform float uHalo;
out vec4 color;
void main() {
  vec4 l = texture(uLuz, vUv) * uHalo;
  l = 1. - exp(-l);   // no se quema aunque se junten muchos vasos
  float grano = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  color = vec4(max(vec3(0.), l.rgb + grano * smoothstep(0., .01, l.a)), max(l.a, 0.));
}`

/** El resplandor se calcula a la cuarta parte de tamaño: es luz difusa y cuesta 16 veces menos. */
const REDUCCION = 4

/** Los uniformes de los vasos que salen tal cual de SANGRE y no cambian nunca. */
const COLORES = ['arteriaCerca', 'arteriaLejos', 'venaCerca', 'venaLejos', 'vacio', 'sinDato', 'ondaArteria', 'ondaVena', 'sombra'] as const
const VALORES = ['onda', 'latido', 'sombraAlfa', 'volumen', 'reflejo', 'fuera', 'largo', 'cola', 'frente', 'eco'] as const
const uniforme = (c: string) => 'u' + c[0]!.toUpperCase() + c.slice(1)

export class Pintor {
  private readonly lienzo: HTMLCanvasElement
  private readonly gl: WebGL2RenderingContext
  /** Cada cara con su malla y, cuando está en la tarjeta gráfica, su cinta. */
  private readonly mallas = new Map<Cara, { malla: ReturnType<typeof creaMalla>; cinta: WebGLVertexArrayObject | null }>()
  private programas: Record<'vasos' | 'desenfoca' | 'suma', WebGLProgram> | null = null
  private sitios = new Map<string, WebGLUniformLocation | null>()
  private nada: WebGLVertexArrayObject | null = null
  private luces: { textura: WebGLTexture; marco: WebGLFramebuffer }[] = []
  /** Con 16 bits por color, el resplandor se apaga sin escalones. */
  private fina = false
  private encuadre: Encuadre | null = null
  private objetivo: Objetivo | null = null
  private giro = 0
  private riego = new Float32Array(MAX_ZONAS).fill(1)
  private dato = new Float32Array(MAX_ZONAS).fill(1)
  private foco = new Float32Array(MAX_ZONAS)
  private hayFoco = 0
  private hayRiego = 0
  private avance = 150
  private turno = 0
  private antes = 0
  private enMarcha = false
  private quieto = false

  /** Devuelve null si el navegador no puede con WebGL 2. */
  static crea(lienzo: HTMLCanvasElement): Pintor | null {
    const gl = lienzo.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' })
    if (!gl) return null
    const p = new Pintor(lienzo, gl)
    return p.prepara() ? p : null
  }

  private constructor(lienzo: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.lienzo = lienzo
    this.gl = gl
    lienzo.addEventListener('webglcontextlost', this.pierde)
    lienzo.addEventListener('webglcontextrestored', this.recupera)
  }

  private readonly pierde = (e: Event) => {
    e.preventDefault()
    cancelAnimationFrame(this.turno)
  }
  private readonly recupera = () => {
    if (this.prepara()) this.pide()
  }

  private compila(vertices: string, pixeles: string): WebGLProgram | null {
    const gl = this.gl
    const p = gl.createProgram()
    for (const [tipo, codigo] of [[gl.VERTEX_SHADER, vertices], [gl.FRAGMENT_SHADER, pixeles]] as const) {
      const s = gl.createShader(tipo)
      if (!s) return null
      gl.shaderSource(s, codigo)
      gl.compileShader(s)
      gl.attachShader(p, s)
      if (import.meta.env.DEV && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
    }
    gl.linkProgram(p)
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null
  }

  private prepara(): boolean {
    const gl = this.gl
    const vasos = this.compila(VERTICES, PIXELES)
    const desenfoca = this.compila(TODO, DESENFOCA)
    const suma = this.compila(TODO, SUMA)
    if (!vasos || !desenfoca || !suma) return false
    this.programas = { vasos, desenfoca, suma }
    this.sitios.clear()
    this.luces = []
    this.lienzo.width = 0
    this.fina = !!(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float'))
    this.nada = gl.createVertexArray()
    for (const cara of this.mallas.keys()) this.sube(cara)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.useProgram(vasos)
    for (const c of COLORES) gl.uniform3fv(this.u(uniforme(c)), SANGRE[c].map((n) => n / 255))
    for (const c of VALORES) gl.uniform1f(this.u(uniforme(c)), SANGRE[c])
    return true
  }

  /** Lleva la malla de una cara a la tarjeta gráfica. */
  private sube(cara: Cara) {
    const gl = this.gl
    const m = this.mallas.get(cara)!
    m.cinta = gl.createVertexArray()
    gl.bindVertexArray(m.cinta)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, m.malla.vertices, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.malla.indices, gl.STATIC_DRAW)
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, POR_VERTICE * 4, i * 16)
    }
    gl.bindVertexArray(null)
  }

  carga(cara: Cara, vasos: readonly Vaso[]) {
    if (this.mallas.has(cara)) return
    this.mallas.set(cara, { malla: creaMalla(vasos), cinta: null })
    if (this.programas && !this.gl.isContextLost()) this.sube(cara)
    this.despierta()
  }

  /** De 0 (de frente) a 1 (de espaldas). */
  gira(giro: number) {
    this.giro = giro
    this.despierta()
  }

  /** Dos lienzos pequeños para desenfocar la luz de uno a otro. */
  private creaLuces(w: number, h: number) {
    const gl = this.gl
    for (const l of this.luces) {
      gl.deleteTexture(l.textura)
      gl.deleteFramebuffer(l.marco)
    }
    this.luces = [0, 1].map(() => {
      const textura = gl.createTexture()
      const marco = gl.createFramebuffer()
      gl.bindTexture(gl.TEXTURE_2D, textura)
      if (this.fina) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      for (const lado of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, lado, gl.CLAMP_TO_EDGE)
      for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR)
      gl.bindFramebuffer(gl.FRAMEBUFFER, marco)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textura, 0)
      return { textura, marco }
    })
  }

  private u(nombre: string, programa: WebGLProgram = this.programas!.vasos) {
    const clave = programa === this.programas!.vasos ? nombre : `${programa === this.programas!.suma ? 's' : 'd'}.${nombre}`
    if (!this.sitios.has(clave)) this.sitios.set(clave, this.gl.getUniformLocation(programa, nombre))
    return this.sitios.get(clave)!
  }

  encuadra(e: Encuadre) {
    this.encuadre = e
    this.despierta()
  }

  /** Lo que hay que enseñar. El cambio es gradual, salvo la primera vez o en modo quieto. */
  apunta(o: Objetivo) {
    const primera = this.objetivo === null
    this.objetivo = o
    if (primera || this.quieto) this.acerca(1)
    this.despierta()
  }

  /** `quieto`: sin ondas ni transiciones (prefers-reduced-motion). */
  anima(enMarcha: boolean, quieto: boolean) {
    this.quieto = quieto
    this.enMarcha = enMarcha && !quieto
    if (quieto) {
      this.avance = 150
      this.acerca(1)
    }
    this.pide()
  }

  /** Si ya está en marcha, el próximo fotograma recoge el cambio sin perder el ritmo del latido. */
  private despierta() {
    if (!this.enMarcha) this.pide()
  }

  private pide() {
    cancelAnimationFrame(this.turno)
    this.antes = 0
    this.turno = requestAnimationFrame(this.fotograma)
  }

  private readonly fotograma = (ahora: number) => {
    // En pantallas de 120 o 144 Hz pinta uno de cada dos: se ve igual y gasta la mitad.
    if (this.enMarcha && this.antes && ahora - this.antes < 10.9) {
      this.turno = requestAnimationFrame(this.fotograma)
      return
    }
    const dt = this.antes ? Math.min(0.05, (ahora - this.antes) / 1000) : 0
    this.antes = ahora
    if (dt > 0) this.acerca(1 - Math.exp(-dt * 5.5))
    if (this.enMarcha) this.avance += dt * SANGRE.velocidad
    this.pinta()
    if (this.enMarcha) this.turno = requestAnimationFrame(this.fotograma)
  }

  /** Acerca lo que se ve a lo que se pide, en la proporción k. */
  private acerca(k: number) {
    const o = this.objetivo
    if (!o) return
    this.hayRiego += ((o.riego ? 1 : 0) - this.hayRiego) * k
    let hay = 0
    for (let i = 0; i < MAX_ZONAS; i++) {
      const foco = o.foco[i] ?? 0
      hay = Math.max(hay, foco)
      this.foco[i]! += (foco - this.foco[i]!) * Math.min(1, k * 2)
      const riego = o.riego?.[i] ?? 1
      this.dato[i]! += ((riego < 0 ? 0 : 1) - this.dato[i]!) * k
      // La sangre se va despacio: es lo que hay que ver.
      if (riego >= 0) this.riego[i]! += (riego - this.riego[i]!) * (k === 1 ? 1 : k * 0.55)
    }
    this.hayFoco += (hay - this.hayFoco) * Math.min(1, k * 2)
  }

  private pinta() {
    const { gl, encuadre: e, programas } = this
    const cara = this.mallas.get(caraDe(this.giro))
    if (!cara?.cinta || !e || !this.objetivo || !programas || gl.isContextLost() || e.ancho < 1 || e.alto < 1) return
    // Nitidez de pantalla retina, con un tope para no ahogar a un móvil o a un monitor enorme.
    const densidad = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5_500_000 / (e.ancho * e.alto)))
    const w = Math.round(e.ancho * densidad)
    const h = Math.round(e.alto * densidad)
    const lw = Math.ceil(w / REDUCCION)
    const lh = Math.ceil(h / REDUCCION)
    if (this.lienzo.width !== w || this.lienzo.height !== h) {
      this.lienzo.width = w
      this.lienzo.height = h
      this.creaLuces(lw, lh)
    }

    gl.useProgram(programas.vasos)
    gl.uniform1f(this.u('uAvance'), this.avance)
    gl.uniform1f(this.u('uHayFoco'), this.hayFoco)
    gl.uniform1fv(this.u('uRiego'), this.riego)
    gl.uniform1fv(this.u('uFoco'), this.foco)
    gl.uniform1fv(this.u('uDato'), this.dato)
    gl.uniform4fv(this.u('uFases'), SANGRE.fases.map((f, i) => f + (SANGRE.fasesRiego[i]! - f) * this.hayRiego))
    const angulo = (gradosDe(this.giro) * Math.PI) / 180
    const coseno = Math.cos(angulo)
    gl.uniform2f(this.u('uEstira'), estiron(e.x, e.escala, coseno), estiron(e.ancho - e.x, e.escala, coseno))
    const textos = Array.from({ length: MAX_TEXTOS }, (_, i) => e.textos[i] ?? [-999, -999, -998, -998]).flat()

    const vasos = (pase: number, k: number) => {
      gl.useProgram(programas.vasos)
      gl.bindVertexArray(cara.cinta)
      gl.uniform2f(this.u('uLienzo'), w * (k / densidad), h * (k / densidad))
      gl.uniform2f(this.u('uOrigen'), e.x * k, e.y * k)
      gl.uniform1f(this.u('uEscala'), e.escala * k)
      gl.uniform4f(this.u('uGiro'), coseno, Math.sin(angulo) / (PERSPECTIVA * k), 500 * e.escala * k, 0)
      gl.uniform1f(this.u('uDensidad'), k)
      gl.uniform1f(this.u('uMinimo'), Math.max(0.5 * k, 0.5))
      gl.uniform4fv(this.u('uTextos'), textos.map((v) => v * k))
      gl.uniform1f(this.u('uPase'), pase)
      gl.drawElements(gl.TRIANGLES, cara.malla.indices.length, gl.UNSIGNED_INT, 0)
    }
    const borra = () => {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    }

    {
      gl.viewport(0, 0, lw, lh)
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.luces[0]!.marco)
      borra()
      vasos(1, densidad / REDUCCION)
      gl.disable(gl.BLEND)
      gl.useProgram(programas.desenfoca)
      gl.bindVertexArray(this.nada)
      // Cuatro vueltas cada vez más anchas: juntas dan un desenfoque redondo, sin bordes cuadrados.
      const paso = (SANGRE.haloRadio * densidad) / REDUCCION / 6
      for (const k of [paso, paso * 1.5, paso * 2, paso * 2.5])
        for (const [de, a, x, y] of [[0, 1, k / lw, 0], [1, 0, 0, k / lh]] as const) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, this.luces[a]!.marco)
          gl.bindTexture(gl.TEXTURE_2D, this.luces[de]!.textura)
          gl.uniform2f(this.u('uPaso', programas.desenfoca), x, y)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
        }
      gl.enable(gl.BLEND)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    }

    gl.viewport(0, 0, w, h)
    borra()
    vasos(2, densidad)
    gl.useProgram(programas.suma)
    gl.bindVertexArray(this.nada)
    gl.bindTexture(gl.TEXTURE_2D, this.luces[0]!.textura)
    gl.uniform1f(this.u('uHalo', programas.suma), SANGRE.halo)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    vasos(0, densidad)
  }

  destruye() {
    cancelAnimationFrame(this.turno)
    this.enMarcha = false
    this.lienzo.removeEventListener('webglcontextlost', this.pierde)
    this.lienzo.removeEventListener('webglcontextrestored', this.recupera)
  }
}
