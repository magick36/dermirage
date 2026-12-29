/** Cuánto acierta el clasificador en cada casilla lesión × región, tal como lo mide el TFG. */
import type { FilaTabla, TablaSilueta } from '../datos/tipos.ts'
import { type Lesion, LESIONES, MINIMO_MOSTRABLE, type Particion, REGIONES, type Region } from '../datos/vocabulario.ts'

/** El clasificador que enseña la silueta: el mejor del TFG, entrenado solo con imágenes reales, en el test final. */
export const MODELO = 'ViT-B/16'
export const BRAZO = 'A'
export const PARTICION: Particion = 'test'

export type Casillas = Partial<Record<Lesion, Partial<Record<Region, FilaTabla>>>>

/** Las casillas (nivel 2B) del clasificador que enseña la web. null si el paquete no las trae. */
export function casillas(tabla: TablaSilueta | null | undefined): Casillas | null {
  const salida: Casillas = {}
  for (const f of tabla?.filas ?? [])
    if (f.split === PARTICION && f.modelo === MODELO && f.brazo === BRAZO && !f.sexo && LESIONES.includes(f.dx) && f.region && REGIONES.includes(f.region))
      (salida[f.dx] ??= {})[f.region] = f
  return Object.keys(salida).length ? salida : null
}

/** Con menos de 5 imágenes no se enseña ningún número. */
export const sePuedeMedir = (f: FilaTabla | undefined): f is FilaTabla & { recall: number } =>
  !!f && f.mostrable && f.n >= MINIMO_MOSTRABLE && f.recall !== null

/** Parte de los vasos con sangre en cada región (0-1). Si falta una región, no hay casos para medirla. */
export type Riego = Partial<Record<Region, number>>

export function riegoDe(c: Casillas | null, dx: Lesion | undefined): Riego | null {
  const fila = dx && c?.[dx]
  if (!fila) return null
  const r: Riego = {}
  for (const region of REGIONES) {
    const f = fila[region]
    if (sePuedeMedir(f)) r[region] = f.recall / 100
  }
  return r
}

export type Diferencia = 'peor' | 'mejor' | 'no-demostrada' | null

/** Si acierta menos aquí que en el resto del cuerpo. Solo cuenta si el IC95 de la diferencia no pasa por 0. */
export function diferencia(f: FilaTabla | undefined): Diferencia {
  if (!sePuedeMedir(f) || f.brecha === null || !f.brecha_ic95) return null
  const [a, b] = f.brecha_ic95
  return a > 0 ? 'peor' : b < 0 ? 'mejor' : 'no-demostrada'
}

/** La región donde peor reconoce una lesión, si la diferencia está demostrada. */
export function peorRegion(c: Casillas | null, dx: Lesion): Region | null {
  let peor: Region | null = null
  for (const region of REGIONES) {
    const f = c?.[dx]?.[region]
    if (diferencia(f) === 'peor' && (!peor || f!.brecha! > c![dx]![peor]!.brecha!)) peor = region
  }
  return peor
}
