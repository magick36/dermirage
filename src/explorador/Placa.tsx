import { animate } from 'framer-motion/dom/mini'
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icono } from '../componentes/iconos.tsx'
import { useDatos, useOpcional } from '../datos/almacen.ts'
import type { Imagen } from '../datos/tipos.ts'
import { UMBRAL_MEMORIZADA } from '../datos/vocabulario.ts'
import { useIdioma } from '../i18n/contexto.ts'
import { traducePaquete } from '../i18n/textos.ts'
import { useMovimientoReducido } from '../silueta/usos.ts'
import { type Abierta, Foto } from './Rejilla.tsx'

/**
 * La imagen ampliada con todo lo que se sabe de ella. En el escritorio ocupa la columna de
 * las imágenes y deja a la vista el cuerpo, con la zona iluminada; en el móvil, toda la pantalla.
 */
export function Placa({ abierta: { lista, i }, desde, alIr, alCerrar }: {
  abierta: Abierta
  /** Dónde estaba la miniatura pulsada: la imagen crece desde ahí. */
  desde: DOMRect | null
  alIr: (i: number) => void
  alCerrar: () => void
}) {
  const { t, num } = useIdioma()
  const dialogo = useRef<HTMLDialogElement>(null)
  const marco = useRef<HTMLDivElement>(null)
  const quieto = useMovimientoReducido()
  const imagen = lista[i]!

  useLayoutEffect(() => {
    const d = dialogo.current
    if (d && !d.open) d.showModal()
    return () => d?.close()
  }, [])

  // Al abrir, crece desde la miniatura.
  const [entrada] = useState(desde)
  useEffect(() => {
    const m = marco.current
    const a = m?.getBoundingClientRect()
    if (!m || !a?.width || !entrada || quieto) return
    const inicio = `translate(${entrada.left - a.left}px, ${entrada.top - a.top}px) scale(${entrada.width / a.width})`
    const c = animate(m, { transform: [inicio, 'translate(0px, 0px) scale(1)'] }, { duration: 0.42, ease: [0.16, 1, 0.3, 1] })
    return () => c.cancel()
  }, [entrada, quieto])

  // La siguiente y la anterior se van pidiendo para que pasar de una a otra no parpadee.
  useEffect(() => {
    for (const k of [i + 1, i - 1]) if (lista[k]) new Image().src = lista[k].img256
  }, [lista, i])

  const ve = (k: number) => lista[k] && alIr(k)
  // Las flechas pasan de imagen; Escape, o pulsar fuera, cierra.
  useEffect(() => {
    const d = dialogo.current!
    const teclea = (e: KeyboardEvent) => {
      const k = { ArrowRight: i + 1, ArrowLeft: i - 1 }[e.key]
      if (k !== undefined && lista[k]) alIr(k)
    }
    const pulsa = (e: MouseEvent) => e.target === d && alCerrar()
    d.addEventListener('keydown', teclea)
    d.addEventListener('click', pulsa)
    return () => {
      d.removeEventListener('keydown', teclea)
      d.removeEventListener('click', pulsa)
    }
  }, [lista, i, alIr, alCerrar])

  return (
    <dialog
      ref={dialogo}
      className="placa"
      aria-label={t('placa.nombre')}
      onCancel={(e) => {
        e.preventDefault()
        alCerrar()
      }}
    >
      <div className="placa-dentro">
        <div className="placa-mandos">
          <p aria-live="polite">{t('placa.posicion', { i: num(i + 1), n: num(lista.length) })}</p>
          <button type="button" className="redondo" aria-label={t('placa.anterior')} disabled={i === 0} onClick={() => ve(i - 1)}>
            <Icono de="izquierda" />
          </button>
          <button type="button" className="redondo" aria-label={t('placa.siguiente')} disabled={i === lista.length - 1} onClick={() => ve(i + 1)}>
            <Icono de="derecha" />
          </button>
          <button type="button" className="redondo" aria-label={t('placa.cerrar')} onClick={alCerrar}>
            <Icono de="cruz" />
          </button>
        </div>
        <div ref={marco} className="miniatura placa-imagen">
          <Foto key={imagen.id} imagen={imagen} grande />
        </div>
        <Datos imagen={imagen} />
      </div>
    </dialog>
  )
}

