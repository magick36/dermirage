import { describe, expect, it } from 'vitest'
import type { FilaTabla, TablaSilueta } from '../datos/tipos.ts'
import { casillas, diferencia, peorRegion, riegoDe, sePuedeMedir } from './acierto.ts'

const fila = (cambios: Partial<FilaTabla>) =>
  ({
    split: 'test', modelo: 'ViT-B/16', brazo: 'A', dx: 'nv', region: 'head', sexo: null, n: 38, recall: 71.1, recall_resto: 95.4,
    brecha: 24.4, brecha_ic95: [4.2, 44.1], mostrable: true, fiable: true, ...cambios,
  }) as FilaTabla
const tabla = (...filas: FilaTabla[]): TablaSilueta => ({ fuente: '', nota: { es: '', en: '' }, filas })

it('elige las casillas del clasificador que enseña la web', () => {
  const c = casillas(
    tabla(
      fila({ split: 'val', recall: 1 }), fila({ modelo: 'ResNet-50', recall: 2 }), fila({ brazo: 'C1', recall: 3 }), fila({ sexo: 'male', recall: 4 }),
      fila({ region: null, recall: 5 }), fila({}), fila({ region: 'trunk', recall: 95 }), fila({ dx: 'mel', recall: 60 }),
    ),
  )!
  expect(c.nv!.head!.recall).toBe(71.1)
  expect(c.mel!.head!.recall).toBe(60)
  expect(riegoDe(c, 'nv')).toEqual({ head: 0.711, trunk: 0.95 })
  expect(riegoDe(c, 'df')).toBeNull()
  expect(riegoDe(c, undefined)).toBeNull()
})

it('no da números con menos de 5 casos, aunque el paquete los traiga', () => {
  expect(sePuedeMedir(fila({ n: 4 }))).toBe(false)
  expect(sePuedeMedir(fila({ mostrable: false }))).toBe(false)
  expect(riegoDe(casillas(tabla(fila({ n: 2 }))), 'nv')).toEqual({})
  expect(diferencia(fila({ n: 4 }))).toBeNull()
})

describe('solo hay diferencia si su intervalo no pasa por 0', () => {
  it.each([
    [[4.2, 44.1], 'peor'],
    [[-9, -1], 'mejor'],
    [[-0.2, 51.1], 'no-demostrada'],
    [[0, 10], 'no-demostrada'],
  ] as const)('%j → %s', (ic, esperada) => expect(diferencia(fila({ brecha_ic95: [...ic] }))).toBe(esperada))
  it('sin resto del cuerpo no hay nada que comparar', () => expect(diferencia(fila({ brecha: null, brecha_ic95: null }))).toBeNull())
})

it('la peor región es la de mayor brecha demostrada', () => {
  const c = casillas(tabla(fila({ region: 'trunk', brecha: 50, brecha_ic95: [-1, 90] }), fila({ region: 'acral', brecha: 10, brecha_ic95: [1, 20] }), fila({})))
  expect(peorRegion(c, 'nv')).toBe('head')
  expect(peorRegion(c, 'mel')).toBeNull()
  expect(peorRegion(null, 'nv')).toBeNull()
})

it('sin tabla no hay nada que enseñar', () => {
  expect(casillas(null)).toBeNull()
  expect(casillas(tabla())).toBeNull()
})
