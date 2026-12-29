import { describe, expect, it } from 'vitest'
import type { Imagen } from '../datos/tipos.ts'
import { type Lesion, type Localizacion, REGION_DE, type Sexo, type TipoLote } from '../datos/vocabulario.ts'
import { agrupa, aLaVista, alterna, cercania, ordena } from './grupos.ts'

let n = 0
const imagen = (dx: Lesion, localization: Localizacion, age: number | null = 60, sex: Sexo | null = 'male', tipo: TipoLote = 'real'): Imagen => ({
  id: `i${n++}`, dx, localization, region: REGION_DE[localization], age, sex, tipo, lote: 'l', img128: '', img256: '',
})
const muchas = (cuantas: number, ...p: Parameters<typeof imagen>) => Array.from({ length: cuantas }, () => imagen(...p))

describe('cercanía', () => {
  const f = { dx: 'mel', zona: 'back', sexo: 'male', edad: 60 } as const
  it.each<[string, Imagen, ReturnType<typeof cercania>]>([
    ['lo que se pide', imagen('mel', 'back'), 'exacta'],
    ['5 años de diferencia', imagen('mel', 'back', 65), 'exacta'],
    ['otra edad', imagen('mel', 'back', 40), 'persona'],
    ['edad desconocida', imagen('mel', 'back', null), 'persona'],
    ['otro sexo', imagen('mel', 'back', 60, 'female'), 'persona'],
    ['la misma región', imagen('mel', 'chest'), 'region'],
    ['el resto del cuerpo', imagen('mel', 'face'), 'cuerpo'],
    ['otra lesión, nunca', imagen('nv', 'back'), null],
  ])('%s', (_, i, esperada) => expect(cercania(i, f)).toBe(esperada))

  it('una región entera incluye todas sus zonas, y «tronco» también la espalda', () => {
    expect(cercania(imagen('nv', 'ear'), { zona: 'head' })).toBe('exacta')
    expect(cercania(imagen('nv', 'back'), { zona: 'trunk' })).toBe('exacta')
    expect(cercania(imagen('nv', 'acral'), { zona: 'acral' })).toBe('exacta')
  })
  it('genital no tiene región: lo siguiente es el resto del cuerpo', () => {
    expect(cercania(imagen('mel', 'genital'), { zona: 'genital' })).toBe('exacta')
    expect(cercania(imagen('mel', 'abdomen'), { zona: 'genital' })).toBe('cuerpo')
  })
  it('sin filtro entra todo', () => expect(cercania(imagen('df', 'genital', null, null), {})).toBe('exacta'))
})

describe('lo que se enseña', () => {
  it('si hay bastante, solo lo que se pide', () => {
    const g = agrupa([...muchas(12, 'mel', 'back'), ...muchas(5, 'mel', 'chest')], { dx: 'mel', zona: 'back' })
    expect(aLaVista(g, 'ambas').map((x) => x.cercania)).toEqual(['exacta'])
  })
  it('si hay poco, añade lo más cercano por orden y para al llegar a 12', () => {
    const g = agrupa([...muchas(3, 'mel', 'back'), ...muchas(9, 'mel', 'chest'), ...muchas(20, 'mel', 'face')], { dx: 'mel', zona: 'back' })
    expect(aLaVista(g, 'ambas').map((x) => [x.cercania, x.imagenes.length])).toEqual([['exacta', 3], ['region', 9]])
  })
  it('si no hay nada, el grupo pedido sale vacío para poder decirlo', () => {
    const g = agrupa(muchas(4, 'df', 'lower extremity'), { dx: 'df', zona: 'face' })
    expect(aLaVista(g, 'ambas').map((x) => [x.cercania, x.imagenes.length])).toEqual([['exacta', 0], ['cuerpo', 4]])
  })
  it('cuenta solo las del tipo que se mira', () => {
    const g = agrupa([...muchas(12, 'mel', 'back', 60, 'male', 'real'), ...muchas(2, 'mel', 'chest', 60, 'male', 'sintetica')], { dx: 'mel', zona: 'back' })
    expect(aLaVista(g, 'sintetica').map((x) => [x.cercania, x.imagenes.length])).toEqual([['exacta', 0], ['region', 2]])
  })
  it('en los grupos lejanos van antes quienes coinciden en edad y sexo', () => {
    const [otra, igual] = [imagen('mel', 'face', 20, 'female'), imagen('mel', 'face')]
    expect(agrupa([otra, igual], { dx: 'mel', zona: 'back', sexo: 'male', edad: 60 }).cuerpo).toEqual([igual, otra])
  })
})

it('el orden es siempre el mismo y no depende de cómo llegan', () => {
  const imagenes = muchas(200, 'nv', 'back')
  const orden = ordena(imagenes)
  expect(ordena(imagenes.toReversed())).toEqual(orden)
  expect(orden).not.toEqual(imagenes)
  expect(new Set(orden).size).toBe(200)
})

it('alterna sintéticas y reales, y no pierde las que sobran', () => {
  const lista = [...muchas(3, 'nv', 'back', 60, 'male', 'real'), ...muchas(1, 'nv', 'back', 60, 'male', 'sintetica')]
  expect(alterna(lista).map((i) => i.tipo)).toEqual(['sintetica', 'real', 'real', 'real'])
})
