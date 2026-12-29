/** Los pocos iconos de la web, dibujados con el mismo trazo. Siempre decorativos: el nombre lo pone el botón. */
const TRAZOS = {
  cruz: 'M3.5 3.5l9 9m0-9l-9 9',
  abajo: 'M3.5 6l4.5 4.5L12.5 6',
  izquierda: 'M10 3.5L5.5 8l4.5 4.5',
  derecha: 'M6 3.5L10.5 8 6 12.5',
  girar: 'M13.5 8c0 1.7-2.5 3-5.5 3s-5.5-1.3-5.5-3S5 5 8 5c1.6 0 3 .35 4 .95M12.4 2.8l-.2 3.3-3.3-.2',
  reproducir: 'M5 3.2l7.6 4.8L5 12.8z',
  pausar: 'M5.5 3.5v9m5-9v9',
} as const
export type NombreIcono = keyof typeof TRAZOS

export function Icono({ de }: { de: NombreIcono }) {
  return (
    <svg className="icono" viewBox="0 0 16 16" aria-hidden="true">
      <path d={TRAZOS[de]} />
    </svg>
  )
}
