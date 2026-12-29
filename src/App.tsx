import { BandaEjemplo } from './componentes/BandaEjemplo.tsx'
import { Cabecera } from './componentes/Cabecera.tsx'
import { Pie } from './componentes/Pie.tsx'
import { Explorador } from './explorador/Explorador.tsx'
import { Pasos } from './generacion/Pasos.tsx'

export function App() {
  return (
    <>
      <BandaEjemplo />
      <Cabecera />
      <main id="contenido">
        <Explorador />
        <Pasos />
      </main>
      <Pie />
    </>
  )
}
