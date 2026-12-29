import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contraste } from '../src/muestra/contraste.ts'

const css = readFileSync('src/estilos/base.css', 'utf8')
const colores = (aspecto: string) => {
  const bloque = css.match(new RegExp(`data-aspecto='${aspecto}'\\] \\{([^}]*)\\}`))![1]!
  return Object.fromEntries([...bloque.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1]!, m[2]!]))
}

describe.each(['quirofano', 'angiografia'])('colores de «%s»', (aspecto) => {
  const c = colores(aspecto)
  it.each([
    ['tinta', 'fondo'], ['tinta', 'superficie'], ['suave', 'fondo'], ['suave', 'superficie'], ['sobre-accion', 'accion'],
    ['arteria', 'fondo'], ['vena', 'fondo'], ['vacio', 'fondo'], ['foco', 'fondo'],
  ])('%s sobre %s se lee (AA, 4,5)', (a, b) => {
    expect(contraste(c[a]!, c[b]!)).toBeGreaterThanOrEqual(4.5)
  })
})

it('contraste da los valores de referencia de WCAG', () => {
  expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 5)
  expect(contraste('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
})
