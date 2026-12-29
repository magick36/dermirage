import { type ReactNode, type RefObject, type SubmitEvent, useEffect, useRef, useState } from 'react'
import type { Filtro, Interpretacion } from '../buscador/interpreta.ts'
import { Icono } from '../componentes/iconos.tsx'
import { LESIONES, LOCALIZACIONES, REGION_DE, REGIONES, SEXOS, type Zona } from '../datos/vocabulario.ts'
import { useIdioma } from '../i18n/contexto.ts'
import { useNombreZona } from './nombres.ts'

interface Props {
  texto: string
  leido: Interpretacion
  /** Imágenes que cumplen exactamente lo que se busca. */
  n: number
  alEscribir: (texto: string) => void
  alFiltrar: (f: Filtro) => void
  /** Lleva a las imágenes. */
  alVer: () => void
}

/** Edades que ofrece el menú: HAM10000 las da de 5 en 5. */
const EDADES = Array.from({ length: 18 }, (_, i) => i * 5)

export function Buscador({ texto, leido, n, alEscribir, alFiltrar, alVer }: Props) {
  const { t, num } = useIdioma()
  const nombreZona = useNombreZona()
  const { filtro } = leido
  const campo = useRef<HTMLInputElement>(null)
  const sitio = useRef<HTMLDivElement>(null)
  const flota = useFlota(sitio)
  const busca = (e: SubmitEvent) => {
    e.preventDefault()
    // En el móvil, cierra el teclado para que se vean las imágenes.
    campo.current?.blur()
    alVer()
  }
  const quita = (que: keyof Filtro) => {
    const { [que]: _, ...resto } = filtro
    alFiltrar(resto)
  }
  const zona = filtro.zona

  return (
    <>
      <div ref={sitio} aria-hidden="true" />
      <search className="barra" data-flota={flota || undefined}>
        <form role="none" onSubmit={busca} className="barra-campo">
          <input
            ref={campo}
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="campo"
            aria-label={t('buscador.etiqueta')}
            placeholder={t('buscador.ejemplo')}
            value={texto}
            onChange={(e) => alEscribir(e.target.value)}
          />
          {texto && (
            <button
              type="button"
              className="campo-borrar"
              aria-label={t('buscador.borrar')}
              onClick={() => {
                alEscribir('')
                campo.current?.focus()
              }}
            >
              <Icono de="cruz" />
            </button>
          )}
          <button type="submit" className="campo-ver">
            {texto && n > 0 ? t('buscador.ver', { n: num(n) }) : t('buscador.buscar')}
          </button>
        </form>
        <div role="group" aria-label={t('buscador.entendido')} className="fichas">
          <Ficha
            nombre={t('buscador.lesion')}
            valor={filtro.dx}
            texto={filtro.dx && t(`lesionCorta.${filtro.dx}`)}
            alPoner={(v) => alFiltrar({ ...filtro, dx: v as Filtro['dx'] })}
            alQuitar={() => quita('dx')}
          >
            {LESIONES.map((l) => (
              <option key={l} value={l}>
                {t(`lesionCorta.${l}`)}
              </option>
            ))}
          </Ficha>
          <Ficha
            nombre={t('buscador.zona')}
            valor={zona}
            texto={zona && nombreZona(zona)}
            alPoner={(v) => alFiltrar({ ...filtro, zona: v as Zona })}
            alQuitar={() => quita('zona')}
          >
            {REGIONES.map((r) => (
              <optgroup key={r} label={t(`region.${r}`)}>
                <option value={r}>{t('buscador.entera', { region: t(`region.${r}`) })}</option>
                {LOCALIZACIONES.filter((l) => REGION_DE[l] === r && l !== 'trunk' && l !== 'acral').map((l) => (
                  <option key={l} value={l}>
                    {t(`zona.${l}`)}
                  </option>
                ))}
              </optgroup>
            ))}
            <option value="genital">{t('zona.genital')}</option>
          </Ficha>
          <Ficha
            nombre={t('buscador.sexo')}
            valor={filtro.sexo}
            texto={filtro.sexo && t(`sexo.${filtro.sexo}`)}
            alPoner={(v) => alFiltrar({ ...filtro, sexo: v as Filtro['sexo'] })}
            alQuitar={() => quita('sexo')}
          >
            {SEXOS.map((s) => (
              <option key={s} value={s}>
                {t(`sexo.${s}`)}
              </option>
            ))}
          </Ficha>
          <Ficha
            nombre={t('buscador.edad')}
            valor={filtro.edad}
            texto={filtro.edad === undefined ? undefined : t('buscador.anos', { n: filtro.edad })}
            alPoner={(v) => alFiltrar({ ...filtro, edad: Number(v) })}
            alQuitar={() => quita('edad')}
          >
            {[...new Set([...EDADES, ...(filtro.edad === undefined ? [] : [filtro.edad])])].sort((a, b) => a - b).map((e) => (
              <option key={e} value={e}>
                {t('buscador.anos', { n: e })}
              </option>
            ))}
          </Ficha>
        </div>
        <Aclara texto={texto} leido={leido} alFiltrar={alFiltrar} />
      </search>
    </>
  )
}

