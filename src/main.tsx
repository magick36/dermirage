import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './estilos/base.css'
import './estilos/silueta.css'
import './estilos/explorador.css'
import './estilos/pasos.css'
import { ProveedorIdioma } from './i18n/ProveedorIdioma.tsx'

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <ProveedorIdioma>
      <App />
    </ProveedorIdioma>
  </StrictMode>,
)
