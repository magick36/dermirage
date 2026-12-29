/**
 * La forma del cuerpo, escrita como una función: `distancia(x, y)` es negativa dentro
 * y positiva fuera. Unidades: el cuerpo mide 1000 de alto; x = 0 es el eje de simetría;
 * y = 0 es la coronilla e y = 1000 la planta de los pies.
 *
 * Es una figura humana neutra y estilizada, no un atlas médico.
 */
import type { Localizacion } from '../../src/datos/vocabulario.ts'
import type { Cara } from '../../src/silueta/geometria.ts'

export type { Cara }
export const ALTO = 1004
export const SEMIANCHO = 236

type Punto = readonly [a: number, b: number]
type Nodo = readonly [x: number, y: number, radio: number]

/* Medidas: [altura, semianchura] para lo simétrico y [x, y, radio] para lo que se dobla. */

const CABEZA: Punto[] = [
  [0, 0], [2, 12], [6, 21], [14, 31], [26, 38.5], [40, 42.5], [54, 44], [66, 43.5],
  [78, 41.5], [90, 37.5], [100, 32.5], [109, 26], [116, 18.5], [121, 10], [123, 0],
]
const TRONCO: Punto[] = [
  [88, 25], [110, 26.5], [126, 27], [138, 28.5], [147, 32], [153, 38], [158, 47], [163, 60],
  [168, 75], [173, 90], [179, 102], [188, 110], [202, 113], [220, 109], [236, 102], [250, 95.5],
  [262, 91], [280, 87.5], [300, 83.5], [320, 79], [336, 76.2], [350, 75.4], [366, 76.4],
  [384, 79.5], [404, 84.2], [424, 88.6], [444, 92], [462, 94], [478, 94], [492, 91], [506, 84],
  [520, 72],
]
const PIERNA_FUERA: Punto[] = [
  [440, 62], [456, 76], [472, 86.5], [488, 92.6], [504, 94.8], [522, 94.8], [545, 93], [575, 90],
  [610, 86], [645, 81.8], [675, 78.2], [700, 75.8], [718, 74.8], [735, 74], [752, 74.2],
  [770, 76], [790, 78.4], [808, 79], [828, 77.2], [850, 73.6], [875, 69], [900, 65.6],
  [918, 64.2], [930, 64.4], [942, 65.8], [956, 66.4], [968, 66],
]
const PIERNA_DENTRO: Punto[] = [
  [440, -20], [470, -8], [500, 0.6], [512, 3], [530, 5.4], [555, 7.4], [585, 9.4], [615, 11.8],
  [645, 14.2], [675, 16.6], [700, 18], [718, 18.6], [735, 19.6], [752, 20.2], [770, 19.2],
  [790, 17.6], [808, 17.2], [828, 19], [850, 22.6], [875, 27], [900, 30.6], [918, 32.2],
  [930, 32], [942, 31], [956, 32], [968, 33],
]
const BRAZO: Nodo[] = [
  [100, 205, 28], [108, 228, 28], [117, 262, 25.6], [126, 300, 23.2], [134, 334, 21.4],
  [141, 362, 22.4], [148, 394, 20.6], [155.5, 430, 17], [161.5, 456, 14.8], [167, 476, 16.4],
  [172.5, 498, 19.6], [176.5, 514, 18.6],
]
const DEDOS: Nodo[][] = [
  [[187.5, 508, 6], [194.5, 538, 5], [198, 551, 4.7], [200.5, 563, 3.7]],
  [[179.5, 512, 6], [186, 546, 5.1], [189, 560, 4.7], [191.5, 573, 3.7]],
  [[171, 512, 5.8], [175.5, 545, 4.9], [177.6, 558, 4.5], [179, 569, 3.6]],
  [[163, 508, 5.2], [165.4, 535, 4.4], [166.4, 546, 4], [167, 555, 3.2]],
  [[178, 480, 9.4], [191.5, 496, 7.4], [202, 514, 6], [207.5, 530, 4.6]],
]
const PIE: Nodo[] = [[49, 946, 16.6], [51, 962, 17.6], [55, 977, 20.4]]
const DEDOS_PIE: Nodo[] = [
  [41.4, 989.5, 6.8], [50.6, 993.6, 5.4], [58.8, 993.6, 4.9], [66, 991, 4.5], [72, 986.4, 4.1],
]
/** De espaldas se ven el talón y, detrás, el canto de fuera del pie. */
const TALON: Nodo[] = [[49, 946, 16.4], [49.4, 960, 16.2], [49.6, 974, 17.4], [50, 981, 17.2]]
const CANTO: Nodo = [66, 988, 8.6]

