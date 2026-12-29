/**
 * Hace crecer los vasos dentro del cuerpo. Parte del trazado principal y añade ramas con
 * «colonización del espacio» (Runions et al., 2007), el mismo algoritmo con el que se
 * simulan los nervios de las hojas: se reparten puntos que «piden sangre» y cada vaso
 * crece hacia los que tiene más cerca, en tres pasadas (gruesa, media y fina).
 */
import { type Cara, rejilla, zona, type Zona } from './cuerpo.ts'
import { type Linea, SALIDAS, type Tipo, TRAZADO } from './trazado.ts'

export interface Cadena {
  tipo: Tipo
  /** 0 = trazado principal; 1, 2 y 3 = ramas gruesas, medias y finas. */
  fase: number
  /** Cadena de la que nace (−1 si sale del corazón). */
  madre: number
  zona: Zona | 'fuera'
  puntos: { x: number; y: number; r: number; d: number }[]
}

function azar(semilla: number) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Reparto en casillas para buscar vecinos deprisa. */
class Casillas {
  private readonly m = new Map<number, number[]>()
  private readonly lado: number
  constructor(lado: number) {
    this.lado = lado
  }
  private clave(i: number, j: number) {
    return (i + 2048) * 8192 + (j + 2048)
  }
  mete(id: number, x: number, y: number) {
    const k = this.clave(Math.floor(x / this.lado), Math.floor(y / this.lado))
    const l = this.m.get(k)
    if (l) l.push(id)
    else this.m.set(k, [id])
  }
  cerca(x: number, y: number, radio: number, f: (id: number) => void) {
    const n = Math.ceil(radio / this.lado)
    const ci = Math.floor(x / this.lado)
    const cj = Math.floor(y / this.lado)
    for (let i = ci - n; i <= ci + n; i++)
      for (let j = cj - n; j <= cj + n; j++) {
        const l = this.m.get(this.clave(i, j))
        if (l) for (const id of l) f(id)
      }
  }
}

function suaviza(linea: Linea, paso: number): [number, number][] {
  const fino: [number, number][] = []
  for (let i = 0; i < linea.length - 1; i++) {
    const p1 = linea[i]!
    const p2 = linea[i + 1]!
    const p0 = linea[i - 1] ?? p1
    const p3 = linea[i + 2] ?? p2
    for (let s = 0; s < 16; s++) {
      const t = s / 16
      const eje = (k: 0 | 1) =>
        0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
          (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)
      fino.push([eje(0), eje(1)])
    }
  }
  const fin = linea[linea.length - 1]!
  fino.push([fin[0], fin[1]])
  const salida: [number, number][] = [fino[0]!]
  let resto = paso
  for (let i = 1; i < fino.length; i++) {
    let [ax, ay] = fino[i - 1]!
    const [bx, by] = fino[i]!
    let l = Math.hypot(bx - ax, by - ay)
    while (l >= resto) {
      ax += ((bx - ax) * resto) / l
      ay += ((by - ay) * resto) / l
      salida.push([ax, ay])
      l = Math.hypot(bx - ax, by - ay)
      resto = paso
    }
    resto -= l
  }
  return salida
}

export interface Opciones {
  semilla?: number
  paso?: number
  /** Separación entre los puntos que piden sangre en la pasada fina: menos = más tupido. */
  finura?: number
}

