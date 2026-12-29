import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { Icono } from '../componentes/iconos.tsx'
import { useOpcional } from '../datos/almacen.ts'
import type { SeriePasos } from '../datos/tipos.ts'
import type { Lesion } from '../datos/vocabulario.ts'
import { useIdioma } from '../i18n/contexto.ts'
import { useConsulta } from '../silueta/usos.ts'
import { type Grupo, MS_POR_PASO, pasoInicial, pasosDe, tandas } from './serie.ts'

/** De ruido a lesión, paso a paso. Si el paquete no trae la serie, la sección no sale. */
export function Pasos() {
  const serie = useOpcional('pasos')
  if (!serie?.grupos.length) return null
  return <Tira serie={serie} />
}

function Tira({ serie }: { serie: SeriePasos }) {
  const { t, num } = useIdioma()
  const [ejemplos] = useState(() => tandas(serie))
  const [pasos] = useState(() => pasosDe(serie))
  const [tanda, ponTanda] = useState(0)
  const [k, ponK] = useState(() => pasoInicial(pasos, serie.pasos_totales))
  const [enMarcha, ponEnMarcha] = useState(false)
  /** Hasta que alguien mueve el deslizador, reproducir empieza desde el principio. */
  const intacto = useRef(true)
  // En pantallas anchas, las siete lesiones a la vez; en el móvil, una grande.
  const todas = useConsulta('(min-width: 48rem)')
  const [dx, ponDx] = useState<Lesion>(ejemplos[0]![0]!.dx)
  const [cerca, ponCerca] = useState(false)
  const caja = useRef<HTMLElement>(null)

  // Las imágenes se piden al acercarse a la sección, no al abrir la página.
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => e!.isIntersecting && ponCerca(true), { rootMargin: '800px' })
    o.observe(caja.current!)
    return () => o.disconnect()
  }, [])

  const ultimo = pasos.length - 1
  const andando = enMarcha && k < ultimo
  useEffect(() => {
    if (!andando) return
    const e = setTimeout(() => ponK(k + 1), (pasos[k + 1]! - pasos[k]!) * MS_POR_PASO)
    return () => clearTimeout(e)
  }, [andando, k, pasos])

  const reproduce = () => {
    if (!andando && (intacto.current || k >= ultimo)) ponK(0)
    intacto.current = false
    ponEnMarcha(!andando)
  }

  const suyos = ejemplos[tanda]!
  const vistos = todas ? suyos : suyos.filter((g) => g.dx === dx)
  const lee = t('pasos.paso', { i: pasos[k]!, n: serie.pasos_totales })
  return (
    <section ref={caja} className="pasos" aria-labelledby="pasos-titulo">
      <div className="pasos-cabeza">
        <h2 id="pasos-titulo" className="text-seccion">
          {t('pasos.titulo')}
        </h2>
        <p className="text-destacado text-suave">{t('pasos.frase')}</p>
      </div>
      <ul className="pasos-tira" style={{ '--n': vistos.length } as CSSProperties}>
        {vistos.map((g) => (
          <Placa key={g.seed} grupo={g} pasos={pasos} k={k} cerca={cerca} />
        ))}
      </ul>
      <div className="pasos-mandos">
        <button type="button" className="boton pasos-boton" onClick={reproduce}>
          <Icono de={andando ? 'pausar' : 'reproducir'} />
          {t(andando ? 'pasos.pausar' : 'pasos.reproducir')}
        </button>
        <p className="pasos-paso">{lee}</p>
        <input
          type="range"
          className="pasos-barra"
          min={0}
          max={ultimo}
          step={1}
          value={k}
          aria-label={t('pasos.deslizador')}
          aria-valuetext={lee}
          style={{ '--parte': k / ultimo } as CSSProperties}
          onChange={(e) => {
            intacto.current = false
            ponEnMarcha(false)
            ponK(Number(e.target.value))
          }}
        />
        {!todas && (
          <span className="ficha pasos-elige">
            <span className="ficha-menu">
              <span aria-hidden="true">{t(`lesionCorta.${dx}`)}</span>
              <Icono de="abajo" />
              <select aria-label={t('buscador.lesion')} value={dx} onChange={(e) => ponDx(e.target.value as Lesion)}>
                {suyos.map((g) => (
                  <option key={g.dx} value={g.dx}>
                    {t(`lesionCorta.${g.dx}`)}
                  </option>
                ))}
              </select>
            </span>
          </span>
        )}
        {ejemplos.length > 1 && (
          <button type="button" className="boton pasos-boton pasos-otros" onClick={() => ponTanda((tanda + 1) % ejemplos.length)}>
            {t(todas ? 'pasos.otros' : 'pasos.otro')}
          </button>
        )}
      </div>
      <p className="pasos-nota text-nota text-suave">
        {t('pasos.nota', { vistos: num(pasos.length), n: serie.pasos_totales, muestreador: serie.muestreador, cfg: num(serie.cfg, 1) })}
      </p>
    </section>
  )
}

/** Los pasos van apilados y cada uno tapa al anterior: así se funden sin dejar ver el fondo. */
function Placa({ grupo, pasos, k, cerca }: { grupo: Grupo; pasos: readonly number[]; k: number; cerca: boolean }) {
  const { t } = useIdioma()
  const lesion = t(`lesionCorta.${grupo.dx}`)
  return (
    <li>
      <div className="miniatura" role="img" aria-label={t('pasos.alt', { lesion: t(`lesion.${grupo.dx}`), i: pasos[k]!, n: pasos.at(-1)! })}>
        {cerca &&
          pasos.map((p, i) => (
            <img key={p} src={grupo.frames.find((f) => f.paso === p)!.img256} width={256} height={256} decoding="async" alt="" data-visto={i <= k || undefined} />
          ))}
        <span className="sello sello-sintetica" aria-hidden="true">
          {t('imagen.sintetica')}
        </span>
      </div>
      <p className="pasos-lesion">{lesion}</p>
    </li>
  )
}
