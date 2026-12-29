import type { Ref } from 'react'
import { conMayuscula, frase } from '../buscador/frase.ts'
import { estaVacio, type Filtro } from '../buscador/interpreta.ts'
import { useDatos } from '../datos/almacen.ts'
import type { Lesion, Localizacion } from '../datos/vocabulario.ts'
import { useIdioma } from '../i18n/contexto.ts'
import type { Clave } from '../i18n/textos.ts'
import { aLaVista, alterna, type Cercania, deTipo, type Grupos, MARGEN_EDAD, ORDEN_LESIONES, type Tipo } from './grupos.ts'
import { type Abierta, Rejilla } from './Rejilla.tsx'

const TIPOS: readonly Tipo[] = ['sintetica', 'real', 'ambas']
/** Imágenes que se ven de entrada: una fila por lesión en el índice, unas cuantas cuando ya hay lesión. */
const EN_EL_INDICE = 5
const EN_UN_GRUPO = 20

interface Props {
  ref: Ref<HTMLElement>
  filtro: Filtro
  grupos: Grupos
  tipo: Tipo
  alTipo: (t: Tipo) => void
  alFiltrar: (f: Filtro) => void
  alAbrir: (a: Abierta) => void
  alSenalar: (z: Localizacion | null) => void
}

export function Resultados({ ref, filtro, grupos, tipo, alTipo, alFiltrar, alAbrir, alSenalar }: Props) {
  const { t, num, idioma } = useIdioma()
  const { imagenes, pendientes, fallidos, fase } = useDatos()
  const vacio = estaVacio(filtro)
  const vista = aLaVista(grupos, tipo)
  const nada = vista.every((g) => !g.imagenes.length)
  const cargando = fase === 'cargando' || pendientes > 0
  const hayPersona = !!filtro.sexo || filtro.edad !== undefined
  const busca = JSON.stringify([filtro, tipo])

  return (
    <section ref={ref} className="resultados" aria-label={t('resultados.nombre')}>
      <p className="text-nota text-suave">
        {t('buscador.transparencia')} {t('resultados.raras')}
      </p>
      <h2 className="mt-3 text-subtitulo leading-tight">{vacio ? t('resultados.todas') : conMayuscula(frase(filtro, idioma))}</h2>
      <fieldset className="segmentos">
        <legend className="solo-lectores">{t('resultados.mostrar')}</legend>
        {TIPOS.map((x) => (
          <label key={x}>
            <input type="radio" name="tipo" checked={x === tipo} onChange={() => alTipo(x)} />
            <span>
              {t(`resultados.${x}`)} <span className="segmentos-n">{num(deTipo(grupos.exacta, x).length)}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {hayPersona && (
        <p className="mt-3 text-nota text-suave">
          {filtro.edad !== undefined && t('resultados.edades', { a: Math.max(0, filtro.edad - MARGEN_EDAD), b: filtro.edad + MARGEN_EDAD })}{' '}
          {tipo !== 'real' && t('resultados.pedidos')}
        </p>
      )}

      {cargando && !imagenes.length ? (
        <Esqueleto />
      ) : (
        vista.map(({ cercania, imagenes: suyas }) => {
          if (cercania === 'exacta' && !suyas.length)
            return cargando ? (
              <Esqueleto key="exacta" />
            ) : (
              <p key="exacta" role="status" className="resultados-aviso">
                {t(nada ? 'resultados.nada' : tipo === 'real' ? 'resultados.ningunaReal' : tipo === 'sintetica' ? 'resultados.ningunaSintetica' : 'resultados.ninguna')}
              </p>
            )
          return (
            <div key={cercania} className="grupo">
              {cercania !== 'exacta' && <h3 className="grupo-titulo">{t(tituloDe(cercania, filtro))}</h3>}
              {filtro.dx ? (
                <Rejilla key={busca} imagenes={suyas} minimo={EN_UN_GRUPO} alAbrir={alAbrir} alSenalar={alSenalar} />
              ) : (
                <PorLesion key={busca} imagenes={suyas} filtro={filtro} alFiltrar={alFiltrar} alAbrir={alAbrir} alSenalar={alSenalar} />
              )}
            </div>
          )
        })
      )}
      {fallidos.length > 0 && <p className="mt-6 text-nota">{t('resultados.fallidos')}</p>}
    </section>
  )
}

/** Sin lesión elegida, las imágenes se ordenan como un índice: una fila de cada lesión. */
function PorLesion({ imagenes, filtro, alFiltrar, alAbrir, alSenalar }: Pick<Props, 'filtro' | 'alFiltrar' | 'alAbrir' | 'alSenalar'> & { imagenes: Abierta['lista'] }) {
  const { t, num } = useIdioma()
  return ORDEN_LESIONES.map((dx: Lesion) => {
    const suyas = alterna(imagenes.filter((i) => i.dx === dx))
    if (!suyas.length) return null
    const nombre = t(`lesionCorta.${dx}`)
    return (
      <div key={dx} className="grupo-lesion">
        <h3 className="grupo-titulo">
          <button type="button" aria-label={t('resultados.verLesion', { lesion: nombre, n: num(suyas.length) })} onClick={() => alFiltrar({ ...filtro, dx })}>
            <span>{nombre}</span> <span className="segmentos-n">{num(suyas.length)}</span>
          </button>
        </h3>
        <Rejilla imagenes={suyas} minimo={EN_EL_INDICE} soloMuestra alAbrir={alAbrir} alSenalar={alSenalar} />
      </div>
    )
  })
}

function tituloDe(c: Exclude<Cercania, 'exacta'>, f: Filtro): Clave {
  if (c === 'persona') return f.zona ? (f.dx ? 'resultados.persona' : 'resultados.personaSinLesion') : 'resultados.soloPersona'
  return f.dx ? `resultados.${c}` : `resultados.${c}SinLesion`
}

const Esqueleto = () => (
  <div aria-hidden="true" className="esqueleto">
    {Array.from({ length: 10 }, (_, i) => (
      <span key={i} />
    ))}
  </div>
)