/**
 * En el móvil el buscador flota abajo hasta que se llega a su sitio. Mientras flota enseña solo
 * el campo; las etiquetas salen cuando ya caben enteras (132 px), y así no da un salto.
 */
function useFlota(sitio: RefObject<HTMLElement | null>) {
  const [flota, pon] = useState(false)
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => pon(!e!.isIntersecting && e!.boundingClientRect.top > 0), { rootMargin: '0px 0px -132px' })
    o.observe(sitio.current!)
    return () => o.disconnect()
  }, [sitio])
  return flota
}

/** Una etiqueta de lo entendido: se cambia con el menú del sistema y se quita con la cruz. */
function Ficha({ nombre, valor, texto, alPoner, alQuitar, children }: {
  nombre: string
  valor: string | number | undefined
  texto: string | undefined
  alPoner: (valor: string) => void
  alQuitar: () => void
  children: ReactNode
}) {
  const { t } = useIdioma()
  return (
    <div className="ficha" data-puesta={valor !== undefined || undefined}>
      <span className="ficha-menu">
        <span aria-hidden="true">{texto ?? nombre}</span>
        {texto === undefined && <Icono de="abajo" />}
        <select aria-label={nombre} value={valor ?? ''} onChange={(e) => (e.target.value === '' ? alQuitar() : alPoner(e.target.value))}>
          <option value="">{t('buscador.cualquiera')}</option>
          {children}
        </select>
      </span>
      {texto !== undefined && (
        <button type="button" aria-label={t('buscador.quitar', { que: texto })} onClick={alQuitar}>
          <Icono de="cruz" />
        </button>
      )}
    </div>
  )
}

/** Lo que no se ha entendido, dicho sin prisa: espera a que se deje de escribir. */
function Aclara({ texto, leido, alFiltrar }: Pick<Props, 'texto' | 'leido' | 'alFiltrar'>) {
  const { t } = useIdioma()
  const [listo, ponListo] = useState(texto)
  useEffect(() => {
    const e = setTimeout(() => ponListo(texto), 700)
    return () => clearTimeout(e)
  }, [texto])
  const { duda, desconocido, sobra, filtro } = leido
  const lista = (p: string[]) => p.map((x) => `«${x}»`).join(', ')
  return (
    <div role="status" className="aclara">
      {listo === texto && duda ? (
        <div className="aclara-duda">
          <span>{t('buscador.duda', { palabra: duda.texto })}</span>
          {duda.lesiones.map((l) => (
            <button key={l} type="button" className="enlace" onClick={() => alFiltrar({ ...filtro, dx: l })}>
              {t(`lesionCorta.${l}`)}
            </button>
          ))}
        </div>
      ) : listo === texto && desconocido.length ? (
        t('buscador.desconocido', { palabras: lista(desconocido.slice(0, 3)) })
      ) : listo === texto && sobra.length ? (
        t('buscador.sobra', { palabras: lista(sobra) })
      ) : null}
    </div>
  )
}
