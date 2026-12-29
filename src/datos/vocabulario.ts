/**
 * Los valores que admite el formato `tfg-web-datos/1`. Los usan la web, el validador
 * y el generador de ejemplo: si el contrato cambia, se cambia aquí y en ningún sitio más.
 */

export const FORMATO = 'tfg-web-datos/1'

export const LESIONES = ['akiec', 'bcc', 'bkl', 'df', 'mel', 'nv', 'vasc'] as const
export type Lesion = (typeof LESIONES)[number]

export const REGIONES = ['head', 'trunk', 'extremities', 'acral'] as const
export type Region = (typeof REGIONES)[number]

/** Cada localización de HAM10000 y la región del TFG a la que pertenece (genital no tiene). */
export const REGION_DE = {
  face: 'head',
  scalp: 'head',
  ear: 'head',
  neck: 'head',
  back: 'trunk',
  chest: 'trunk',
  abdomen: 'trunk',
  trunk: 'trunk',
  'upper extremity': 'extremities',
  'lower extremity': 'extremities',
  hand: 'acral',
  foot: 'acral',
  acral: 'acral',
  genital: null,
} as const satisfies Record<string, Region | null>
export type Localizacion = keyof typeof REGION_DE
export const LOCALIZACIONES = Object.keys(REGION_DE) as Localizacion[]

/**
 * Lo que se puede señalar o buscar: una localización o una región entera. HAM10000 llama
 * «trunk» y «acral» también a las fotos sin más detalle; al buscar son la región entera.
 */
export type Zona = Localizacion | Region

export const SEXOS = ['male', 'female'] as const
export type Sexo = (typeof SEXOS)[number]

export const DIAGNOSTICO_POR = ['histo', 'follow_up', 'consensus', 'confocal'] as const
export type DiagnosticoPor = (typeof DIAGNOSTICO_POR)[number]

export const TIPOS_LOTE = ['real', 'sintetica'] as const
export type TipoLote = (typeof TIPOS_LOTE)[number]

export const PARTICIONES = ['test', 'val'] as const
export type Particion = (typeof PARTICIONES)[number]

export const NIVELES = ['1', '2A', '2B', '3'] as const
export type Nivel = (typeof NIVELES)[number]

/** Menos imágenes que esto en una casilla: no se enseña ningún número. */
export const MINIMO_MOSTRABLE = 5

/**
 * Similitud con train a partir de la cual el TFG da una sintética por memorizada
 * (umbral 0,959, mirando 8 orientaciones). Ninguna puede llegar a la web.
 */
export const UMBRAL_MEMORIZADA = 0.959

const conjunto = <T extends string>(valores: readonly T[]) => {
  const s = new Set<string>(valores)
  return (v: unknown): v is T => typeof v === 'string' && s.has(v)
}
export const esLesion = conjunto(LESIONES)
export const esLocalizacion = conjunto(LOCALIZACIONES)
export const esRegion = conjunto(REGIONES)
export const esSexo = conjunto(SEXOS)
export const esTipoLote = conjunto(TIPOS_LOTE)

export const regionDe = (zona: Zona): Region | null => (esRegion(zona) ? zona : REGION_DE[zona])
export const localizacionesDe = (zona: Zona): readonly Localizacion[] =>
  esRegion(zona) ? LOCALIZACIONES.filter((l) => REGION_DE[l] === zona) : [zona]
