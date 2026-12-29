import { useEffect, useState, useSyncExternalStore } from 'react'
import { type Cara, type DatosSilueta, leeVasos, type Vaso } from './geometria.ts'

export interface Dibujo {
  datos: DatosSilueta
  vasos: Vaso[]
}

/** La geometría pesa más que el resto de la página: cada cara se carga aparte y una sola vez. */
const FICHEROS = {
  frente: () => import('./datos/frente.json'),
  espalda: () => import('./datos/espalda.json'),
}
const dibujos = new Map<Cara, Promise<Dibujo>>()
function pideDibujo(cara: Cara): Promise<Dibujo> {
  let p = dibujos.get(cara)
  if (!p) {
    p = FICHEROS[cara]().then((m) => {
      const datos = m.default as unknown as DatosSilueta
      return { datos, vasos: leeVasos(datos) }
    })
    // Si falla la conexión, la próxima vez se vuelve a pedir.
    p.catch(() => dibujos.delete(cara))
    dibujos.set(cara, p)
  }
  return p
}
void pideDibujo('frente')

/** null mientras no ha llegado, o si todavía no se ha pedido. */
export function useDibujo(cara: Cara, pide = true): Dibujo | null {
  const [d, pon] = useState<Dibujo | null>(null)
  useEffect(() => {
    if (!pide) return
    pideDibujo(cara).then(pon, (e) => console.warn(`Silueta de ${cara}:`, e))
  }, [cara, pide])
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
