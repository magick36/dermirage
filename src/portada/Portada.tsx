import { type CSSProperties, useMemo, useState } from 'react'
import { useOpcional } from '../datos/almacen.ts'
import { type Localizacion, REGION_DE, REGIONES } from '../datos/vocabulario.ts'
import { useIdioma } from '../i18n/contexto.ts'
import type { NombreAspecto } from '../silueta/aspectos.ts'
import { Silueta } from '../silueta/Silueta.tsx'
import { useConsulta } from '../silueta/usos.ts'
import { type Acierto, aciertoPorRegion, BRAZO, MODELO, riegoDe, sePuedeMedir } from './acierto.ts'

export function Portada({ aspecto }: { aspecto: NombreAspecto }) {
  const { t } = useIdioma()
  const [zona, ponZona] = useState<Localizacion | null>(null)
  const [nevus, ponNevus] = useState(false)
  const tabla = useOpcional('silueta')
  const acierto = useMemo(() => aciertoPorRegion(tabla, 'nv', 'test'), [tabla])
  const riego = useMemo(() => (nevus && acierto ? riegoDe(acierto) : null), [nevus, acierto])

  return (
    <section className="portada">
      <div data-velo className="portada-texto max-w-[35rem]">
        <h1 className="portada-titular text-titular">{t('portada.titular')}</h1>
        <p className="portada-entrada max-w-[30rem] text-lectura text-suave lg:text-destacado">{t('portada.entrada')}</p>
        {acierto && (
          <button type="button" className="boton portada-boton" aria-pressed={nevus} onClick={() => ponNevus(!nevus)}>
            {t('portada.verNevus')}
          </button>
        )}
      </div>
      <Senalada zona={zona} acierto={nevus ? acierto : null} />
      <div data-hueco className="portada-hueco" />
      <div data-velo className="portada-tabla">{nevus && acierto && <Tabla zona={zona} acierto={acierto} />}</div>
      <Silueta
        aspecto={aspecto}
        riego={riego}
        zona={zona}
        alSenalar={ponZona}
        nombre={t('silueta.nombre')}
        nombreZona={(z) => t(`zona.${z}`)}
      />
    </section>
  )
}

/** La zona señalada y, con los lunares a la vista, cuánto acierta el clasificador en su región. */
function Senalada({ zona, acierto }: { zona: Localizacion | null; acierto: Acierto | null }) {
  const { t, pct } = useIdioma()
  const conRaton = useConsulta('(hover: hover)')
  const region = zona && REGION_DE[zona]
  const fila = region ? acierto?.[region] : undefined
  return (
    <p data-velo aria-live="polite" className="portada-zona" data-dos-lineas={!!acierto || undefined}>
      {zona ? (
        <>
          <span className="block font-titular text-subtitulo leading-tight">{t(`zona.${zona}`)}</span>
          {acierto && region && (
            <span className="block">
              {t(`region.${region}`)}: {sePuedeMedir(fila) ? <strong>{pct(fila.recall)}</strong> : t('silueta.pocos')}
            </span>
          )}
        </>
      ) : (
        <span className="font-titular text-destacado text-suave">{t(conRaton ? 'silueta.pistaRaton' : 'silueta.pistaTacto')}</span>
      )}
      {/* En el móvil la tabla queda debajo del cuerpo: la leyenda va también aquí, al lado de la cabeza. */}
      {!zona && acierto && (
        <span aria-hidden="true" className="lg:hidden">
          <Leyenda />
        </span>
      )}
    </p>
  )
}

function Leyenda() {
  const { t } = useIdioma()
  return (
    <span className="leyenda">
      <span style={{ '--trazo': 'var(--arteria)' } as CSSProperties}>{t('silueta.llenos')}</span>
      <span style={{ '--trazo': 'var(--vacio)' } as CSSProperties}>{t('silueta.vacios')}</span>
    </span>
  )
}

function Tabla({ zona, acierto }: { zona: Localizacion | null; acierto: Acierto }) {
  const { t, num, pct } = useIdioma()
  const region = zona && REGION_DE[zona]
  return (
    <>
      <table className="acierto">
        <caption>{t('silueta.acierto')}</caption>
        <tbody>
          {REGIONES.map((r) => {
            const f = acierto[r]
            return (
              <tr key={r} data-activa={r === region || undefined}>
                <th scope="row">{t(`region.${r}`)}</th>
                {sePuedeMedir(f) ? (
                  <>
                    <td className="acierto-valor">{pct(f.recall)}</td>
                    <td>{t('silueta.casos', { n: num(f.n) })}</td>
                  </>
                ) : (
                  <td colSpan={2}>{t('silueta.pocos')}</td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-3">
        <Leyenda />
      </p>
      <p className="mt-3 text-nota text-suave">{t('silueta.fuente', { split: t('split.test'), modelo: MODELO, brazo: BRAZO })}</p>
    </>
  )
}
