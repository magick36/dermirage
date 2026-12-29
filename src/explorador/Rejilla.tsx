import { type KeyboardEvent, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Imagen } from '../datos/tipos.ts'
import type { Localizacion } from '../datos/vocabulario.ts'
import { useIdioma } from '../i18n/contexto.ts'

/** Lado mínimo de una miniatura y hueco entre ellas, en px. Nunca menos de 3 por fila. */
const LADO = 104
const HUECO = 8
/** Filas de más que se pintan por encima y por debajo de la pantalla. */
const MARGEN = 2

export interface Abierta {
  lista: readonly Imagen[]
  i: number
}

interface Props {
  imagenes: readonly Imagen[]
  /** Cuántas se ven de entrada, al menos. Se completan filas enteras. */
  minimo: number
  /** Es un adelanto: el resto se ve entrando en la lesión, sin botón de «ver más». */
  soloMuestra?: boolean
  alAbrir: (a: Abierta) => void
  alSenalar: (z: Localizacion | null) => void
}

/** Las filas que caen en la pantalla: con miles de imágenes solo existen esas. */
function useFilasVisibles(caja: RefObject<HTMLElement | null>, filas: number, paso: number): [number, number] {
  const [tramo, pon] = useState<[number, number]>([0, 0])
  useLayoutEffect(() => {
    let turno = 0
    const mide = () => {
      const c = caja.current
      if (!c || paso <= 0) return
      const arriba = c.getBoundingClientRect().top
      const tope = (n: number) => Math.min(filas, Math.max(0, n))
      const desde = tope(Math.floor(-arriba / paso) - MARGEN)
      const hasta = tope(Math.ceil((innerHeight - arriba) / paso) + MARGEN)
      pon((t) => (t[0] === desde && t[1] === hasta ? t : [desde, hasta]))
    }
    const luego = () => {
      cancelAnimationFrame(turno)
      turno = requestAnimationFrame(mide)
    }
    mide()
    // El documento cambia de alto cuando se abre otro grupo: también mueve este.
    const o = new ResizeObserver(luego)
    o.observe(document.documentElement)
    addEventListener('scroll', luego, { passive: true })
    addEventListener('resize', luego)
    return () => {
      cancelAnimationFrame(turno)
      o.disconnect()
      removeEventListener('scroll', luego)
      removeEventListener('resize', luego)
    }
  }, [caja, filas, paso])
  return tramo
}

export function Rejilla({ imagenes, minimo, soloMuestra = false, alAbrir, alSenalar }: Props) {
  const { t, num } = useIdioma()
  const caja = useRef<HTMLUListElement>(null)
  const [ancho, ponAncho] = useState(0)
  const [todas, ponTodas] = useState(false)
  /** La miniatura en la que se entra con el tabulador; las flechas la mueven. */
  const [parada, ponParada] = useState(0)
  const mueve = useRef(false)

  useLayoutEffect(() => {
    const c = caja.current
    if (!c) return
    const mide = () => ponAncho(c.clientWidth)
    mide()
    const o = new ResizeObserver(mide)
    o.observe(c)
    return () => o.disconnect()
  }, [])

  const columnas = Math.max(3, Math.floor((ancho + HUECO) / (LADO + HUECO)))
  const lado = (ancho - HUECO * (columnas - 1)) / columnas
  const paso = ancho > 0 ? lado + HUECO : 0
  const n = todas ? imagenes.length : Math.min(imagenes.length, Math.ceil(minimo / columnas) * columnas)
  const filas = Math.ceil(n / columnas)
  const [desde, hasta] = useFilasVisibles(caja, filas, paso)
  const enfocable = Math.min(parada, n - 1)

  const visibles: number[] = []
  for (let k = desde * columnas; k < Math.min(n, hasta * columnas); k++) visibles.push(k)
  if (paso > 0 && enfocable >= 0 && !visibles.includes(enfocable)) visibles.push(enfocable)

  useEffect(() => {
    if (!mueve.current) return
    mueve.current = false
    caja.current?.querySelector<HTMLElement>(`[data-k="${parada}"]`)?.focus()
  }, [parada])

  const teclea = (e: KeyboardEvent, k: number) => {
    const destino = { ArrowRight: k + 1, ArrowLeft: k - 1, ArrowDown: k + columnas, ArrowUp: k - columnas, Home: 0, End: n - 1 }[e.key]
    if (destino === undefined) return
    e.preventDefault()
    if (destino < 0 || destino >= n) return
    mueve.current = true
    ponParada(destino)
  }

  return (
    <>
      <ul ref={caja} className="rejilla" style={{ height: paso > 0 ? filas * paso - HUECO : undefined }}>
        {paso > 0 &&
          visibles.map((k) => {
            const i = imagenes[k]!
            return (
              <li
                key={i.id}
                aria-setsize={n}
                aria-posinset={k + 1}
                style={{ width: lado, transform: `translate(${(k % columnas) * paso}px, ${Math.floor(k / columnas) * paso}px)` }}
              >
                <button
                  type="button"
                  data-k={k}
                  className="miniatura"
                  tabIndex={k === enfocable ? 0 : -1}
                  onClick={() => {
                    ponParada(k)
                    alAbrir({ lista: imagenes, i: k })
                  }}
                  onKeyDown={(e) => teclea(e, k)}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && alSenalar(i.localization)}
                  onPointerLeave={(e) => e.pointerType === 'mouse' && alSenalar(null)}
                  onFocus={(e) => e.currentTarget.matches(':focus-visible') && alSenalar(i.localization)}
                  onBlur={() => alSenalar(null)}
                >
                  <Foto imagen={i} />
                </button>
              </li>
            )
          })}
      </ul>
      {!soloMuestra && n < imagenes.length && (
        <button type="button" className="boton boton-mas" onClick={() => ponTodas(true)}>
          {t('resultados.mas', { n: num(imagenes.length - n) })}
        </button>
      )}
    </>
  )
}

/** Una imagen del catálogo con su etiqueta dentro: SYNTHETIC o REAL. */
export function Foto({ imagen, grande = false }: { imagen: Imagen; grande?: boolean }) {
  const { t } = useIdioma()
  const sintetica = imagen.tipo === 'sintetica'
  const lado = grande ? 256 : 128
  return (
    <>
      <img
        src={grande ? imagen.img256 : imagen.img128}
        width={lado}
        height={lado}
        decoding="async"
        alt={t(sintetica ? 'imagen.altSintetica' : 'imagen.altReal', { lesion: t(`lesion.${imagen.dx}`), zona: t(`zona.${imagen.localization}`) })}
      />
      <span className={sintetica ? 'sello sello-sintetica' : 'sello'} aria-hidden="true">
        {t(sintetica ? 'imagen.sintetica' : 'imagen.real')}
      </span>
    </>
  )
}
