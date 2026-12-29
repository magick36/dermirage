import { SITIO } from '../config.ts'
import en from './en.json' with { type: 'json' }
import es from './es.json' with { type: 'json' }

export const IDIOMAS = ['es', 'en'] as const
export type Idioma = (typeof IDIOMAS)[number]

type Hojas<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Hojas<T[K], `${P}${K}.`>
}[keyof T & string]
/** Todas las claves de es.json («portada.titular»…): una mal escrita no compila. */
export type Clave = Hojas<typeof es>

const TEXTOS: Record<Idioma, unknown> = { es, en }
const FIJOS = { nombre: SITIO.nombre, autor: SITIO.autor }

export type Valores = Record<string, string | number>

export function traduce(idioma: Idioma, clave: Clave, valores?: Valores): string {
  let v: unknown = TEXTOS[idioma]
  for (const parte of clave.split('.')) v = (v as Record<string, unknown> | undefined)?.[parte]
  if (typeof v !== 'string') return clave
  const datos: Valores = { ...FIJOS, ...valores }
  return v.replace(/\{(\w+)\}/g, (todo, nombre: string) => String(datos[nombre] ?? todo))
}

/** Lo que el paquete de datos trae solo en castellano (las licencias). Si no está en «paquete», se queda como viene. */
export function traducePaquete(idioma: Idioma, texto: string): string {
  const conocidos: Record<string, string> = { es, en }[idioma].paquete
  return conocidos[texto] ?? texto
}

/** Idioma de entrada: el de la dirección (?lang=en) y, si no lo dice, el del navegador. */
export function idiomaInicial(busqueda: string, delNavegador: readonly string[]): Idioma {
  const pedido = new URLSearchParams(busqueda).get('lang')
  if (pedido === 'es' || pedido === 'en') return pedido
  for (const l of delNavegador) {
    const corto = l.slice(0, 2).toLowerCase()
    if (corto === 'en') return 'en'
    // Quien navega en catalán, gallego o euskera entiende mejor el castellano que el inglés.
    if (['es', 'ca', 'gl', 'eu'].includes(corto)) return 'es'
  }
  return 'en'
}

const REGIONAL: Record<Idioma, string> = { es: 'es-ES', en: 'en-GB' }

export function numero(idioma: Idioma, n: number, decimales = 0): string {
  return new Intl.NumberFormat(REGIONAL[idioma], {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })
    .format(n)
    .replace('-', '\u2212')
}

/** Un porcentaje que ya viene en tanto por ciento (71.1 → «71,1 %» o «71.1%»). */
export function porcentaje(idioma: Idioma, n: number, decimales = 1): string {
  return numero(idioma, n, decimales) + (idioma === 'es' ? '\u00a0%' : '%')
}
