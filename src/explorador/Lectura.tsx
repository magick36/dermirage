import type { CSSProperties } from 'react'
import type { FilaTabla } from '../datos/tipos.ts'
import { type Lesion, LESIONES, REGIONES, type Region, regionDe, type Zona } from '../datos/vocabulario.ts'
import { useIdioma } from '../i18n/contexto.ts'
import { useConsulta } from '../silueta/usos.ts'
import { BRAZO, type Casillas, diferencia, MODELO, PARTICION, sePuedeMedir } from './acierto.ts'
import { useNombreZona } from './nombres.ts'

/** La zona que se mira y, si hay una lesión elegida, cuánto acierta ahí el clasificador. */
export function Senalada({ zona, dx, celdas }: { zona: Zona | null; dx: Lesion | undefined; celdas: Casillas | null }) {
  const { t } = useIdioma()
  const nombreZona = useNombreZona()
  const conRaton = useConsulta('(hover: hover)')
  const fila = dx && celdas?.[dx]
  return (
    <div data-velo className="lectura-zona" data-con-frase={fila ? true : undefined}>
      {zona ? (
        <h2 className="text-subtitulo leading-tight">{nombreZona(zona)}</h2>
      ) : (
        <p className="font-titular text-destacado text-suave">{t(conRaton ? 'silueta.pistaRaton' : 'silueta.pistaTacto')}</p>
      )}
      {zona && dx && celdas && <Frase dx={dx} region={regionDe(zona)} celdas={celdas} />}
      {/* En el móvil la tabla queda debajo del cuerpo: la leyenda va también aquí, al lado de la cabeza. */}
      {!zona && fila && (
        <div aria-hidden="true" className="mt-1 lg:hidden">
          <Leyenda dx={dx!} celdas={celdas!} />
        </div>
      )}
    </div>
  )
}

function Frase({ dx, region, celdas }: { dx: Lesion; region: Region | null; celdas: Casillas }) {
  const { t, num } = useIdioma()
  if (!region) return <p className="mt-2">{t('lectura.sinRegion')}</p>
  const f = celdas[dx]?.[region]
  const enRegion = t(`enRegion.${region}`)
  if (!sePuedeMedir(f)) return <p className="mt-2">{t('lectura.pocosAqui', { enRegion })}</p>
  const que = diferencia(f)
  const ic = f.brecha_ic95
  const signo = que === 'mejor' ? -1 : 1
  return (
    <>
      <p className="mt-2">
        <Destaca texto={t('lectura.frase', { lesiones: t(`lesionPlural.${dx}`), enRegion, a: `*${num(f.recall)}*` })} />{' '}
        <Destaca texto={f.recall_resto === null ? t('lectura.sinResto') : t('lectura.fraseResto', { b: `*${num(f.recall_resto)}*` })} />
      </p>
      {(que || !f.fiable) && (
        <p className="mt-2 text-nota text-suave">
          {que && ic && f.brecha !== null &&
            t(que === 'peor' ? 'lectura.menos' : que === 'mejor' ? 'lectura.mas' : 'lectura.igual', {
              d: num(f.brecha * signo, 1),
              a: num(signo === 1 ? ic[0] : -ic[1], 1),
              b: num(signo === 1 ? ic[1] : -ic[0], 1),
            })}{' '}
          {!f.fiable && t('lectura.floja', { n: num(f.n) })}
        </p>
      )}
    </>
  )
}

/** «*71*» en negrita: el dato es lo primero que se ve de la frase. */
function Destaca({ texto }: { texto: string }) {
  return texto.split('*').map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : p))
}

export function Leyenda({ dx, celdas }: { dx: Lesion; celdas: Casillas }) {
  const { t } = useIdioma()
  const faltan = REGIONES.some((r) => !sePuedeMedir(celdas[dx]?.[r]))
  const trazo = (c: string) => ({ '--trazo': `var(--${c})` }) as CSSProperties
  return (
    <p className="leyenda">
      <span style={trazo('arteria')}>{t('lectura.llenos')}</span>
      <span style={trazo('vacio')}>{t('lectura.vacios')}</span>
      {faltan && <span style={trazo('sin-dato')}>{t('lectura.sinCasos')}</span>}
    </p>
  )
}

/** Una lesión en las cuatro regiones o, si solo hay zona, las siete lesiones en esa región. */
export function Tabla({ zona, dx, celdas, alElegir }: {
  zona: Zona | null
  dx: Lesion | undefined
  celdas: Casillas
  alElegir: (f: { dx: Lesion } | { zona: Region }) => void
}) {
  const { t } = useIdioma()
  const region = zona && regionDe(zona)
  if (!dx && !region) return null
  if (dx && !celdas[dx]) return null
  return (
    <>
      <table className="acierto">
        <caption>{dx ? t(`reconoce.${dx}`) : t('lectura.enZona', { enRegion: t(`enRegion.${region!}`) })}</caption>
        <thead className="solo-lectores">
          <tr>
            <th scope="col">{t(dx ? 'lectura.zona' : 'lectura.lesion')}</th>
            <th scope="col">{t('lectura.acierto')}</th>
          </tr>
        </thead>
        <tbody>
          {dx
            ? REGIONES.map((r) => <Fila key={r} nombre={t(`region.${r}`)} fila={celdas[dx]?.[r]} activa={r === region} alPulsar={() => alElegir({ zona: r })} />)
            : LESIONES.map((l) => <Fila key={l} nombre={t(`lesionCorta.${l}`)} fila={celdas[l]?.[region!]} alPulsar={() => alElegir({ dx: l })} />)}
        </tbody>
      </table>
      {dx && (
        <div className="mt-3">
          <Leyenda dx={dx} celdas={celdas} />
        </div>
      )}
      <p className="mt-3 text-nota text-suave">{t('lectura.fuente', { split: t(`split.${PARTICION}`), modelo: MODELO, brazo: BRAZO })}</p>
    </>
  )
}

function Fila({ nombre, fila, activa = false, alPulsar }: { nombre: string; fila: FilaTabla | undefined; activa?: boolean; alPulsar: () => void }) {
  const { t, num, pct } = useIdioma()
  const medible = sePuedeMedir(fila)
  return (
    <tr data-activa={activa || undefined}>
      <th scope="row">
        <button type="button" onClick={alPulsar}>
          {nombre}
        </button>
      </th>
      <td>
        {medible ? <strong>{pct(fila.recall)}</strong> : <span className="text-suave">{t('lectura.pocos')}</span>}
        {medible && fila.recall_ic95 && (
          <span className="acierto-detalle">
            {t('lectura.detalleFila', { a: num(fila.recall_ic95[0], 1), b: num(fila.recall_ic95[1], 1), n: num(fila.n) })}
          </span>
        )}
      </td>
    </tr>
  )
}
