/** Lee el paquete de datos. Cada fichero se pide una sola vez y lo opcional nunca rompe nada. */
import type { Catalogo, EntradaLote, FondoNube, Imagen, Licencias, Lote, Nube, Resultados, SerieCfg, SeriePasos, TablaNiveles, TablaSilueta } from './tipos.ts'
import { esLesion, esLocalizacion, FORMATO, UMBRAL_MEMORIZADA } from './vocabulario.ts'

type Pide = (url: string, opciones?: RequestInit) => Promise<Response>

/** Lo que puede faltar en un paquete, con la ruta que le da el catálogo. */
interface Opcionales {
  silueta: TablaSilueta
  tabla_niveles: TablaNiveles
  resultados: Resultados
  nube: Nube
  fondo_nube: FondoNube
  licencias: Licencias
  cfg: SerieCfg
  pasos: SeriePasos
}
export type Opcional = keyof Opcionales

function rutaDe(c: Catalogo, que: Opcional): string | null | undefined {
  switch (que) {
    case 'silueta':
    case 'tabla_niveles':
    case 'resultados':
      return c.tfg?.[que]
    case 'cfg':
    case 'pasos':
      return c.series?.find((s) => s.id === que)?.ruta
    default:
      return c[que]
  }
}

/** El fichero no existe (404), que no es lo mismo que no poder leerlo. */
export class NoExiste extends Error {}

const carpeta = (ruta: string) => ruta.slice(0, ruta.lastIndexOf('/') + 1)

export class Paquete {
  /** Carpeta del paquete, terminada en «/». */
  readonly raiz: string
  private readonly pide: Pide
  private readonly guardado = new Map<string, Promise<unknown>>()

  constructor(raiz: string, pide: Pide = (url, o) => fetch(url, o)) {
    this.raiz = raiz
    this.pide = pide
  }

  private json<T>(ruta: string, opciones?: RequestInit): Promise<T> {
    let p = this.guardado.get(ruta)
    if (!p) {
      p = this.pide(this.raiz + ruta, opciones).then((r) => {
        if (r.status === 404) throw new NoExiste(`${ruta}: 404`)
        if (!r.ok) throw new Error(`${ruta}: ${r.status}`)
        return r.json()
      })
      // Si falla, se olvida: la próxima vez se vuelve a intentar.
      p.catch(() => this.guardado.delete(ruta))
      this.guardado.set(ruta, p)
    }
    return p as Promise<T>
  }

  async catalogo(): Promise<Catalogo> {
    // Es lo único que cambia de contenido sin cambiar de nombre: se comprueba siempre.
    const c = await this.json<Catalogo>('catalogo.json', { cache: 'no-cache' })
    if (c.formato !== FORMATO) throw new Error(`catalogo.json: formato «${c.formato}», y la web lee «${FORMATO}»`)
    return c
  }

  async lote(entrada: EntradaLote): Promise<{ lote: Lote; imagenes: Imagen[] }> {
    const version = entrada.huella ? `?v=${encodeURIComponent(entrada.huella)}` : ''
    const lote = await this.json<Lote>(entrada.ruta + version)
    const aqui = this.raiz + carpeta(entrada.ruta)
    const imagenes = lote.imagenes
      .filter((i) => esLesion(i.dx) && esLocalizacion(i.localization) && (entrada.tipo === 'real' || puedeVerse(i)))
      .map((i) => ({ ...i, lote: entrada.id, tipo: entrada.tipo, img128: aqui + i.img128, img256: aqui + i.img256 }))
    return { lote, imagenes }
  }

  /** null si el paquete no lo trae o no se puede leer. */
  async opcional<K extends Opcional>(que: K): Promise<Opcionales[K] | null> {
    try {
      const ruta = rutaDe(await this.catalogo(), que)
      if (!ruta) return null
      const dato = await this.json<Opcionales[K]>(ruta)
      return que === 'pasos' || que === 'cfg' ? (completa(dato as Serie, this.raiz + carpeta(ruta)) as Opcionales[K]) : dato
    } catch (e) {
      if (import.meta.env.DEV) console.warn(`Datos opcionales «${que}»:`, e)
      return null
    }
  }
}

type Serie = SeriePasos | SerieCfg

/** Los fotogramas traen la ruta desde la carpeta de su serie. Si uno está memorizado, su ejemplo no sale. */
function completa(serie: Serie, aqui: string) {
  const grupos = serie.grupos
    .filter((g) => esLesion(g.dx) && ('sim_train' in g ? puedeVerse(g) : g.frames.every(puedeVerse)))
    .map((g) => ({ ...g, frames: g.frames.map((f) => ({ ...f, img256: aqui + f.img256 })) }))
  return { ...serie, grupos }
}

/** Segunda barrera, por si algo se cuela en el paquete: una sintética memorizada no se enseña. */
function puedeVerse(i: { sim_train?: number | null }): boolean {
  return typeof i.sim_train === 'number' && i.sim_train < UMBRAL_MEMORIZADA
}
