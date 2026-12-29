import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { contraste } from './lib/contraste.ts'

const css = readFileSync('src/estilos/base.css', 'utf8')
const bloque = css.match(/:root \{\s*color-scheme[^}]*\}/)![0]
const c = Object.fromEntries([...bloque.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1]!, m[2]!]))

it.each([
  ['tinta', 'fondo'], ['tinta', 'superficie'], ['suave', 'fondo'], ['suave', 'superficie'], ['sobre-accion', 'accion'],
  ['arteria', 'fondo'], ['vena', 'fondo'], ['vacio', 'fondo'], ['foco', 'fondo'],
])('%s sobre %s se lee (AA, 4,5)', (a, b) => {
  expect(contraste(c[a]!, c[b]!)).toBeGreaterThanOrEqual(4.5)
})

it('contraste da los valores de referencia de WCAG', () => {
  expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 5)
  expect(contraste('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
})
