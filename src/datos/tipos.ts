/** El formato `tfg-web-datos/1`, tal como lo escribe el notebook. */
import type { DiagnosticoPor, Lesion, Localizacion, Nivel, Particion, Region, Sexo, TipoLote } from './vocabulario.ts'

export interface Bilingue {
  es: string
  en: string
}

export interface EntradaLote {
  id: string
  tipo: TipoLote
  n: number
  ruta: string
  huella?: string
  titulo?: Bilingue
}

export interface Catalogo {
  formato: string
  generado: string
  notebook?: { modulo: string; version?: string; huella: string }
  lotes: EntradaLote[]
  series?: { id: string; ruta: string }[] | null
  nube?: string | null
  fondo_nube?: string | null
  tfg?: { silueta?: string | null; tabla_niveles?: string | null; resultados?: string | null } | null
  licencias?: string | null
}

export interface ImagenLote {
  id: string
  dx: Lesion
  localization: Localizacion
  region: Region | null
  age: number | null
  sex: Sexo | null
  prompt?: string | null
  seed?: number | null
  /** Identificador en HAM10000 (ISIC_…), solo en las reales. */
  image_id?: string | null
  lesion_id?: string | null
  dx_type?: DiagnosticoPor | null
  sim_train?: number | null
  nube?: [number, number, number] | null
  img128: string
  img256: string
}

export interface Lote {
  id: string
  tipo: TipoLote
  titulo: Bilingue
  descripcion?: Bilingue
  fuente?: string
  generador?: {
    base: string
    lora: string
    muestreador: string
    pasos: number
    cfg: number
    resolucion: number
  } | null
  puertas?: string[]
  seleccion?: Bilingue
  meta_pedida?: boolean
  imagenes: ImagenLote[]
}

interface GrupoSerie<F> {
  dx: Lesion
  localization: Localizacion
  region: Region | null
  age: number | null
  sex: Sexo | null
  prompt: string
  seed: number
  frames: F[]
}
export interface SerieCfg {
  id: 'cfg'
  valores: number[]
  elegido: number
  grupos: GrupoSerie<{ cfg: number; img256: string; negra: boolean; sim_train: number }>[]
}
export interface SeriePasos {
  id: 'pasos'
  pasos_totales: number
  muestreador: string
  cfg: number
  grupos: (GrupoSerie<{ paso: number; img256: string; final?: boolean }> & { sim_train: number })[]
}

export interface Nube {
  metodo: string
  ajuste: Bilingue
  parametros: Record<string, string | number>
  escala: string
  que_es: Bilingue
}
export interface FondoNube {
  puntos: [number, number, number, Lesion][]
}

export type Intervalo = [number, number]

/** Una casilla de las tablas One-vs-Rest: cuánto acierta el clasificador con una lesión en un grupo. */
export interface FilaTabla {
  split: Particion
  modelo: string
  brazo: string
  dx: Lesion
  region: Region | null
  nivel: Nivel
  grupo: string
  sexo: Sexo | null
  n: number
  n_train: number | null
  recall: number | null
  recall_ic95: Intervalo | null
  precision: number | null
  precision_ic95: Intervalo | null
  f1: number | null
  f1_ic95: Intervalo | null
  recall_resto: number | null
  brecha: number | null
  brecha_ic95: Intervalo | null
  mostrable: boolean
  fiable: boolean
}
/** De dónde sale una tabla: una frase, o una por partición. */
export type Fuente = string | Partial<Record<Particion, string>>
export interface TablaSilueta {
  fuente: Fuente
  nota: Bilingue
  filas: FilaTabla[]
}
export type TablaNiveles = TablaSilueta

/** Copiadas de los CSV del TFG: el formato no fija sus columnas. */
export interface Resultados {
  fuente?: string | Record<string, string>
  global: Record<string, unknown>[]
  hipotesis: Record<string, unknown>[]
}

export interface Licencias {
  items: { que: string; licencia: string; cita?: string | null; url?: string | null }[]
}

/** Una imagen lista para usar en la web: con su lote y con las rutas completas. */
export interface Imagen extends ImagenLote {
  lote: string
  tipo: TipoLote
}