export function creceVasos(cara: Cara, { semilla = 7, paso = 2.4, finura = 5.4 }: Opciones = {}) {
  const r = rejilla(cara)
  const rnd = azar(semilla)
  const cadenas: Cadena[] = []
  const f1 = rnd() * 9
  const f2 = rnd() * 9
  const ondula = (x: number, y: number): [number, number] => {
    const l = x < 0 ? 2.1 : 0
    return [
      x + 1.5 * (Math.sin(y / 31 + f1 + l * 2) + 0.7 * Math.sin(y / 12 + f2 + l)) * Math.min(1, Math.abs(y - 236) / 40),
      y + 1.2 * (Math.sin(x / 27 + f2 + l) + 0.5 * Math.sin(x / 11 + f1)) * Math.min(1, Math.abs(x) / 30),
    ]
  }
  /** Hacia dónde queda el interior del cuerpo. */
  const adentro = (x: number, y: number): [number, number] => {
    const gx = r.leer(x + 1, y) - r.leer(x - 1, y)
    const gy = r.leer(x, y + 1) - r.leer(x, y - 1)
    const l = Math.hypot(gx, gy) || 1
    return [-gx / l, -gy / l]
  }

  for (const tipo of ['vena', 'arteria'] as const) {
    const X: number[] = []
    const Y: number[] = []
    const padre: number[] = []
    const fase: number[] = []
    const fuera: boolean[] = []
    /** Hacia dónde corre la sangre en cada nodo (vector unitario). */
    const DX: number[] = []
    const DY: number[] = []
    const nodos = new Casillas(12)
    const anade = (x: number, y: number, p: number, f: number, ext = false) => {
      const id = X.length
      X.push(x)
      Y.push(y)
      padre.push(p)
      fase.push(f)
      fuera.push(ext)
      let dx = 0
      let dy = 0
      if (p >= 0) {
        const l = Math.hypot(x - X[p]!, y - Y[p]!) || 1
        dx = ((x - X[p]!) / l) * 0.6 + DX[p]! * 0.4
        dy = ((y - Y[p]!) / l) * 0.6 + DY[p]! * 0.4
        const m = Math.hypot(dx, dy) || 1
        dx /= m
        dy /= m
      }
      DX.push(dx)
      DY.push(dy)
      nodos.mete(id, x, y)
      return id
    }
    const masCercano = (x: number, y: number, radio: number) => {
      let mejor = -1
      let dm = radio
      nodos.cerca(x, y, radio, (id) => {
        const d = Math.hypot(X[id]! - x, Y[id]! - y)
        if (d < dm) {
          dm = d
          mejor = id
        }
      })
      return mejor
    }
    const traza = (linea: Linea, signo: 1 | -1, ext = false) => {
      const pts = suaviza(linea.map(([x, y]) => [x * signo, y] as const), paso)
      let p = -1
      let saltoX = 0
      let saltoY = 0
      const enganche = ext ? 26 : 9
      pts.forEach(([x0, y0], i) => {
        const [x1, y1] = ext ? ([x0, y0 + (signo < 0 ? 7 * Math.sin(x0 / 90) : 0)] as const) : ondula(x0, y0)
        if (i === 0) {
          p = X.length === 0 ? anade(x1, y1, -1, 0) : masCercano(x1, y1, 40)
          if (p < 0) p = anade(x1, y1, 0, 0)
          saltoX = X[p]! - x1
          saltoY = Y[p]! - y1
          return
        }
        // El desfase con el vaso madre se reparte en los primeros pasos: sin codos.
        const k = Math.max(0, 1 - i / enganche) ** 2
        const x = x1 + saltoX * k
        const y = y1 + saltoY * k
        if (!ext && r.leer(x, y) > -0.8) return
        if (Math.hypot(X[p]! - x, Y[p]! - y) < paso * 0.5) return
        p = anade(x, y, p, 0, ext)
      })
    }
    TRAZADO[cara].centrales[tipo].forEach((l) => traza(l, 1))
    TRAZADO[cara].pares[tipo].forEach((l) => {
      traza(l, 1)
      traza(l, -1)
    })

    interface Pasada {
      sep: number
      influencia: number
      muerte: number
      /** Franja limpia alrededor de lo ya trazado: evita las ramitas que parecen púas. */
      hueco: number
      f: number
      /** Cuánto le cuesta a una rama salir de lado: más alto = ramas más largas y tendidas. */
      sesgo: number
    }
    const coloniza = ({ sep, influencia, muerte, hueco, f, sesgo }: Pasada) => {
      const ax: number[] = []
      const ay: number[] = []
      const ocupados = new Casillas(sep)
      const intentos = Math.round((250000 / (sep * sep)) * 24)
      for (let i = 0; i < intentos; i++) {
        const x = (rnd() * 2 - 1) * 216
        const y = rnd() * 1000
        const d = -r.leer(x, y)
        if (d < 1.4) continue
        // Más tupido en el borde, la cabeza, las manos, los pies y el corazón.
        const borde = Math.exp(-Math.max(0, d - 1) / 4.5)
        const menudo = y < 124 || y > 940 || (Math.abs(x) > 150 && y > 450) ? 0.74 : 1
        const enCorazon = Math.hypot((x - 11) / 17, (y - 255) / 23) < 1 ? 0.6 : 1
        const s = sep * menudo * enCorazon * (1 - 0.45 * borde)
        let libre = true
        ocupados.cerca(x, y, s, (id) => {
          if (libre && Math.hypot(ax[id]! - x, ay[id]! - y) < s) libre = false
        })
        if (!libre) continue
        const h = hueco * Math.min(1, s / sep)
        nodos.cerca(x, y, h, (id) => {
          if (libre && Math.hypot(X[id]! - x, Y[id]! - y) < h) libre = false
        })
        if (!libre) continue
        ocupados.mete(ax.length, x, y)
        ax.push(x)
        ay.push(y)
      }
      const vivo = new Uint8Array(ax.length).fill(1)
      const nodo = new Int32Array(ax.length).fill(-1)
      const dist = new Float64Array(ax.length).fill(influencia)
      const seVe = (x: number, y: number, id: number) => {
        for (const t of [0.25, 0.5, 0.75])
          if (r.leer(x + (X[id]! - x) * t, y + (Y[id]! - y) * t) > -0.2) return false
        return true
      }
      const mira = (i: number, id: number) => {
        const vx = ax[i]! - X[id]!
        const vy = ay[i]! - Y[id]!
        const l = Math.hypot(vx, vy) || 1
        const aFavor = (vx * DX[id]! + vy * DY[id]!) / l
        const d = l * (1 + sesgo * (1 - aFavor))
        if (d < dist[i]! && seVe(ax[i]!, ay[i]!, id)) {
          dist[i] = d
          nodo[i] = id
        }
      }
      for (let i = 0; i < ax.length; i++) nodos.cerca(ax[i]!, ay[i]!, influencia, (id) => mira(i, id))
      const hijos = new Map<number, number>()
      for (let vuelta = 0; vuelta < 260; vuelta++) {
        const suma = new Map<number, [number, number]>()
        for (let i = 0; i < ax.length; i++) {
          const n = nodo[i]!
          if (!vivo[i] || n < 0) continue
          const dx = ax[i]! - X[n]!
          const dy = ay[i]! - Y[n]!
          const l = Math.hypot(dx, dy) || 1
          const s = suma.get(n) ?? [0, 0]
          s[0] += dx / l
          s[1] += dy / l
          suma.set(n, s)
        }
        const nuevos: number[] = []
        for (const [n, s] of suma) {
          if ((hijos.get(n) ?? 0) > 1) continue
          let l = Math.hypot(s[0], s[1])
          if (l < 1e-6) continue
          let dx = s[0] / l
          let dy = s[1] / l
          // Inercia: la rama sale siguiendo la corriente del vaso, no en ángulo recto.
          const p = padre[n]!
          if (p >= 0) {
            const pl = Math.hypot(X[n]! - X[p]!, Y[n]! - Y[p]!) || 1
            const k = fase[n] === f ? 1.7 : 1.5
            dx += (k * (X[n]! - X[p]!)) / pl
            dy += (k * (Y[n]! - Y[p]!)) / pl
          }
          // Cerca de la piel, la rama se curva y sigue el contorno.
          const d = -r.leer(X[n]!, Y[n]!)
          if (d < 12) {
            const [ix, iy] = adentro(X[n]!, Y[n]!)
            const hacia = dx * ix + dy * iy
            const fuerza = 1 - d / 12
            if (hacia < 0) {
              dx -= ix * hacia * fuerza * 1.5
              dy -= iy * hacia * fuerza * 1.5
            }
          }
          dx += (rnd() - 0.5) * 0.3
          dy += (rnd() - 0.5) * 0.3
          l = Math.hypot(dx, dy) || 1
          const x = X[n]! + (dx / l) * paso
          const y = Y[n]! + (dy / l) * paso
          if (r.leer(x, y) >= -0.7) continue
          hijos.set(n, (hijos.get(n) ?? 0) + 1)
          nuevos.push(anade(x, y, n, f))
        }
        if (nuevos.length === 0) break
        for (const id of nuevos)
          ocupados.cerca(X[id]!, Y[id]!, Math.min(influencia, 70), (i) => {
            if (!vivo[i]) return
            mira(i, id)
            const d = Math.hypot(X[id]! - ax[i]!, Y[id]! - ay[i]!)
            if (d < muerte * (-r.leer(ax[i]!, ay[i]!) < 5 ? 0.7 : 1)) vivo[i] = 0
          })
        // Los que llevan mucho sin que nadie llegue se rinden (evita ramas que orbitan un punto).
        if (vuelta > 40 && vuelta % 20 === 0)
          for (let i = 0; i < ax.length; i++) if (vivo[i] && dist[i]! < muerte * 2.2) vivo[i] = 0
      }
    }
    coloniza({ sep: 22, influencia: 260, muerte: 11, hueco: 13, f: 1, sesgo: 1.5 })
    coloniza({ sep: 10.5, influencia: 120, muerte: 5.4, hueco: 6.6, f: 2, sesgo: 1.3 })
    coloniza({ sep: finura, influencia: 62, muerte: finura * 0.6, hueco: finura * 0.74, f: 3, sesgo: 1 })
    SALIDAS.filter((s) => s.tipo === tipo).forEach(({ linea }) => {
      traza(linea, 1, true)
      traza(linea, -1, true)
    })

    /* Poda: fuera las ramitas de menos de tres pasos. */
    const n = X.length
    const quitado = new Uint8Array(n)
    for (let ronda = 0; ronda < 2; ronda++) {
      const cuenta = new Int32Array(n)
      for (let i = 0; i < n; i++) if (!quitado[i] && padre[i]! >= 0) cuenta[padre[i]!]!++
      for (let i = 0; i < n; i++) {
        if (quitado[i] || cuenta[i]! > 0 || fase[i] === 0) continue
        const rama = [i]
        let p = padre[i]!
        while (p >= 0 && cuenta[p] === 1 && fase[p] !== 0) {
          rama.push(p)
          p = padre[p]!
        }
        if (rama.length < 3) for (const k of rama) quitado[k] = 1
      }
    }
    /* Alisado: cada nodo de rama se acerca a la media de sus vecinos. */
    const listaHijos: number[][] = Array.from({ length: n }, () => [])
    for (let i = 0; i < n; i++) if (!quitado[i] && padre[i]! >= 0) listaHijos[padre[i]!]!.push(i)
    for (let v = 0; v < 5; v++)
      for (let i = 0; i < n; i++) {
        const hs = listaHijos[i]!
        if (quitado[i] || fase[i] === 0 || !hs.length || padre[i]! < 0) continue
        let h = hs[0]!
        for (const k of hs) if (listaHijos[k]!.length > listaHijos[h]!.length) h = k
        const nx = X[i]! * 0.5 + (X[padre[i]!]! + X[h]!) * 0.25
        const ny = Y[i]! * 0.5 + (Y[padre[i]!]! + Y[h]!) * 0.25
        if (fuera[i] || r.leer(nx, ny) < -0.6) {
          X[i] = nx
          Y[i] = ny
        }
      }

    /* Grosor: cuantas más ramas cuelgan de un vaso, más ancho es. */
    const hojas = new Float64Array(n)
    for (let i = n - 1; i >= 0; i--) {
      if (quitado[i]) continue
      if (!listaHijos[i]!.length) hojas[i] = 1
      const p = padre[i]!
      // Lo que sale por los lados cuenta como unas pocas ramas: sin engordar el vaso, pero sin cortarlo.
      if (p >= 0) hojas[p]! += fuera[i] && !fuera[p] ? 10 : hojas[i]!
    }
    const largo = new Float64Array(n)
    for (let i = 0; i < n; i++) {
      const p = padre[i]!
      if (p >= 0) largo[i] = largo[p]! + Math.hypot(X[i]! - X[p]!, Y[i]! - Y[p]!)
    }
    const radio = (i: number) => {
      const base = 0.24 * Math.pow(hojas[i]!, 0.42)
      if (!fuera[i]) return 2.9 * (1 - Math.exp(-Math.max(fase[i] === 0 ? 0.55 : 0, base) / 2.9))
      return (0.35 + 0.42 * Math.sqrt(hojas[i]!)) * (1 - 0.7 * Math.min(1, Math.abs(X[i]!) / 900))
    }

    /* De nodos sueltos a cadenas: en cada cruce sigue recta la rama más gruesa. */
    const pendientes: { desde: number; primero: number; madre: number }[] = []
    for (let i = 0; i < n; i++) if (padre[i] === -1) pendientes.push({ desde: -1, primero: i, madre: -1 })
    while (pendientes.length) {
      const { desde, primero, madre } = pendientes.pop()!
      const ids = desde >= 0 ? [desde, primero] : [primero]
      const yo = cadenas.length
      let i = primero
      for (;;) {
        const hs = listaHijos[i]!
        const mismos = hs.filter((h) => fuera[h] === fuera[i])
        if (!mismos.length) {
          for (const h of hs) pendientes.push({ desde: i, primero: h, madre: yo })
          break
        }
        let sigue = mismos[0]!
        for (const h of mismos)
          if (fase[h]! < fase[sigue]! || (fase[h] === fase[sigue] && hojas[h]! > hojas[sigue]!)) sigue = h
        for (const h of hs) if (h !== sigue) pendientes.push({ desde: i, primero: h, madre: yo })
        ids.push(sigue)
        i = sigue
      }
      const ext = fuera[ids[ids.length - 1]!]!
      const medio = ids[Math.min(ids.length - 1, Math.floor(ids.length * 0.6))]!
      const puntos = ids.map((id) => ({ x: X[id]!, y: Y[id]!, r: radio(id), d: largo[id]! }))
      if (desde >= 0) puntos[0]!.r = Math.min(puntos[0]!.r, (puntos[1]?.r ?? 1) * 1.3)
      for (let v = 0; v < 3; v++)
        for (let k = 1; k < puntos.length - 1; k++)
          puntos[k]!.r = puntos[k]!.r * 0.5 + (puntos[k - 1]!.r + puntos[k + 1]!.r) * 0.25
      cadenas.push({
        tipo,
        fase: Math.min(...ids.slice(1).map((id) => fase[id]!), 3),
        madre,
        zona: ext ? 'fuera' : zona(X[medio]!, Y[medio]!, cara),
        puntos,
      })
    }
  }
  return cadenas
}
