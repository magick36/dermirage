/**
 * Lee un .zip entero en memoria, sin depender de ningún programa instalado. Comprueba cada
 * fichero con el CRC que trae el propio zip: uno a medio descargar no pasa.
 */
import { crc32, inflateRawSync } from 'node:zlib'

const FIN_DEL_INDICE = 0x06054b50
const ENTRADA = 0x02014b50
const SIN_COMPRIMIR = 0
const DEFLATE = 8

/** Letras, números, «_», «-» y puntos por dentro. Así ninguna ruta se sale de la carpeta («../», «C:», «/»). */
const RUTA = /^[\w-][\w.-]*(\/[\w-][\w.-]*)*$/

export function leeZip(zip: Buffer): Map<string, Buffer> {
  // El índice va al final del fichero, y detrás solo puede haber un comentario.
  let fin = zip.length - 22
  while (fin >= 0 && zip.readUInt32LE(fin) !== FIN_DEL_INDICE) fin--
  if (fin < 0) throw new Error('no es un zip, o está a medio descargar')
  const n = zip.readUInt16LE(fin + 10)
  let p = zip.readUInt32LE(fin + 16)
  if (n === 0xffff || p === 0xffffffff) throw new Error('es un zip de más de 65.535 ficheros o de 4 GB, y este programa no los lee')

  const salida = new Map<string, Buffer>()
  for (let i = 0; i < n; i++) {
    if (p + 46 > zip.length || zip.readUInt32LE(p) !== ENTRADA) throw new Error('el índice del zip está dañado')
    const metodo = zip.readUInt16LE(p + 10)
    const crc = zip.readUInt32LE(p + 16)
    const comprimido = zip.readUInt32LE(p + 20)
    const bytes = zip.readUInt32LE(p + 24)
    const largoNombre = zip.readUInt16LE(p + 28)
    const local = zip.readUInt32LE(p + 42)
    const nombre = zip.toString('utf8', p + 46, p + 46 + largoNombre)
    p += 46 + largoNombre + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32)
    if (nombre.endsWith('/')) continue
    if (!RUTA.test(nombre)) throw new Error(`«${nombre}» no es una ruta normal: no la descomprimo`)
    if (salida.has(nombre)) throw new Error(`«${nombre}» está dos veces`)
    try {
      const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28)
      const bruto = zip.subarray(inicio, inicio + comprimido)
      const datos =
        metodo === SIN_COMPRIMIR ? bruto : metodo === DEFLATE ? inflateRawSync(bruto, { maxOutputLength: Math.max(bytes, 1) }) : null
      if (!datos || datos.length !== bytes || crc32(datos) !== crc) throw new Error('no cuadra')
      salida.set(nombre, datos)
    } catch {
      throw new Error(`«${nombre}» está dañado dentro del zip: vuelve a descargarlo`)
    }
  }
  return salida
}
