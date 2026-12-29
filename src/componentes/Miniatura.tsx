import type { Imagen } from '../datos/tipos.ts'
import { useIdioma } from '../i18n/contexto.ts'

/** Una imagen del catálogo con su etiqueta: SYNTHETIC o REAL, siempre dentro del marco. */
export function Miniatura({ imagen }: { imagen: Imagen }) {
  const { t } = useIdioma()
  const sintetica = imagen.tipo === 'sintetica'
  const datos = { lesion: t(`lesion.${imagen.dx}`), zona: t(`zona.${imagen.localization}`) }
  return (
    <figure className="miniatura">
      <img
        src={imagen.img128}
        width={128}
        height={128}
        loading="lazy"
        decoding="async"
        alt={t(sintetica ? 'imagen.altSintetica' : 'imagen.altReal', datos)}
      />
      <span className={sintetica ? 'sello sello-sintetica' : 'sello'} aria-hidden="true">
        {t(sintetica ? 'imagen.sintetica' : 'imagen.real')}
      </span>
    </figure>
  )
}
