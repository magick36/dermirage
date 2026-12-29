/** Cómo se ve la sangre. Los colores, en RGB de 0 a 255; lo demás, sin unidades salvo que se diga. */
type Color = readonly [number, number, number]

export const SANGRE = {
  arteriaCerca: [152, 6, 30] as Color,
  arteriaLejos: [218, 44, 72] as Color,
  venaCerca: [88, 12, 46] as Color,
  venaLejos: [156, 38, 92] as Color,
  /** Rama sin sangre, azul como una piel sin oxígeno: lo que al clasificador se le escapa. */
  vacio: [22, 98, 158] as Color,
  /** Zona con muy pocos casos para medir nada: ni roja ni azul. */
  sinDato: [104, 138, 128] as Color,
  /** Color de la onda al pasar. */
  ondaArteria: [255, 74, 66] as Color,
  ondaVena: [176, 40, 92] as Color,
  /** Cuánto tiñe la onda (0-1) y cuánto ensancha los vasos. */
  onda: 0.9,
  latido: 0.2,
  /** Resplandor de la onda: intensidad y radio en px. */
  halo: 1.6,
  haloRadio: 9,
  sombra: [132, 42, 62] as Color,
  sombraAlfa: 0.16,
  /** Canto oscuro y reflejo que dan volumen a los vasos gruesos. */
  volumen: 0.5,
  reflejo: 0.5,
  /** Opacidad de cada fase (principal, gruesas, medias y finas) y de lo que sale por los lados. */
  fases: [1, 1, 0.92, 0.78] as const,
  /** Lo mismo cuando se enseña el riego: hacen falta también las ramas finas, que son las que se vacían. */
  fasesRiego: [0.8, 1, 0.95, 0.9] as const,
  fuera: 0.9,
  /** Unidades por segundo, unidades entre ondas, y lo afilados que son la cola y el frente. */
  velocidad: 380,
  largo: 620,
  cola: 5,
  frente: 26,
  /** Segundo golpe del latido («lub-dub»). */
  eco: 0.35,
}
