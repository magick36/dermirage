import { SITIO } from '../config.ts'
import { useOpcional } from '../datos/almacen.ts'
import { useIdioma } from '../i18n/contexto.ts'
import { traducePaquete } from '../i18n/textos.ts'

export function Pie() {
  const { t, idioma } = useIdioma()
  const licencias = useOpcional('licencias')
  const enlaces = (['memoria', 'presentacion', 'codigo'] as const).filter((e) => SITIO.enlaces[e])
  return (
    <footer className="border-t border-linea px-(--margen) py-12 lg:py-16">
      <p className="max-w-[24ch] font-titular text-subtitulo leading-tight">{t('pie.aviso')}</p>
      <div className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-[2fr_3fr]">
        <div className="max-w-[26rem] space-y-3">
          <p>{t('pie.queEs')}</p>
          <p>{t('sitio.enCurso')}</p>
          <p className="text-suave">{t('pie.privacidad')}</p>
          {enlaces.length > 0 && (
            <nav aria-label={t('pie.enlaces')}>
              <ul className="flex flex-wrap gap-x-5">
                {enlaces.map((e) => (
                  <li key={e}>
                    <a href={SITIO.enlaces[e]}>{t(`pie.${e}`)}</a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
        {licencias && (
          <div>
            <h2 className="text-destacado">{t('pie.licencias')}</h2>
            <ul className="mt-3 space-y-2.5">
              {licencias.items.map((l) => {
                const que = traducePaquete(idioma, l.que)
                return (
                  <li key={l.que}>
                    <span className="font-semibold">{l.url ? <a href={l.url}>{que}</a> : que}</span>: {traducePaquete(idioma, l.licencia)}
                    {l.cita && <span className="block text-nota text-suave">{l.cita}</span>}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </footer>
  )
}
