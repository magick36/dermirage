/** Lo que la web cuenta como un hecho, comprobado con el paquete que se publica (si está). */
import { existsSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import type { TablaSilueta } from '../src/datos/tipos.ts'
import { casillas, peorRegion } from '../src/explorador/acierto.ts'

const SILUETA = 'public/data/tfg/silueta.json'

it.runIf(existsSync(SILUETA))('los lunares fallan en la cabeza: es lo que enseña el botón de la portada', () => {
  const c = casillas(JSON.parse(readFileSync(SILUETA, 'utf8')) as TablaSilueta)
  expect(peorRegion(c, 'nv')).toBe('head')
})
