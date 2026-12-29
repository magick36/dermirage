import { expect, it } from 'vitest'
import type { SeriePasos } from '../datos/tipos.ts'
import type { Lesion } from '../datos/vocabulario.ts'
import { pasoInicial, pasosDe, tandas } from './serie.ts'

const grupo = (dx: Lesion, seed: number, pasos: number[]) =>
  ({ dx, localization: 'back', region: 'trunk', age: 50, sex: 'male', prompt: '', seed, sim_train: 0.8, frames: pasos.map((paso) => ({ paso, img256: `${seed}-${paso}` })) }) as SeriePasos['grupos'][number]
const serie = (...grupos: SeriePasos['grupos']): SeriePasos => ({ id: 'pasos', pasos_totales: 31, muestreador: 'PNDM', cfg: 2.5, grupos })

it('hace tandas con un ejemplo de cada lesión, los lunares primero', () => {
  const t = tandas(serie(grupo('mel', 1, [1]), grupo('mel', 2, [1]), grupo('nv', 3, [1]), grupo('nv', 4, [1])))
  expect(t.map((x) => x.map((g) => g.seed))).toEqual([[3, 1], [4, 2]])
  expect(tandas(serie())).toEqual([])
})

it('solo enseña los pasos que tienen todos los ejemplos', () => {
  expect(pasosDe(serie(grupo('nv', 1, [1, 4, 31]), grupo('mel', 2, [31, 1, 9])))).toEqual([1, 31])
})

it('se abre con la lesión a medio salir', () => {
  const pasos = [1, 4, 6, 9, 12, 14, 17, 19, 22, 25, 27, 30, 31]
  expect(pasos[pasoInicial(pasos, 31)]).toBe(25)
})
