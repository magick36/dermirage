/** Cómo se ve la sangre en cada una de las dos propuestas. Los colores, en RGB de 0 a 255. */
type Color = readonly [number, number, number]

export interface Aspecto {
  arteriaCerca: Color
  arteriaLejos: Color
  venaCerca: Color
  venaLejos: Color
  /** Rama sin sangre, azul como una piel sin oxígeno: lo que al clasificador se le escapa. */
  vacio: Color
  vacioAlfa: number
  /** Color de la onda al pasar. */
  ondaArteria: Color
  ondaVena: Color
  /** Cuánto tiñe la onda (0-1), cuánto blanquea el centro de los vasos gruesos y cuánto los ensancha. */
  onda: number
  chispa: number
  latido: number
  /** Resplandor de la onda: intensidad, radio en px y si suma luz (1) o tiñe (0). */
  halo: number
  haloRadio: number
  aditivo: number
  sombra: Color
  sombraAlfa: number
  /** Canto oscuro y reflejo que dan volumen a los vasos gruesos. */
  volumen: number
  reflejo: number
  /** Opacidad de cada fase (principal, gruesas, medias y finas) y de lo que sale por los lados. */
  fases: readonly [number, number, number, number]
  /** Lo mismo cuando se enseña el riego. */
  fasesRiego: readonly [number, number, number, number]
  fuera: number
  /** Unidades por segundo, unidades entre ondas, y lo afilados que son la cola y el frente. */
  velocidad: number
  largo: number
  cola: number
  frente: number
  /** Segundo golpe del latido («lub-dub»). */
  eco: number
}

export const ASPECTOS = {
  /** Paño de quirófano: claro, todos los vasos a la vista, latido tranquilo. */
  quirofano: {
    arteriaCerca: [152, 6, 30],
    arteriaLejos: [218, 44, 72],
    venaCerca: [88, 12, 46],
    venaLejos: [156, 38, 92],
    vacio: [22, 98, 158],
    vacioAlfa: 1,
    ondaArteria: [255, 74, 66],
    ondaVena: [176, 40, 92],
    onda: 0.9,
    chispa: 0,
    latido: 0.2,
    halo: 1.6,
    haloRadio: 9,
    aditivo: 0,
    sombra: [132, 42, 62],
    sombraAlfa: 0.16,
    volumen: 0.5,
    reflejo: 0.5,
    fases: [1, 1, 0.92, 0.78],
    fasesRiego: [0.8, 1, 0.95, 0.9],
    fuera: 0.9,
    velocidad: 380,
    largo: 620,
    cola: 5,
    frente: 26,
    eco: 0.35,
  },
  /** Placa de angiografía: película oscura, solo los vasos grandes y un contraste que se inyecta. */
  angiografia: {
    arteriaCerca: [176, 26, 46],
    arteriaLejos: [128, 24, 44],
    venaCerca: [104, 22, 58],
    venaLejos: [82, 24, 58],
    vacio: [92, 184, 255],
    vacioAlfa: 1,
    ondaArteria: [255, 46, 62],
    ondaVena: [206, 40, 96],
    onda: 1,
    chispa: 0.85,
    latido: 0.35,
    halo: 2.2,
    haloRadio: 14,
    aditivo: 1,
    sombra: [0, 0, 0],
    sombraAlfa: 0,
    volumen: 0.25,
    reflejo: 0.15,
    fases: [1, 0.72, 0.2, 0.05],
    fasesRiego: [0.85, 0.9, 0.75, 0.55],
    fuera: 0.75,
    velocidad: 420,
    largo: 1350,
    cola: 3.4,
    frente: 34,
    eco: 0,
  },
} as const satisfies Record<string, Aspecto>

export type NombreAspecto = keyof typeof ASPECTOS
