/**
 * Genera la geometría de la silueta y la guarda en src/silueta/datos/.
 * Solo hay que ejecutarlo si se cambia el dibujo: `npm run silueta:generar`.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { REGION_DE, type Region } from '../../src/datos/vocabulario.ts'
import { contornos, simplifica } from './contornos.ts'
import { type Cara, zona, type Zona } from './cuerpo.ts'
import { creceVasos } from './vasos.ts'

const ZONAS: Zona[] = [
  'face', 'scalp', 'ear', 'neck', 'chest', 'abdomen', 'back', 'trunk', 'genital',
  'upper extremity', 'lower extremity', 'hand', 'foot',
]

function genera(cara: Cara) {
  const { contorno, zonas } = contornos(cara)
  const cadenas = creceVasos(cara)

  /*
   * Orden de riego: si el clasificador acierta el 71 % en una región, se pinta de rojo el
   * 71 % de sus ramas (en longitud). El orden es al azar, para no sugerir que falla en un
   * sitio concreto, con una condición: una rama nunca se riega antes que aquella de la que nace.
   */
  let a = 20261229
  const azar = () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0
    return a / 4294967296
  }
  const largo = cadenas.map((c) => c.puntos.at(-1)!.d - c.puntos[0]!.d)
  const turno = new Float64Array(cadenas.length)
  cadenas.forEach((c, i) => {
    if (c.fase === 0) turno[i] = 0
    else turno[i] = Math.max(azar(), c.madre >= 0 ? turno[c.madre]! + 1e-4 : 0)
  })
  const umbral = new Float64Array(cadenas.length)
  const porRegion = new Map<Region | null, number[]>()
  cadenas.forEach((c, i) => {
    if (c.fase === 0 || c.zona === 'fuera') return
    const g = REGION_DE[c.zona]
    porRegion.set(g, [...(porRegion.get(g) ?? []), i])
  })
  for (const ids of porRegion.values()) {
    ids.sort((i, j) => turno[i]! - turno[j]!)
    const total = ids.reduce((s, i) => s + largo[i]!, 0)
    let suma = 0
    for (const i of ids) {
      umbral[i] = (suma + largo[i]! / 2) / total
      suma += largo[i]!
    }
  }

  const num = (v: number) => Math.round(v * 10)
  let nPuntos = 0
  const compactas = cadenas.map((c, i) => {
    const p = simplifica(c.puntos, c.zona === 'fuera' ? 0.3 : 0.2)
    nPuntos += p.length
    const enZona = (x: number, y: number) => ZONAS.indexOf(zona(x, y, cara))
    // Los vasos principales cruzan zonas: se anota en qué punto cambian.
    const tramos: number[] = []
    if (c.zona === 'fuera') tramos.push(enZona(c.puntos[0]!.x, c.puntos[0]!.y), p.length)
    else if (c.fase > 0) tramos.push(ZONAS.indexOf(c.zona), p.length)
    else
      for (const q of p) {
        const z = enZona(q.x, q.y)
        if (tramos.at(-2) === z) tramos[tramos.length - 1]!++
        else tramos.push(z, 1)
      }
    let px = 0
    let py = 0
    const plano = p.flatMap((q) => {
      const dx = num(q.x) - px
      const dy = num(q.y) - py
      px += dx
      py += dy
      return [dx, dy, Math.round(q.r * 40)]
    })
    return [(c.tipo === 'vena' ? 4 : 0) + c.fase + (c.zona === 'fuera' ? 8 : 0), Math.round(c.puntos[0]!.d), Math.round(umbral[i]! * 1000), tramos, plano]
  })
  const salida = { cara, orden: ZONAS, contorno, zonas, cadenas: compactas }
  const texto = JSON.stringify(salida)
  mkdirSync('src/silueta/datos', { recursive: true })
  writeFileSync(`src/silueta/datos/${cara}.json`, texto + '\n')
  console.log(
    `${cara}: ${cadenas.length} vasos, ${nPuntos} puntos, ${Math.round(texto.length / 1024)} KB (${Math.round(gzipSync(texto).length / 1024)} KB comprimido); contorno ${contorno.length} caracteres`,
  )
}

genera('frente')
genera('espalda')