/** Curva suave que pasa por todos los puntos (Catmull-Rom), troceada en segmentos cortos. */
function curva(nodos: readonly Nodo[], trozos = 6): Nodo[] {
  const salida: Nodo[] = []
  for (let i = 0; i < nodos.length - 1; i++) {
    const p1 = nodos[i]!
    const p2 = nodos[i + 1]!
    const p0 = nodos[i - 1] ?? p1
    const p3 = nodos[i + 2] ?? p2
    for (let s = 0; s < trozos; s++) {
      const t = s / trozos
      const eje = (k: 0 | 1 | 2) =>
        0.5 *
        (2 * p1[k] +
          (p2[k] - p0[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
          (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)
      salida.push([eje(0), eje(1), eje(2)])
    }
  }
  salida.push(nodos[nodos.length - 1]!)
  return salida
}

/** Un perfil convertido en tabla, un valor por unidad de altura (y su pendiente). */
function tabla(puntos: readonly Punto[]) {
  const fino = curva(puntos.map(([y, a]) => [y, a, 0] as const), 12)
  const y0 = puntos[0]![0]
  const y1 = puntos[puntos.length - 1]![0]
  const n = Math.round((y1 - y0) * 2) + 1
  const valores = new Float64Array(n)
  let k = 0
  for (let i = 0; i < n; i++) {
    const y = y0 + i / 2
    while (k < fino.length - 2 && fino[k + 1]![0] < y) k++
    const [ya, a] = fino[k]!
    const [yb, b] = fino[k + 1]!
    valores[i] = a + (b - a) * Math.min(1, Math.max(0, (y - ya) / Math.max(yb - ya, 1e-9)))
  }
  const leer = (y: number) => {
    const t = Math.min(n - 1, Math.max(0, (y - y0) * 2))
    const i = Math.min(n - 2, Math.floor(t))
    return valores[i]! + (valores[i + 1]! - valores[i]!) * (t - i)
  }
  return { leer, inclinacion: (y: number) => Math.hypot(1, (leer(y + 1) - leer(y - 1)) / 2) }
}

const cabeza = tabla(CABEZA)
const tronco = tabla(TRONCO)
const piernaFuera = tabla(PIERNA_FUERA)
const piernaDentro = tabla(PIERNA_DENTRO)
const brazo = curva(BRAZO)
const dedos = DEDOS.map((d) => curva(d, 4))
const pie = curva(PIE, 4)
const talon = curva(TALON, 4)

function dCadena(h: readonly Nodo[], x: number, y: number): number {
  let mejor = Infinity
  for (let i = 1; i < h.length; i++) {
    const a = h[i - 1]!
    const b = h[i]!
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)))
    const d = Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) - (a[2] + (b[2] - a[2]) * t)
    if (d < mejor) mejor = d
  }
  return mejor
}

/** Unión suave: funde dos formas como si fueran de cera (k = anchura de la soldadura). */
function funde(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - (h * h * k) / 4
}

const dCabeza = (ax: number, y: number) =>
  y < 0 || y > 123
    ? Math.hypot(Math.max(ax - 8, 0), y < 0 ? y : y - 123)
    : (ax - cabeza.leer(y)) / Math.min(1.6, cabeza.inclinacion(y))

function dOreja(ax: number, y: number): number {
  const dx = ax - 44.8
  const dy = y - 66
  return (Math.hypot((dx * 0.99 + dy * 0.14) / 5.2, (dy * 0.99 - dx * 0.14) / 12) - 1) * 5.2
}
const dTronco = (ax: number, y: number) =>
  Math.max((ax - tronco.leer(y)) / tronco.inclinacion(y), 88 - y, y - 518)

const dPierna = (ax: number, y: number) =>
  Math.max(
    (ax - piernaFuera.leer(y)) / piernaFuera.inclinacion(y),
    (piernaDentro.leer(y) - ax) / piernaDentro.inclinacion(y),
    442 - y,
    y - 960,
  )
