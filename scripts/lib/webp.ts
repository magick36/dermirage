/** Ancho y alto de un WebP, leídos de sus primeros 30 bytes. null si no es un WebP. */
export function medidasWebp(b: Uint8Array): [ancho: number, alto: number] | null {
  if (b.length < 30) return null
  const texto = (i: number) => String.fromCharCode(...b.subarray(i, i + 4))
  if (texto(0) !== 'RIFF' || texto(8) !== 'WEBP') return null
  const u16 = (i: number) => b[i]! | (b[i + 1]! << 8)
  const u24 = (i: number) => u16(i) | (b[i + 2]! << 16)
  switch (texto(12)) {
    case 'VP8 ':
      return [u16(26) & 0x3fff, u16(28) & 0x3fff]
    case 'VP8L': {
      const v = u24(21) + b[24]! * 0x1000000
      return [(v & 0x3fff) + 1, ((v >>> 14) & 0x3fff) + 1]
    }
    case 'VP8X':
      return [u24(24) + 1, u24(27) + 1]
    default:
      return null
  }
}
