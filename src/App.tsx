import { lazy, Suspense, useSyncExternalStore } from 'react'
import { BandaEjemplo } from './componentes/BandaEjemplo.tsx'
import { Cabecera } from './componentes/Cabecera.tsx'
import { EstadoDatos } from './componentes/EstadoDatos.tsx'
import { Pie } from './componentes/Pie.tsx'
import { Portada } from './portada/Portada.tsx'

/** Página para decidir el diseño: solo existe en el portátil, nunca en la web publicada. */
const Muestra = import.meta.env.DEV ? lazy(() => import('./muestra/Muestra.tsx')) : null

const escucha = (f: () => void) => {
  addEventListener('hashchange', f)
  return () => removeEventListener('hashchange', f)
}

export function App() {
  const ruta = useSyncExternalStore(escucha, () => location.hash)
  if (Muestra && ruta === '#/muestra')
    return (
      <Suspense>
        <Muestra />
      </Suspense>
    )
  return (
    <>
      <BandaEjemplo />
      <Cabecera />
      <main id="contenido">
        <Portada aspecto="quirofano" />
        <EstadoDatos />
      </main>
      <Pie />
    </>
  )
}
