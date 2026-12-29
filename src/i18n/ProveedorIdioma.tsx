import { type ReactNode, useCallback, useLayoutEffect, useMemo, useState } from 'react'
import { ContextoIdioma, type Traductor } from './contexto.ts'
import { type Idioma, idiomaInicial, numero, porcentaje, traduce } from './textos.ts'

export function ProveedorIdioma({ children }: { children: ReactNode }) {
  const [idioma, pon] = useState<Idioma>(() => idiomaInicial(location.search, navigator.languages))

  // El idioma elegido va en la dirección: no guarda nada en el navegador y se puede compartir.
  const cambia = useCallback((nuevo: Idioma) => {
    const url = new URL(location.href)
    url.searchParams.set('lang', nuevo)
    history.replaceState(history.state, '', url)
    pon(nuevo)
  }, [])

  useLayoutEffect(() => {
    document.documentElement.lang = idioma
    document.title = traduce(idioma, 'sitio.titulo')
    document.querySelector('meta[name="description"]')?.setAttribute('content', traduce(idioma, 'sitio.descripcion'))
  }, [idioma])

  const valor = useMemo<Traductor>(
    () => ({
      idioma,
      cambia,
      t: (clave, valores) => traduce(idioma, clave, valores),
      num: (n, d) => numero(idioma, n, d),
      pct: (n, d) => porcentaje(idioma, n, d),
    }),
    [idioma, cambia],
  )
  return <ContextoIdioma value={valor}>{children}</ContextoIdioma>
}