/** Los filtros automáticos del notebook que la web sabe explicar. */
const PUERTAS = ['negra', 'memorizada_8_orientaciones', 'no_parece_la_clase'] as const

function Datos({ imagen: i }: { imagen: Imagen }) {
  const { t, num, idioma } = useIdioma()
  const { lotes } = useDatos()
  const licencias = useOpcional('licencias')
  const lote = lotes[i.lote]
  const sintetica = i.tipo === 'sintetica'
  const pedida = sintetica && lote?.meta_pedida !== false
  const persona = [i.age === null ? null : t('buscador.anos', { n: i.age }), i.sex && t(`sexo.${i.sex}`).toLowerCase()].filter(Boolean).join(', ')
  const g = lote?.generador
  const puertas = PUERTAS.filter((p) => lote?.puertas?.includes(p))
  const licencia = !sintetica && licencias?.items.find((l) => l.que.includes('HAM10000'))
  return (
    <div className="placa-datos">
      <h2 className="text-subtitulo leading-tight">{t(`lesion.${i.dx}`)}</h2>
      <dl>
        {i.prompt && (
          <Dato nombre={t('placa.prompt')} ancho>
            <span lang="en">{i.prompt}</span>
          </Dato>
        )}
        <Dato nombre={t(pedida ? 'placa.zonaPedida' : 'placa.zona')}>{t(`zona.${i.localization}`)}</Dato>
        <Dato nombre={t(pedida ? 'placa.personaPedida' : 'placa.persona')}>{persona || t('placa.sinDato')}</Dato>
        {typeof i.seed === 'number' && <Dato nombre={t('placa.semilla')}>{String(i.seed)}</Dato>}
        {typeof i.sim_train === 'number' && (
          <Dato nombre={t('placa.parecido')} nota={t('placa.parecidoNota', { umbral: num(UMBRAL_MEMORIZADA, 3) })}>
            {num(i.sim_train, 2)}
          </Dato>
        )}
        {i.dx_type && <Dato nombre={t('placa.confirmado')}>{t(`placa.${i.dx_type}`)}</Dato>}
        {i.image_id && <Dato nombre={t('placa.referencia')}>{i.lesion_id ? `${i.image_id} (${i.lesion_id})` : i.image_id}</Dato>}
        {g && (
          <Dato nombre={t('placa.generador')} nota={t('placa.tamano', { lado: g.resolucion })} ancho>
            {t('placa.receta', { base: g.base, lora: g.lora, muestreador: g.muestreador, pasos: g.pasos, cfg: num(g.cfg, 1) })}
          </Dato>
        )}
        {lote && (
          <Dato nombre={t('placa.lote')} nota={lote.descripcion?.[idioma]} ancho>
            {lote.titulo[idioma]}
          </Dato>
        )}
        {lote?.seleccion && (
          <Dato nombre={t('placa.seleccion')} ancho>
            {lote.seleccion[idioma]}
          </Dato>
        )}
        {puertas.length > 0 && (
          <Dato nombre={t('puertas.que')} ancho>
            {puertas.map((p) => t(`puertas.${p}`)).join('; ')}
          </Dato>
        )}
        {licencia && (
          <Dato nombre={t('placa.licencia')} ancho>
            {traducePaquete(idioma, licencia.licencia)}
          </Dato>
        )}
      </dl>
    </div>
  )
}

function Dato({ nombre, nota, ancho = false, children }: { nombre: string; nota?: string | undefined; ancho?: boolean; children: ReactNode }) {
  return (
    <div data-ancho={ancho || undefined}>
      <dt>{nombre}</dt>
      <dd>{children}</dd>
      {nota && <dd className="text-nota text-suave">{nota}</dd>}
    </div>
  )
}
