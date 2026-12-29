import { SITIO } from '../config.ts'
import { useIdioma } from '../i18n/contexto.ts'
import { IDIOMAS } from '../i18n/textos.ts'

const NOMBRES = { es: 'Castellano', en: 'English' }

export function Cabecera() {
  const { idioma, cambia, t } = useIdioma()
  return (
    <header className="flex h-[4.5rem] items-center justify-between gap-4 px-(--margen)">
      <a href="#contenido" className="saltar">
        {t('sitio.saltar')}
      </a>
      <p className="flex flex-wrap items-baseline gap-x-2.5">
        <a href="#/" className="font-titular text-subtitulo leading-none tracking-[-0.01em] no-underline">
          {SITIO.nombre}
        </a>
        <span className="text-nota text-suave">{SITIO.firma}</span>
      </p>
      <div role="group" aria-label={t('sitio.idioma')} className="idiomas">
        {IDIOMAS.map((i) => (
          <button key={i} type="button" lang={i} aria-pressed={i === idioma} title={NOMBRES[i]} onClick={() => cambia(i)}>
            {i.toUpperCase()}
          </button>
        ))}
      </div>
    </header>
  )
}
