import type { FilaTabla, TablaSilueta } from '../datos/tipos.ts'
import { type Lesion, MINIMO_MOSTRABLE, type Particion, REGIONES, type Region } from '../datos/vocabulario.ts'

/** El clasificador que enseña la silueta: el mejor del TFG, entrenado solo con imágenes reales. */
export const MODELO = 'ViT-B/16'
export const BRAZO = 'A'

export type Acierto = Partial<Record<Region, FilaTabla>>

/** Las casillas lesión × región (nivel 2B) de un clasificador. null si el paquete no las trae. */
export function aciertoPorRegion(tabla: TablaSilueta | null | undefined, dx: Lesion, split: Particion): Acierto | null {
  const salida: Acierto = {}
  for (const f of tabla?.filas ?? [])
    if (f.split === split && f.modelo === MODELO && f.brazo === BRAZO && f.dx === dx && f.region && REGIONES.includes(f.region) && !f.sexo)
      salida[f.region] = f
  return Object.keys(salida).length ? salida : null
}

/** Con menos de 5 imágenes no se enseña ningún número. */
export const sePuedeMedir = (f: FilaTabla | undefined): f is FilaTabla & { recall: number } =>
  !!f && f.mostrable && f.n >= MINIMO_MOSTRABLE && f.recall !== null

export function riegoDe(acierto: Acierto): Partial<Record<Region, number>> {
  const r: Partial<Record<Region, number>> = {}
  for (const region of REGIONES) {
    const f = acierto[region]
    if (sePuedeMedir(f)) r[region] = f.recall / 100
  }
  return r
}
