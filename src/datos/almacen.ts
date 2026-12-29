/** El estado de los datos para React: el catálogo primero y los lotes según van llegando. */
import { useEffect, useState, useSyncExternalStore } from 'react'
import { NoExiste, type Opcional, Paquete } from './carga.ts'
import type { Catalogo, Imagen, Lote } from './tipos.ts'

export interface EstadoDatos {
  /** `sin-datos`: la web está publicada sin paquete todavía. */
  fase: 'cargando' | 'listo' | 'sin-datos' | 'error'
  ejemplo: boolean
  catalogo: Catalogo | null
  lotes: Readonly<Record<string, Lote>>
  /** Todas las imágenes que han llegado, en el orden del catálogo. */
  imagenes: readonly Imagen[]
  /** Lotes que aún se están cargando. */
  pendientes: number
  /** Lotes que no se han podido leer. */
  fallidos: readonly string[]
}

const A_LA_VEZ = 4

export function creaAlmacen(eligePaquete: () => Promise<{ paquete: Paquete; ejemplo: boolean } | null>) {
  const inicial: EstadoDatos = {
    fase: 'cargando', ejemplo: false, catalogo: null, lotes: {}, imagenes: [], pendientes: 0, fallidos: [],
  }
  let estado = inicial
  let paquete: Promise<Paquete | null> | null = null
  const oyentes = new Set<() => void>()
  const pon = (cambio: Partial<EstadoDatos>) => {
    estado = { ...estado, ...cambio }
    for (const o of oyentes) o()
  }

  async function carga(): Promise<Paquete | null> {
    try {
      const elegido = await eligePaquete()
      if (!elegido) {
        pon({ fase: 'sin-datos' })
        return null
      }
      const { paquete: p, ejemplo } = elegido
      const catalogo = await p.catalogo()
      pon({ fase: 'listo', ejemplo, catalogo, pendientes: catalogo.lotes.length })
      void cargaLotes(p, catalogo)
      return p
    } catch (e) {
      console.warn('No se han podido leer los datos:', e)
      pon({ fase: e instanceof NoExiste ? 'sin-datos' : 'error' })
      return null
    }
  }

  async function cargaLotes(p: Paquete, { lotes: entradas }: Catalogo) {
    const llegadas = new Map<string, Imagen[]>()
    const cola = [...entradas]
    const trabaja = async () => {
      for (let e = cola.shift(); e; e = cola.shift()) {
        try {
          const { lote, imagenes } = await p.lote(e)
          llegadas.set(e.id, imagenes)
          pon({
            lotes: { ...estado.lotes, [e.id]: lote },
            imagenes: entradas.flatMap((x) => llegadas.get(x.id) ?? []),
            pendientes: estado.pendientes - 1,
          })
        } catch (error) {
          console.warn(`Lote «${e.id}»:`, error)
          pon({ pendientes: estado.pendientes - 1, fallidos: [...estado.fallidos, e.id] })
        }
      }
    }
    await Promise.all(Array.from({ length: A_LA_VEZ }, trabaja))
  }

  return {
    lee: () => estado,
    empieza: () => (paquete ??= carga()),
    reintenta: () => {
      estado = inicial
      pon({})
      paquete = carga()
      return paquete
    },
    escucha: (f: () => void) => {
      oyentes.add(f)
      return () => oyentes.delete(f)
    },
  }
}

/**
 * Publicada, la web lee siempre data/. En el portátil, si aún no hay datos reales, usa el
 * paquete de ejemplo y lo dice con una banda.
 */
async function eligePaquete() {
  const base = import.meta.env.BASE_URL
  if (import.meta.env.DEV) {
    const cual = (await (await fetch(`${base}__paquete`)).json()) as string | null
    return cual ? { paquete: new Paquete(`${base}${cual}/`), ejemplo: cual !== 'data' } : null
  }
  return { paquete: new Paquete(`${base}data/`), ejemplo: false }
}

const almacen = creaAlmacen(eligePaquete)

export function useDatos(): EstadoDatos & { reintenta: () => void } {
  const estado = useSyncExternalStore(almacen.escucha, almacen.lee)
  useEffect(() => void almacen.empieza(), [])
  return { ...estado, reintenta: () => void almacen.reintenta() }
}

/** Una parte opcional del paquete: undefined mientras carga y null si no está. */
export function useOpcional<K extends Opcional>(que: K) {
  type Dato = Awaited<ReturnType<typeof Paquete.prototype.opcional<K>>>
  const [dato, pon] = useState<Dato | undefined>(undefined)
  const { catalogo } = useDatos()
  useEffect(() => {
    let vigente = true
    void almacen
      .empieza()
      .then((p) => p?.opcional(que) ?? null)
      .then((d) => vigente && pon(d as Dato))
    return () => {
      vigente = false
    }
  }, [que, catalogo])
  return dato
}
