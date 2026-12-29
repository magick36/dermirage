import { type KeyboardEvent, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { localizacionesDe, type Localizacion, REGION_DE, type Region, type Zona } from '../datos/vocabulario.ts'
import type { Cara } from './geometria.ts'
import { pintaQuieto } from './lienzo2d.ts'
import { caraDe, type Encuadre, gradosDe, MAX_ZONAS, PERSPECTIVA, Pintor } from './pintor.ts'
import { type Dibujo, useDibujo, useMovimientoReducido } from './usos.ts'

const ALTO_CUERPO = 1000
const ANCHO_CUERPO = 420
/** La espalda se trae un poco después de pintar el frente, para que el primer giro no espere. */
const ESPERA_ESPALDA = 2500

export interface PropsSilueta {
  /** La cara que se quiere ver. Al cambiar, el cuerpo gira como una carta. */
  cara: Cara
  /** Parte de las ramas con sangre en cada región (0-1); una región que falta no tiene casos. Sin él, todo tiene sangre. */
  riego?: Partial<Record<Region, number>> | null
  /** Lo que se ilumina. */
  luz: Zona | null
  /** Lo que está elegido (se anuncia como pulsado). */
  elegida: Zona | null
  alSenalar: (zona: Localizacion | null) => void
  alElegir: (zona: Localizacion) => void
  nombre: (cara: Cara) => string
  nombreZona: (zona: Localizacion) => string
}

/**
 * Ocupa todo su contenedor. Dentro del `[data-escenario]` que lo rodea, unos atributos dicen
 * cómo se reparte el sitio: `data-hueco` en el elemento donde va el cuerpo y `data-velo` en
 * los textos por debajo de los cuales pasan los vasos, atenuados.
 */
export function Silueta(props: PropsSilueta) {
  const frente = useDibujo('frente')
  return frente ? <Cuerpo {...props} frente={frente} /> : null
}

function Cuerpo({ cara, riego, luz, elegida, alSenalar, alElegir, nombre, nombreZona, frente }: PropsSilueta & { frente: Dibujo }) {
  const caja = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const fondo = useRef<SVGSVGElement>(null)
  const dianas = useRef<SVGSVGElement>(null)
  const pintor = useRef<Pintor | null>(null)
  const giro = useRef(0)
  const medido = useRef<Encuadre | null>(null)
  const [sinGl, ponSinGl] = useState(false)
  const [encuadre, ponEncuadre] = useState<Encuadre | null>(null)
  const [vista, ponVista] = useState<Cara>('frente')
  const [conEspalda, ponConEspalda] = useState(false)
  const quieto = useMovimientoReducido()
  const id = useId()

  const espalda = useDibujo('espalda', conEspalda || cara === 'espalda')
  useEffect(() => {
    const t = setTimeout(() => ponConEspalda(true), ESPERA_ESPALDA)
    return () => clearTimeout(t)
  }, [])
  const dibujo = vista === 'espalda' && espalda ? espalda : frente
  const { datos } = dibujo

  useLayoutEffect(() => {
    const contenedor = caja.current?.parentElement
    const escenario = contenedor?.closest('[data-escenario]')
    const hueco = escenario?.querySelector('[data-hueco]')
    if (!contenedor || !escenario || !hueco) return
    const textos = [...escenario.querySelectorAll('[data-velo]')]
    const mide = (porDesplazar = false) => {
      const c = contenedor.getBoundingClientRect()
      const h = hueco.getBoundingClientRect()
      const escala = Math.min(h.height / ALTO_CUERPO, h.width / ANCHO_CUERPO)
      const e: Encuadre = {
        ancho: c.width,
        alto: c.height,
        escala,
        x: h.left - c.left + h.width / 2,
        y: h.top - c.top + (h.height - escala * ALTO_CUERPO) / 2,
        textos: textos
          .map((t) => t.getBoundingClientRect())
          .filter((t) => t.width > 0 && t.height > 0 && t.bottom > c.top && t.top < c.bottom)
          .map((t) => [t.left - c.left, t.top - c.top, t.right - c.left, t.bottom - c.top] as const),
      }
      const antes = medido.current
      medido.current = e
      // Si solo se han movido los textos, basta con decírselo al pintor. El dibujo quieto (sin
      // WebGL) hay que repetirlo entero: se hace cuando cambia un texto, no al desplazar la página.
      const igual = antes && (['ancho', 'alto', 'escala', 'x', 'y'] as const).every((k) => Math.abs(antes[k] - e[k]) < 0.05)
      if (igual && pintor.current) pintor.current.encuadra(e)
      else if (!igual || !porDesplazar) ponEncuadre(e)
    }
    let turno = 0
    const alDesplazar = () => {
      cancelAnimationFrame(turno)
      turno = requestAnimationFrame(() => mide(true))
    }
    const o = new ResizeObserver(() => mide())
    for (const e of [contenedor, hueco, ...textos]) o.observe(e)
    addEventListener('scroll', alDesplazar, { passive: true })
    mide()
    return () => {
      o.disconnect()
      cancelAnimationFrame(turno)
      removeEventListener('scroll', alDesplazar)
    }
  }, [])

  useEffect(() => {
    const p = lienzo.current && Pintor.crea(lienzo.current)
    pintor.current = p
    if (!p) ponSinGl(true)
    p?.gira(giro.current)
    return () => {
      p?.destruye()
      pintor.current = null
    }
  }, [])
  useEffect(() => pintor.current?.carga('frente', frente.vasos), [frente])
  useEffect(() => {
    if (espalda) pintor.current?.carga('espalda', espalda.vasos)
  }, [espalda])

  const objetivo = useMemo(() => {
    const r = new Float32Array(MAX_ZONAS)
    const f = new Float32Array(MAX_ZONAS)
    const encendidas: readonly Localizacion[] = luz ? localizacionesDe(luz) : []
    // El orden de las zonas es el mismo en las dos caras.
    frente.datos.orden.forEach((z, i) => {
      const region = REGION_DE[z]
      r[i] = (region && riego?.[region]) ?? -1
      f[i] = encendidas.includes(z) ? 1 : 0
    })
    return { riego: riego ? r : null, foco: f }
  }, [frente, riego, luz])

  useEffect(() => {
    if (encuadre) pintor.current?.encuadra(encuadre)
  }, [encuadre])
  useEffect(() => pintor.current?.apunta(objetivo), [objetivo])
  useEffect(() => {
    if (sinGl && lienzo.current && encuadre) pintaQuieto(lienzo.current, dibujo.vasos, encuadre, objetivo)
  }, [sinGl, dibujo, encuadre, objetivo])

  // Fuera de la pantalla no se pinta: ahorra batería.
  useEffect(() => {
    const c = caja.current
    if (!c) return
    const o = new IntersectionObserver(([e]) => pintor.current?.anima(e!.isIntersecting, quieto))
    o.observe(c)
    return () => o.disconnect()
  }, [quieto])

  // El giro. Cambia de dibujo a mitad de camino, cuando el cuerpo está de canto y no se ve.
  useEffect(() => {
    const meta = cara === 'espalda' ? 1 : 0
    if (giro.current === meta || (meta === 1 && !espalda)) return
    const coloca = (g: number) => {
      giro.current = g
      pintor.current?.gira(g)
      const grados = gradosDe(g)
      for (const s of [fondo.current, dianas.current]) if (s) s.style.transform = grados ? `perspective(${PERSPECTIVA}px) rotateY(${grados}deg)` : ''
      ponVista(caraDe(g))
    }
    if (quieto || sinGl) return coloca(meta)
    let vigente = true
    let para = () => {}
    void import('framer-motion/dom').then(({ animate }) => {
      if (!vigente) return
      const giroVivo = animate(giro.current, meta, { duration: 0.9 * Math.max(0.4, Math.abs(meta - giro.current)), ease: [0.6, 0, 0.25, 1], onUpdate: coloca })
      para = () => giroVivo.stop()
    })
    return () => {
      vigente = false
      para()
    }
  }, [cara, espalda, quieto, sinGl])

  const sitio = encuadre ? `translate(${encuadre.x} ${encuadre.y}) scale(${encuadre.escala})` : undefined
  const eje = encuadre ? { transformOrigin: `${encuadre.x}px ${encuadre.y + (ALTO_CUERPO / 2) * encuadre.escala}px` } : undefined
  const zonas = Object.entries(datos.zonas) as [Localizacion, { d: string }][]
  const nombres = zonas.map(([z]) => z)
  const esta = (z: Localizacion, donde: Zona | null) => !!donde && localizacionesDe(donde).includes(z)

  // Con el tabulador se entra una vez en el cuerpo; dentro, las flechas van de una zona a otra.
  const [ultima, ponUltima] = useState<Localizacion | null>(null)
  const parada = nombres.find((z) => z === ultima) ?? nombres.find((z) => esta(z, elegida)) ?? nombres[0]
  const teclea = (e: KeyboardEvent<SVGPathElement>, z: Localizacion) => {
    const i = nombres.indexOf(z)
    const destino = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: nombres.length - 1 }[e.key]
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      alElegir(z)
    } else if (destino !== undefined) {
      e.preventDefault()
      const n = (destino + nombres.length) % nombres.length
      ;(e.currentTarget.parentElement?.children[n] as SVGPathElement | undefined)?.focus()
    }
  }

  return (
    <div ref={caja} className="silueta">
      <svg ref={fondo} aria-hidden="true" style={eje}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="cuerpo-arriba" />
            <stop offset="1" className="cuerpo-abajo" />
          </linearGradient>
        </defs>
        <g transform={sitio}>
          <path className="cuerpo" d={datos.contorno} fill={`url(#${id})`} />
          {zonas.map(([z, { d }]) => (
            <path key={z} className="zona-luz" d={d} data-activa={esta(z, luz) || undefined} />
          ))}
        </g>
      </svg>
      <canvas ref={lienzo} aria-hidden="true" />
      <svg ref={dianas} role="group" aria-label={nombre(vista)} style={eje}>
        <g transform={sitio}>
          {zonas.map(([z, { d }]) => (
            <path
              key={z}
              d={d}
              className="zona"
              data-pequena={z === 'ear' || undefined}
              role="button"
              tabIndex={z === parada ? 0 : -1}
              aria-label={nombreZona(z)}
              aria-pressed={esta(z, elegida)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && alSenalar(z)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && alSenalar(null)}
              onClick={() => alElegir(z)}
              onFocus={(e) => {
                ponUltima(z)
                if (e.currentTarget.matches(':focus-visible')) alSenalar(z)
              }}
              onBlur={() => alSenalar(null)}
              onKeyDown={(e) => teclea(e, z)}
            />
          ))}
        </g>
      </svg>
    </div>
  )
}
