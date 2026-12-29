/** La serie de pasos: la misma imagen en varios momentos de su generación. */
import type { SeriePasos } from '../datos/tipos.ts'
import { ORDEN_LESIONES } from '../explorador/grupos.ts'

export type Grupo = SeriePasos['grupos'][number]

/** Los ejemplos por tandas: en cada una, una imagen de cada lesión, siempre en el mismo orden. */
export function tandas(serie: SeriePasos): Grupo[][] {
  const porLesion = ORDEN_LESIONES.map((dx) => serie.grupos.filter((g) => g.dx === dx)).filter((g) => g.length)
  const cuantas = Math.min(...porLesion.map((g) => g.length))
  return Array.from({ length: Number.isFinite(cuantas) ? cuantas : 0 }, (_, k) => porLesion.map((g) => g[k]!))
}

/** Los pasos que se pueden enseñar: los que tienen todos los grupos. */
export function pasosDe(serie: SeriePasos): number[] {
  const [primero, ...resto] = serie.grupos.map((g) => g.frames.map((f) => f.paso))
  return (primero ?? []).filter((p) => resto.every((r) => r.includes(p))).sort((a, b) => a - b)
}

/** Con qué paso se abre: aún hay ruido, pero la lesión ya se intuye. */
export function pasoInicial(pasos: readonly number[], total: number): number {
  const meta = total * 0.8
  return pasos.reduce((mejor, p, i) => (Math.abs(p - meta) < Math.abs(pasos[mejor]! - meta) ? i : mejor), 0)
}

/** Milisegundos por paso al reproducir: los 31 pasos duran unos 5 segundos. */
export const MS_POR_PASO = 165
