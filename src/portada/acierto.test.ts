import { expect, it } from 'vitest'
import type { FilaTabla, TablaSilueta } from '../datos/tipos.ts'
import { aciertoPorRegion, riegoDe, sePuedeMedir } from './acierto.ts'

const fila = (cambios: Partial<FilaTabla>) =>
  ({ split: 'test', modelo: 'ViT-B/16', brazo: 'A', dx: 'nv', region: 'head', sexo: null, n: 38, recall: 71.1, mostrable: true, ...cambios }) as FilaTabla
const tabla = (...filas: FilaTabla[]): TablaSilueta => ({ fuente: '', nota: { es: '', en: '' }, filas })

it('elige las casillas del clasificador, la lesión y la partición que se piden', () => {
  const a = aciertoPorRegion(
    tabla(fila({ split: 'val', recall: 1 }), fila({ modelo: 'ResNet-50', recall: 2 }), fila({ dx: 'mel', recall: 3 }), fila({ sexo: 'male', recall: 4 }), fila({}), fila({ region: 'trunk', recall: 95 })),
    'nv',
    'test',
  )!
  expect(a.head?.recall).toBe(71.1)
  expect(riegoDe(a)).toEqual({ head: 0.711, trunk: 0.95 })
})

it('no da números con menos de 5 casos, aunque el paquete los traiga', () => {
  expect(sePuedeMedir(fila({ n: 4 }))).toBe(false)
  expect(sePuedeMedir(fila({ mostrable: false }))).toBe(false)
  expect(riegoDe({ head: fila({ n: 2 }) })).toEqual({})
})

it('sin tabla no hay nada que enseñar', () => {
  expect(aciertoPorRegion(null, 'nv', 'test')).toBeNull()
  expect(aciertoPorRegion(tabla(), 'nv', 'test')).toBeNull()
})