function dPie(ax: number, y: number, cara: Cara): number {
  if (cara === 'espalda') return funde(dCadena(talon, ax, y), Math.hypot(ax - CANTO[0], (y - CANTO[1]) * 1.15) - CANTO[2], 9)
  let d = dCadena(pie, ax, y)
  for (const [cx, cy, r] of DEDOS_PIE) d = funde(d, Math.hypot(ax - cx, (y - cy) * 0.92) - r, 2.6)
  return d
}
function dBrazo(ax: number, y: number): number {
  let d = dCadena(brazo, ax, y)
  if (y > 460) dedos.forEach((dedo, i) => (d = funde(d, dCadena(dedo, ax, y), i === 4 ? 6 : 2)))
  return d
}

export function distancia(x: number, y: number, cara: Cara): number {
  const ax = Math.abs(x)
  let d = Infinity
  if (y < 200) d = funde(funde(dCabeza(ax, y), dTronco(ax, y), 9), dOreja(ax, y), 2.4)
  else if (y < 560) d = dTronco(ax, y)
  if (y > 430) d = funde(d, dPierna(ax, y), 9)
  if (y > 900) d = funde(d, dPie(ax, y, cara), 8)
  if (y > 140 && y < 620) d = funde(d, dBrazo(ax, y), 12)
  return d
}

/** Las zonas que se pueden pulsar, por cara. `trunk` detrás son los glúteos. */
export type Zona = Exclude<Localizacion, 'acral'>

export function zona(x: number, y: number, cara: Cara): Zona {
  const ax = Math.abs(x)
  if (y > 172 && y < 600) {
    // El brazo empieza en una línea que baja del hombro a la axila; por debajo manda lo más cercano.
    const enBrazo = y < 258 ? ax > 88 + (y - 176) * 0.055 : dBrazo(ax, y) < dTronco(ax, y) && ax > 90
    if (enBrazo) return (ax - 161.5) * 0.225 + (y - 458) * 0.974 > 0 ? 'hand' : 'upper extremity'
  }
  if (y < 124) {
    if (ax > 41 && dOreja(ax, y) < 0.8) return 'ear'
    if (cara === 'espalda') return y > 103 - (ax / 40) ** 2 * 9 ? 'neck' : 'scalp'
    if (y < 25 + (ax / 40) ** 2 * 25) return 'scalp'
    if (dCabeza(ax, y) < 1.5) return 'face'
    return 'neck'
  }
  if (y < 170 - ax * 0.3 + (ax / 60) ** 2 * 6) return 'neck'
  if (y > 948) return 'foot'
  if (cara === 'espalda') {
    if (y < 432 - (ax / 94) ** 2 * 16) return 'back'
    return y < 519 + Math.sin((Math.min(ax, 94) / 94) * Math.PI) * 7 ? 'trunk' : 'lower extremity'
  }
  if (y < 291 + (ax / 87) ** 2 * 40) return 'chest'
  if (y > 466 && y < 512 && ax < Math.max(2.5, (508 - y) * 0.5 + 2.5)) return 'genital'
  if (y < 502 - Math.max(0, ax - 10) * 0.62) return 'abdomen'
  return 'lower extremity'
}

/** La distancia precalculada en una rejilla (medio cuerpo), para consultarla muchas veces. */
export function rejilla(cara: Cara, paso = 1) {
  const nx = Math.ceil(SEMIANCHO / paso) + 2
  const ny = Math.ceil((ALTO + 12) / paso) + 2
  const y0 = -6
  const v = new Float32Array(nx * ny)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = distancia(i * paso, y0 + j * paso, cara)
  const leer = (x: number, y: number) => {
    const u = Math.min(nx - 1.001, Math.abs(x) / paso)
    const w = Math.min(ny - 1.001, Math.max(0, (y - y0) / paso))
    const i = u | 0
    const j = w | 0
    const fu = u - i
    const fw = w - j
    const k = j * nx + i
    return (v[k]! * (1 - fu) + v[k + 1]! * fu) * (1 - fw) + (v[k + nx]! * (1 - fu) + v[k + nx + 1]! * fu) * fw
  }
  return { nx, ny, y0, paso, v, leer }
}
