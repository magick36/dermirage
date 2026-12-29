/** Qué imágenes se enseñan para lo que se busca, y cuáles son las más cercanas si no hay ninguna. */
import type { Filtro } from '../buscador/interpreta.ts'
import type { Imagen } from '../datos/tipos.ts'
import { type Lesion, localizacionesDe, regionDe, type TipoLote } from '../datos/vocabulario.ts'

/** Se buscan edades a 5 años o menos: HAM10000 las redondea de 5 en 5. */
export const MARGEN_EDAD = 5

/** De lo pedido a lo más lejano: otra edad o sexo, el resto de la región, el resto del cuerpo. */
export const CERCANIAS = ['exacta', 'persona', 'region', 'cuerpo'] as const
export type Cercania = (typeof CERCANIAS)[number]

export type Tipo = TipoLote | 'ambas'

const coincideLaPersona = (i: Imagen, f: Filtro) =>
  (!f.sexo || i.sex === f.sexo) && (f.edad === undefined || (i.age !== null && Math.abs(i.age - f.edad) <= MARGEN_EDAD))

/** Lo cerca que está una imagen de lo que se busca. null: es otra lesión. */
export function cercania(i: Imagen, f: Filtro): Cercania | null {
  if (f.dx && i.dx !== f.dx) return null
  if (!f.zona || localizacionesDe(f.zona).includes(i.localization)) return coincideLaPersona(i, f) ? 'exacta' : 'persona'
  const region = regionDe(f.zona)
  return region && regionDe(i.localization) === region ? 'region' : 'cuerpo'
}

/**
 * Un orden fijo que no elige nadie: el de la huella del identificador. Así no salen primero
 * las mejores, y la misma búsqueda enseña siempre lo mismo.
 */
function huella(id: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193)
  h ^= h >>> 15
  return Math.imul(h, 0x2c1b3c6d) >>> 0
}
export function ordena(imagenes: readonly Imagen[]): Imagen[] {
  const h = new Map(imagenes.map((i) => [i, huella(i.id)]))
  return imagenes.toSorted((a, b) => h.get(a)! - h.get(b)! || (a.id < b.id ? -1 : 1))
}

/** Una sintética, una real, una sintética…: para compararlas de un vistazo. */
export function alterna(imagenes: readonly Imagen[]): Imagen[] {
  const sinteticas = imagenes.filter((i) => i.tipo === 'sintetica')
  const reales = imagenes.filter((i) => i.tipo === 'real')
  const salida: Imagen[] = []
  for (let k = 0; k < Math.max(sinteticas.length, reales.length); k++) {
    if (sinteticas[k]) salida.push(sinteticas[k]!)
    if (reales[k]) salida.push(reales[k]!)
  }
  return salida
}

export type Grupos = Readonly<Record<Cercania, readonly Imagen[]>>

/** `ordenadas`: todas las imágenes, ya pasadas por `ordena`. */
export function agrupa(ordenadas: readonly Imagen[], f: Filtro): Grupos {
  const g: Record<Cercania, Imagen[]> = { exacta: [], persona: [], region: [], cuerpo: [] }
  for (const i of ordenadas) {
    const c = cercania(i, f)
    if (c) g[c].push(i)
  }
  // En los grupos más lejanos, antes quien coincide en edad y sexo.
  if (f.sexo || f.edad !== undefined)
    for (const c of ['region', 'cuerpo'] as const) g[c] = [...g[c].filter((i) => coincideLaPersona(i, f)), ...g[c].filter((i) => !coincideLaPersona(i, f))]
  return g
}

export const deTipo = (imagenes: readonly Imagen[], tipo: Tipo) =>
  tipo === 'ambas' ? alterna(imagenes) : imagenes.filter((i) => i.tipo === tipo)

/** Con menos imágenes que esto se añaden las del siguiente grupo más cercano. */
export const SUFICIENTES = 12

/** Los grupos que se enseñan: lo exacto (aunque esté vacío) y, si es poco, lo más cercano. */
export function aLaVista(g: Grupos, tipo: Tipo): { cercania: Cercania; imagenes: Imagen[] }[] {
  const salida: { cercania: Cercania; imagenes: Imagen[] }[] = []
  let n = 0
  for (const c of CERCANIAS) {
    if (c !== 'exacta' && n >= SUFICIENTES) break
    const imagenes = deTipo(g[c], tipo)
    if (c === 'exacta' || imagenes.length) salida.push({ cercania: c, imagenes })
    n += imagenes.length
  }
  return salida
}

/** El orden del índice: de la más corriente a la menos. */
export const ORDEN_LESIONES: readonly Lesion[] = ['nv', 'mel', 'bcc', 'akiec', 'bkl', 'vasc', 'df']
