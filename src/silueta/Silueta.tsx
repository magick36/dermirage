import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { REGION_DE, type Localizacion, type Region } from '../datos/vocabulario.ts'
import { ASPECTOS, type NombreAspecto } from './aspectos.ts'
import { pintaQuieto } from './lienzo2d.ts'
import { type Encuadre, MAX_ZONAS, Pintor } from './pintor.ts'
import { type Dibujo, useDibujo, useMovimientoReducido } from './usos.ts'

const ALTO_CUERPO = 1000
const ANCHO_CUERPO = 420

export interface PropsSilueta {
  aspecto: NombreAspecto
  /** Parte de las ramas con sangre en cada región (0-1). Sin él, todo el cuerpo tiene sangre. */
  riego?: Partial<Record<Region, number>> | null
  zona: Localizacion | null
  alSenalar: (zona: Localizacion | null) => void
  nombre: string
  nombreZona: (zona: Localizacion) => string
}

/**
 * Ocupa todo su contenedor. El contenedor dice con atributos cómo se reparte el sitio:
 * `data-hueco` en el elemento donde va el cuerpo y `data-velo` en los textos por debajo de
 * los cuales pasan los vasos, atenuados.
 */
export function Silueta(props: PropsSilueta) {
  const dibujo = useDibujo()
  return dibujo ? <Cuerpo {...props} dibujo={dibujo} /> : null
}

function Cuerpo({ aspecto, riego, zona, alSenalar, nombre, nombreZona, dibujo }: PropsSilueta & { dibujo: Dibujo }) {
  const { datos, vasos } = dibujo
  const caja = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const pintor = useRef<Pintor | null>(null)
  const [sinGl, ponSinGl] = useState(false)
  const [encuadre, ponEncuadre] = useState<Encuadre | null>(null)
  const quieto = useMovimientoReducido()
  const id = useId()

  useLayoutEffect(() => {
    const contenedor = caja.current?.parentElement
    const hueco = contenedor?.querySelector('[data-hueco]')
    if (!contenedor || !hueco) return
    const textos = [...contenedor.querySelectorAll('[data-velo]')]
    const mide = () => {
      const c = contenedor.getBoundingClientRect()
      const h = hueco.getBoundingClientRect()
      const escala = Math.min(h.height / ALTO_CUERPO, h.width / ANCHO_CUERPO)
      ponEncuadre({
        ancho: c.width,
        alto: c.height,
        escala,
        x: h.left - c.left + h.width / 2,
        y: h.top - c.top + (h.height - escala * ALTO_CUERPO) / 2,
        textos: textos
          .map((e) => e.getBoundingClientRect())
          .filter((t) => t.width > 0 && t.height > 0)
          .map((t) => [t.left - c.left, t.top - c.top, t.right - c.left, t.bottom - c.top] as const),
      })
    }
    const o = new ResizeObserver(mide)
    for (const e of [contenedor, hueco, ...textos]) o.observe(e)
    mide()
    return () => o.disconnect()
  }, [])

  useEffect(() => {
    const p = lienzo.current && Pintor.crea(lienzo.current, vasos)
    pintor.current = p
    if (!p) ponSinGl(true)
    return () => {
      p?.destruye()
      pintor.current = null
    }
  }, [vasos])

  const objetivo = useMemo(() => {
    const r = new Float32Array(MAX_ZONAS)
    const f = new Float32Array(MAX_ZONAS)
    datos.orden.forEach((z, i) => {
      const region = REGION_DE[z]
      r[i] = (region && riego?.[region]) || 0
      f[i] = z === zona ? 1 : 0
    })
    return { aspecto: ASPECTOS[aspecto], riego: riego ? r : null, foco: f }
  }, [datos, riego, zona, aspecto])

  useEffect(() => {
    if (encuadre) pintor.current?.encuadra(encuadre)
  }, [encuadre])
  useEffect(() => pintor.current?.apunta(objetivo), [objetivo])
  useEffect(() => {
    if (sinGl && lienzo.current && encuadre) pintaQuieto(lienzo.current, vasos, encuadre, objetivo)
  }, [sinGl, vasos, encuadre, objetivo])

  // Fuera de la pantalla no se pinta: ahorra batería.
  useEffect(() => {
    const c = caja.current
    if (!c) return
    const o = new IntersectionObserver(([e]) => pintor.current?.anima(e!.isIntersecting, quieto))
    o.observe(c)
    return () => o.disconnect()
  }, [quieto])

  const sitio = encuadre ? `translate(${encuadre.x} ${encuadre.y}) scale(${encuadre.escala})` : undefined
  const zonas = Object.entries(datos.zonas) as [Localizacion, { d: string }][]
  return (
    <div ref={caja} className="silueta">
      <svg aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="cuerpo-arriba" />
            <stop offset="1" className="cuerpo-abajo" />
          </linearGradient>
        </defs>
        <g transform={sitio}>
          <path className="cuerpo" d={datos.contorno} fill={`url(#${id})`} />
          {zonas.map(([z, { d }]) => (
            <path key={z} className="zona-luz" d={d} data-activa={z === zona || undefined} />
          ))}
        </g>
      </svg>
      <canvas ref={lienzo} aria-hidden="true" />
      <svg role="group" aria-label={nombre}>
        <g transform={sitio}>
          {zonas.map(([z, { d }]) => (
            <path
              key={z}
              d={d}
              className="zona"
              data-pequena={z === 'ear' || undefined}
              role="button"
              tabIndex={0}
              aria-label={nombreZona(z)}
              aria-pressed={z === zona}
              onPointerEnter={(e) => e.pointerType === 'mouse' && alSenalar(z)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && alSenalar(null)}
              onClick={() => alSenalar(z)}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && alSenalar(z)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  alSenalar(z)
                } else if (e.key === 'Escape') alSenalar(null)
              }}
            />
          ))}
        </g>
      </svg>
    </div>
  )
}
