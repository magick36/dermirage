/**
 * Lee la silueta generada por `npm run silueta:generar` y la convierte en una malla:
 * cada vaso es una cinta de triángulos, y cada vértice sabe a qué distancia del corazón
 * está, a qué zona pertenece y cuándo se queda sin sangre.
 */
import type { Localizacion } from '../datos/vocabulario.ts'

export type Cara = 'frente' | 'espalda'

/** [código, distancia al corazón, orden de riego ‰, tramos por zona, puntos dx·dy·grosor] */
export type CadenaCompacta = [number, number, number, number[], number[]]

export interface DatosSilueta {
  cara: Cara
  orden: Localizacion[]
  contorno: string
  zonas: Partial<Record<Localizacion, { d: string; centro: number[] }>>
  cadenas: CadenaCompacta[]
}

export interface Vaso {
  vena: boolean
  /** 0 = principal; 1, 2 y 3 = ramas cada vez más finas. */
  fase: number
  /** Sale del cuerpo hacia los lados. */
  fuera: boolean
  /** Se queda sin sangre cuando el riego de su zona baja de este valor (0-1). */
  umbral: number
  x: Float32Array
  y: Float32Array
  r: Float32Array
  d: Float32Array
  zona: Uint8Array
}

export function leeVasos(datos: DatosSilueta): Vaso[] {
  return datos.cadenas.map(([codigo, inicio, umbral, tramos, plano]) => {
    const n = plano.length / 3
    const v: Vaso = {
      vena: (codigo & 4) > 0,
      fase: codigo & 3,
      fuera: (codigo & 8) > 0,
      umbral: umbral / 1000,
      x: new Float32Array(n),
      y: new Float32Array(n),
      r: new Float32Array(n),
      d: new Float32Array(n),
      zona: new Uint8Array(n),
    }
    let px = 0
    let py = 0
    let d = inicio
    for (let i = 0; i < n; i++) {
      const dx = plano[i * 3]!
      const dy = plano[i * 3 + 1]!
      px += dx
      py += dy
      if (i > 0) d += Math.hypot(dx, dy) / 10
      v.x[i] = px / 10
      v.y[i] = py / 10
      v.r[i] = plano[i * 3 + 2]! / 40
      v.d[i] = d
    }
    let i = 0
    for (let k = 0; k < tramos.length; k += 2) {
      v.zona.fill(tramos[k]!, i, i + tramos[k + 1]!)
      i += tramos[k + 1]!
    }
    return v
  })
}

/** Media anchura del cuerpo y del dibujo entero. Lo que sale por los lados se estira hasta el borde del lienzo. */
export const CUERPO = 236
const DIBUJO = 899
/** Cuánto hay que estirar para llegar al borde, que está a `px` píxeles del eje del cuerpo (girado, `coseno` < 1). */
export const estiron = (px: number, escala: number, coseno = 1) => Math.max(1, (px / escala + 30 - CUERPO * coseno) / (DIBUJO - CUERPO))

/** Números por vértice: x, y, normal x, normal y | lado, radio, distancia, umbral | vena, fase, zona, fuera */
export const POR_VERTICE = 12

export function creaMalla(vasos: readonly Vaso[]): { vertices: Float32Array; indices: Uint32Array } {
  // De atrás adelante: lo que sale por los lados, las ramas finas, las gruesas; venas bajo arterias.
  const capa = (v: Vaso) => (v.fuera ? 0 : 1 + (3 - v.fase) * 2) + (v.vena ? 0 : 1)
  const orden = vasos.toSorted((a, b) => capa(a) - capa(b))
  const nv = orden.reduce((s, v) => s + v.x.length * 2, 0)
  const nt = orden.reduce((s, v) => s + (v.x.length - 1) * 6, 0)
  const vertices = new Float32Array(nv * POR_VERTICE)
  const indices = new Uint32Array(nt)
  let o = 0
  let t = 0
  let base = 0
  for (const v of orden) {
    const n = v.x.length
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1)
      const b = Math.min(n - 1, i + 1)
      const dx = v.x[b]! - v.x[a]!
      const dy = v.y[b]! - v.y[a]!
      const l = Math.hypot(dx, dy) || 1
      for (const lado of [-1, 1]) {
        vertices.set(
          [v.x[i]!, v.y[i]!, -dy / l, dx / l, lado, v.r[i]!, v.d[i]!, v.umbral, v.vena ? 1 : 0, v.fase, v.zona[i]!, v.fuera ? 1 : 0],
          o,
        )
        o += POR_VERTICE
      }
      if (i > 0) {
        const p = base + i * 2
        indices.set([p - 2, p - 1, p, p - 1, p + 1, p], t)
        t += 6
      }
    }
    base += n * 2
  }
  return { vertices, indices }
}
