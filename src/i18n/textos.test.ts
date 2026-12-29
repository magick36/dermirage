import { describe, expect, it } from 'vitest'
import { SITIO } from '../config.ts'
import { LESIONES, LOCALIZACIONES, REGIONES } from '../datos/vocabulario.ts'
import en from './en.json' with { type: 'json' }
import es from './es.json' with { type: 'json' }
import { idiomaInicial, numero, porcentaje, traduce } from './textos.ts'

const hojas = (o: object, p = ''): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[p + k, v] as [string, string]] : hojas(v as object, `${p}${k}.`)))
const huecos = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('textos', () => {
  const [a, b] = [new Map(hojas(es)), new Map(hojas(en))]
  it('están los mismos en los dos idiomas', () => expect([...b.keys()].sort()).toEqual([...a.keys()].sort()))
  it('ninguno está vacío y todos usan los mismos huecos', () => {
    for (const [k, v] of a) {
      expect(v.trim(), k).not.toBe('')
      expect(b.get(k)!.trim(), k).not.toBe('')
      // El inglés dice «a 60-year-old» pero «an 80-year-old»: ese hueco no está en castellano.
      expect(huecos(b.get(k)!).filter((h) => !(k.startsWith('persona.') && h === 'a')), k).toEqual(huecos(v))
    }
  })
  it('hay nombre para cada lesión, localización y región', () => {
    expect(Object.keys(es.lesion).sort()).toEqual([...LESIONES].sort())
    expect(Object.keys(es.zona).sort()).toEqual([...LOCALIZACIONES].sort())
    expect(Object.keys(es.region).sort()).toEqual([...REGIONES].sort())
  })
  it('el nombre de la web sale solo de la configuración', () => {
    expect(traduce('es', 'sitio.titulo')).toContain(SITIO.nombre)
    expect(JSON.stringify([es, en])).not.toContain(SITIO.nombre)
  })
})

describe('idiomaInicial', () => {
  it.each([
    ['?lang=en', ['es-ES'], 'en'],
    ['?lang=fr', ['es-ES'], 'es'],
    ['', ['ca-ES', 'en-US'], 'es'],
    ['', ['fr-FR', 'en-US', 'es'], 'en'],
    ['', ['de-DE'], 'en'],
    ['', [], 'en'],
  ] as const)('%s con %j → %s', (busqueda, navegador, esperado) => expect(idiomaInicial(busqueda, navegador)).toBe(esperado))
})

it('escribe los números como en cada idioma', () => {
  expect(porcentaje('es', 71.1)).toBe('71,1\u00a0%')
  expect(porcentaje('en', 71.1)).toBe('71.1%')
  expect(numero('en', 7011)).toBe('7,011')
  expect(numero('es', -10.6, 1)).toBe('\u221210,6')
  expect(numero('es', 27011)).toBe('27.011')
})
