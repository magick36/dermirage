import { describe, expect, it } from 'vitest'
import { REGION_DE, REGIONES } from '../datos/vocabulario.ts'
import espalda from './datos/espalda.json' with { type: 'json' }
import frente from './datos/frente.json' with { type: 'json' }
import { creaMalla, type DatosSilueta, leeVasos, POR_VERTICE } from './geometria.ts'

it('las dos caras numeran las zonas igual y juntas enseñan todas las que se pueden pulsar', () => {
  expect(espalda.orden).toEqual(frente.orden)
  const vistas = new Set([...Object.keys(frente.zonas), ...Object.keys(espalda.zonas)])
  expect([...vistas].sort()).toEqual([...frente.orden].sort())
})

describe.each([frente, espalda])('silueta de $cara', (json) => {
  const datos = json as unknown as DatosSilueta
  const vasos = leeVasos(datos)

  it('cada vaso tiene sitio, grosor y zona', () => {
    expect(vasos.length).toBeGreaterThan(500)
    for (const v of vasos) {
      expect(v.x.length).toBeGreaterThan(1)
      for (let i = 0; i < v.x.length; i++) {
        expect(v.r[i]).toBeGreaterThan(0)
        expect(datos.orden[v.zona[i]!]).toBeDefined()
      }
    }
  })

  it('la malla no apunta a vértices que no existen', () => {
    const { vertices, indices } = creaMalla(vasos)
    expect(vertices.length % POR_VERTICE).toBe(0)
    expect(indices.reduce((a, b) => Math.max(a, b), 0)).toBe(vertices.length / POR_VERTICE - 1)
    expect(vertices.every(Number.isFinite)).toBe(true)
  })

  /** Honestidad del dibujo: con un acierto del 71 %, tiene sangre el 71 % de las ramas (en longitud). */
  it.each(REGIONES)('en «%s», lo rojo es proporcional al acierto', (region) => {
    const ramas = vasos.filter((v) => v.fase > 0 && !v.fuera && REGION_DE[datos.orden[v.zona[0]!]!] === region)
    const largo = (v: (typeof vasos)[number]) => v.d.at(-1)! - v.d[0]!
    const total = ramas.reduce((s, v) => s + largo(v), 0)
    for (const acierto of [0.1, 0.389, 0.5, 0.711, 0.954, 1]) {
      const roja = ramas.filter((v) => v.umbral < acierto).reduce((s, v) => s + largo(v), 0) / total
      expect(Math.abs(roja - acierto)).toBeLessThan(0.025)
    }
  })
})
