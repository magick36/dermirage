import { createContext, useContext } from 'react'
import type { Clave, Idioma, Valores } from './textos.ts'

export interface Traductor {
  idioma: Idioma
  cambia: (idioma: Idioma) => void
  t: (clave: Clave, valores?: Valores) => string
  num: (n: number, decimales?: number) => string
  pct: (n: number, decimales?: number) => string
}

export const ContextoIdioma = createContext<Traductor | null>(null)

export function useIdioma(): Traductor {
  const c = useContext(ContextoIdioma)
  if (!c) throw new Error('useIdioma se usa dentro de <ProveedorIdioma>')
  return c
}
