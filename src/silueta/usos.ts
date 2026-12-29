import { useEffect, useState, useSyncExternalStore } from 'react'
import { type DatosSilueta, leeVasos, type Vaso } from './geometria.ts'

export interface Dibujo {
  datos: DatosSilueta
  vasos: Vaso[]
}

/** La geometría pesa más que el resto de la página: se carga aparte y una sola vez. */
let dibujo: Promise<Dibujo> | null = null
const pideDibujo = () =>
  (dibujo ??= import('./datos/frente.json').then((m) => {
    const datos = m.default as unknown as DatosSilueta
    return { datos, vasos: leeVasos(datos) }
  }))
void pideDibujo()

export function useDibujo(): Dibujo | null {
  const [d, pon] = useState<Dibujo | null>(null)
  useEffect(() => void pideDibujo().then(pon), [])
  return d
}

/** Una consulta de CSS («(prefers-reduced-motion: reduce)») como valor de React. */
export function useConsulta(consulta: string): boolean {
  return useSyncExternalStore(
    (avisa) => {
      const m = matchMedia(consulta)
      m.addEventListener('change', avisa)
      return () => m.removeEventListener('change', avisa)
    },
    () => matchMedia(consulta).matches,
  )
}
export const useMovimientoReducido = () => useConsulta('(prefers-reduced-motion: reduce)')
