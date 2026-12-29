import { useEffect, useMemo, useRef, useState } from 'react'
import type { Filtro } from '../buscador/interpreta.ts'
import { EstadoDatos } from '../componentes/EstadoDatos.tsx'
import { Icono } from '../componentes/iconos.tsx'
import { useDatos, useOpcional } from '../datos/almacen.ts'
import type { Localizacion, Zona } from '../datos/vocabulario.ts'
import { useIdioma } from '../i18n/contexto.ts'
import type { Cara } from '../silueta/geometria.ts'
import { Silueta } from '../silueta/Silueta.tsx'
import { casillas, peorRegion, riegoDe } from './acierto.ts'
import { Buscador } from './Buscador.tsx'
import { useBusqueda } from './busqueda.ts'
import { agrupa, deTipo, ordena } from './grupos.ts'
import { Senalada, Tabla } from './Lectura.tsx'
import { Placa } from './Placa.tsx'
import type { Abierta } from './Rejilla.tsx'
import { Resultados } from './Resultados.tsx'

/** Zonas que solo se ven por un lado: al elegirlas, el cuerpo se gira. */
const CARA_DE: Partial<Record<Zona, Cara>> = { back: 'espalda', face: 'frente', chest: 'frente', abdomen: 'frente', genital: 'frente' }

/**
 * La portada y el explorador son la misma pieza: el cuerpo se queda quieto a un lado y las
 * imágenes pasan por el otro. Lo que se busca se ilumina en el cuerpo, y al revés.
 */
export function Explorador() {
  const { t, idioma } = useIdioma()
  const { fase, imagenes } = useDatos()
  const { texto, leido, tipo, escribe, filtra, ponTipo } = useBusqueda(idioma)
  const { filtro } = leido
  const [senalada, ponSenalada] = useState<Localizacion | null>(null)
  const [abierta, ponAbierta] = useState<(Abierta & { desde: DOMRect | null }) | null>(null)
  const resultados = useRef<HTMLElement>(null)

  const tabla = useOpcional('silueta')
  const celdas = useMemo(() => casillas(tabla), [tabla])
  const peor = useMemo(() => peorRegion(celdas, 'nv'), [celdas])

  // Con una imagen abierta, el cuerpo habla de ella.
  const suya = abierta?.lista[abierta.i]
  const dx = suya?.dx ?? filtro.dx
  const elegida = suya?.localization ?? filtro.zona ?? null
  const luz = suya ? elegida : (senalada ?? elegida)
  const riego = useMemo(() => riegoDe(celdas, dx), [celdas, dx])

  const [cara, ponCara] = useState<Cara>('frente')
  const [vista, ponVista] = useState<Zona | null>(null)
  if (vista !== elegida) {
    ponVista(elegida)
    ponCara((elegida && CARA_DE[elegida]) ?? cara)
  }

  const ordenadas = useMemo(() => ordena(imagenes), [imagenes])
  const grupos = useMemo(() => agrupa(ordenadas, filtro), [ordenadas, filtro])
  const n = deTipo(grupos.exacta, tipo).length

  // Si la búsqueda cambia mientras se miran las imágenes, se vuelve a la primera.
  const busca = JSON.stringify([filtro, tipo])
  const antes = useRef(busca)
  useEffect(() => {
    if (antes.current === busca) return
    antes.current = busca
    const r = resultados.current
    if (r && r.getBoundingClientRect().top < Number.parseFloat(getComputedStyle(r).scrollMarginTop) - 1) r.scrollIntoView({ block: 'start' })
  }, [busca])

  const losLunares: Filtro | null = peor && { dx: 'nv', zona: peor }
  const enLosLunares = !!losLunares && filtro.dx === 'nv' && filtro.zona === peor && !filtro.sexo && filtro.edad === undefined
  const eligeZona = (z: Localizacion) => filtra({ ...filtro, zona: filtro.zona === z ? undefined : z })

  return (
    <section data-escenario className="escenario">
      <div data-velo className="escenario-titular">
        <h1 className="text-titular">{t('portada.titular')}</h1>
        <p className="mt-5 hidden max-w-[30rem] text-destacado text-suave lg:block">{t('portada.entrada')}</p>
        <p className="mt-4 text-lectura text-suave lg:hidden">{t('portada.entradaCorta')}</p>
        {losLunares && (
          <button type="button" className="boton mt-5 lg:mt-7" aria-pressed={enLosLunares} onClick={() => filtra(enLosLunares ? {} : losLunares)}>
            {t('portada.verNevus')}
          </button>
        )}
      </div>

      <div className="escenario-cuerpo">
        <Senalada zona={luz} dx={dx} celdas={celdas} />
        <div data-hueco className="escenario-hueco">
          <button
            type="button"
            className="boton boton-girar"
            aria-label={t(cara === 'frente' ? 'silueta.verEspalda' : 'silueta.verFrente')}
            onClick={() => ponCara(cara === 'frente' ? 'espalda' : 'frente')}
          >
            <Icono de="girar" />
            {t(cara === 'frente' ? 'silueta.botonEspalda' : 'silueta.botonFrente')}
          </button>
        </div>
        <div data-velo className="escenario-tabla">
          {celdas && <Tabla zona={luz} dx={dx} celdas={celdas} alElegir={(f) => filtra({ ...filtro, ...f })} />}
        </div>
        <Silueta
          cara={cara}
          riego={riego}
          luz={luz}
          elegida={elegida}
          alSenalar={ponSenalada}
          alElegir={eligeZona}
          nombre={(c) => t(`silueta.${c}`)}
          nombreZona={(z) => t(`zona.${z}`)}
        />
      </div>

      <div data-velo className="escenario-imagenes">
        {fase === 'sin-datos' || fase === 'error' ? (
          <EstadoDatos />
        ) : (
          <>
            <Buscador
              texto={texto}
              leido={leido}
              n={n}
              alEscribir={escribe}
              alFiltrar={filtra}
              alVer={() => resultados.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })}
            />
            <Resultados
              ref={resultados}
              filtro={filtro}
              grupos={grupos}
              tipo={tipo}
              alTipo={ponTipo}
              alFiltrar={filtra}
              alAbrir={(a) => {
                ponSenalada(null)
                ponAbierta({ ...a, desde: document.activeElement?.getBoundingClientRect() ?? null })
              }}
              alSenalar={ponSenalada}
            />
          </>
        )}
      </div>
      {abierta && <Placa abierta={abierta} desde={abierta.desde} alIr={(i) => ponAbierta({ ...abierta, i, desde: null })} alCerrar={() => ponAbierta(null)} />}
    </section>
  )
}
