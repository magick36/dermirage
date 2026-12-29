import { useEffect, useState } from 'react'
import { frase } from '../buscador/frase.ts'
import { estaVacio, type Filtro, interpreta } from '../buscador/interpreta.ts'
import type { Idioma } from '../i18n/textos.ts'
import type { Tipo } from './grupos.ts'

const PARAMETRO = 'q'

/**
 * La frase del buscador manda: de ella salen las etiquetas y las imágenes. Pulsar el cuerpo
 * o una etiqueta la reescribe. Va en la dirección (?q=) para poder compartir una búsqueda.
 */
export function useBusqueda(idioma: Idioma) {
  const [texto, ponTexto] = useState(() => new URLSearchParams(location.search).get(PARAMETRO) ?? '')
  const [leido, ponLeido] = useState(() => interpreta(texto))
  const [tipo, ponTipo] = useState<Tipo>(leido.tipo ?? 'ambas')

  const escribe = (nuevo: string) => {
    const l = interpreta(nuevo)
    ponTexto(nuevo)
    ponLeido(l)
    if (l.tipo) ponTipo(l.tipo)
  }
  const filtra = (f: Filtro) => escribe(frase(f, idioma))

  // Al cambiar de idioma, la frase se traduce.
  const [escritaEn, ponEscritaEn] = useState(idioma)
  if (escritaEn !== idioma) {
    ponEscritaEn(idioma)
    if (!estaVacio(leido.filtro)) escribe(frase(leido.filtro, idioma))
  }

  useEffect(() => {
    const t = setTimeout(() => {
      const url = new URL(location.href)
      if (texto.trim()) url.searchParams.set(PARAMETRO, texto.trim())
      else url.searchParams.delete(PARAMETRO)
      history.replaceState(history.state, '', url)
    }, 300)
    return () => clearTimeout(t)
  }, [texto])

  return { texto, leido, tipo, escribe, filtra, ponTipo }
}
