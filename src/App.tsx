import { BandaEjemplo } from './componentes/BandaEjemplo.tsx'
import { Cabecera } from './componentes/Cabecera.tsx'
import { Pie } from './componentes/Pie.tsx'
import { Explorador } from './explorador/Explorador.tsx'

export function App() {
  return (
    <>
      <BandaEjemplo />
      <Cabecera />
      <main id="contenido">
        <Explorador />
      </main>
      <Pie />
    </>
  )
}
