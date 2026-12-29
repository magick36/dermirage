/** Al revés que el intérprete: escribe con palabras lo que se está buscando. */
import { type Idioma, traduce } from '../i18n/textos.ts'
import type { Filtro } from './interpreta.ts'

/** «A» o «an» delante de un número: an 8, an 11, an 18, an 80… */
const articulo = (n: number) => (n === 8 || n === 11 || n === 18 || (n >= 80 && n < 90) ? 'an' : 'a')

export function frase({ dx, zona, sexo, edad }: Filtro, idioma: Idioma): string {
  const partes: string[] = []
  if (dx) partes.push(traduce(idioma, `lesionFrase.${dx}`))
  if (zona) partes.push(traduce(idioma, `enZona.${zona}`))
  if (edad !== undefined) partes.push(traduce(idioma, sexo ? `persona.${sexo}Edad` : 'persona.edad', { n: edad, a: articulo(edad) }))
  else if (sexo) partes.push(traduce(idioma, `persona.${sexo}`))
  return partes.join(' ')
}

export const conMayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)
