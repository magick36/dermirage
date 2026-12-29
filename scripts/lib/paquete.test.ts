import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { crc32, deflateRawSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { conNombresDeLaWeb, deCarpeta, sustituye } from './paquete.ts'
import { leeZip } from './zip.ts'

const bytes = (texto: string) => Buffer.from(texto)
const textos = (m: ReadonlyMap<string, Uint8Array>) => Object.fromEntries([...m].map(([k, v]) => [k, Buffer.from(v).toString()]))

/** Un zip de verdad, hecho a mano: cada fichero comprimido y el índice al final. */
function haceZip(ficheros: Record<string, string>, { comprime = true, comentario = '' } = {}): Buffer {
  const partes: Buffer[] = []
  const indice: Buffer[] = []
  let sitio = 0
  for (const [nombre, texto] of Object.entries(ficheros)) {
    const datos = bytes(texto)
    const cuerpo = comprime ? deflateRawSync(datos) : datos
    const comun = Buffer.alloc(26)
    comun.writeUInt16LE(20, 0)
    comun.writeUInt16LE(comprime ? 8 : 0, 4)
    comun.writeUInt32LE(crc32(datos), 10)
    comun.writeUInt32LE(cuerpo.length, 14)
    comun.writeUInt32LE(datos.length, 18)
    comun.writeUInt16LE(nombre.length, 22)
    const local = Buffer.concat([bytes('PK\x03\x04'), comun, bytes(nombre), cuerpo])
    const cola = Buffer.alloc(14)
    cola.writeUInt32LE(sitio, 10)
    indice.push(Buffer.concat([bytes('PK\x01\x02'), Buffer.from([20, 0]), comun, cola, bytes(nombre)]))
    partes.push(local)
    sitio += local.length
  }
  const fin = Buffer.alloc(18)
  fin.writeUInt16LE(indice.length, 6)
  fin.writeUInt32LE(Buffer.concat(indice).length, 8)
  fin.writeUInt32LE(sitio, 12)
  fin.writeUInt16LE(comentario.length, 16)
  return Buffer.concat([...partes, ...indice, bytes('PK\x05\x06'), fin, bytes(comentario)])
}

describe('leeZip', () => {
  const ficheros = { 'catalogo.json': '{"a":1}', 'lotes/x/img128/x-1_2.webp': 'imagen '.repeat(500), 'vacio.txt': '' }

  it.each([
    ['comprimido', {}],
    ['sin comprimir', { comprime: false }],
    ['con un comentario al final', { comentario: 'hecho en Colab' }],
  ])('lee un zip %s', (_, opciones) => {
    expect(textos(leeZip(haceZip(ficheros, opciones)))).toEqual(ficheros)
  })

  it('se salta las carpetas', () => {
    expect([...leeZip(haceZip({ 'lotes/': '', 'lotes/a.json': '{}' })).keys()]).toEqual(['lotes/a.json'])
  })

  it.each(['../fuera.txt', 'lotes/../../fuera.txt', '/etc/passwd', 'C:/fuera.txt', 'lotes\\fuera.txt', '.git/config', 'a//b'])(
    'no descomprime «%s»',
    (ruta) => {
      expect(() => leeZip(haceZip({ [ruta]: 'x' }))).toThrow(/no es una ruta normal/)
    },
  )

  it('no se cree un fichero dañado ni un zip a medias', () => {
    const zip = haceZip(ficheros)
    const roto = Buffer.from(zip)
    roto[30 + 'catalogo.json'.length + 2]! ^= 0xff // dentro de los datos del primer fichero
    expect(() => leeZip(roto)).toThrow(/dañado/)
    expect(() => leeZip(zip.subarray(0, zip.length - 40))).toThrow(/a medio descargar/)
    expect(() => leeZip(bytes('esto no es un zip'))).toThrow(/no es un zip/)
  })
})

describe('conNombresDeLaWeb', () => {
  const catalogo = (tfg: unknown) => bytes(JSON.stringify({ formato: 'x', tfg, licencias: 'l.json' }))
  const lee = (m: ReadonlyMap<string, Uint8Array>) => JSON.parse(Buffer.from(m.get('catalogo.json')!).toString())

  it('cambia el nombre antiguo de la tabla, en el fichero y en el catálogo', () => {
    const { ficheros, renombrada } = conNombresDeLaWeb(
      new Map([['catalogo.json', catalogo({ silueta: 's.json', tabla_antigua: 'tfg/tabla_antigua.json' })], ['tfg/tabla_antigua.json', bytes('T')]]),
    )
    expect(renombrada).toBe(true)
    expect([...ficheros.keys()].toSorted()).toEqual(['catalogo.json', 'tfg/tabla_niveles.json'])
    expect(Buffer.from(ficheros.get('tfg/tabla_niveles.json')!).toString()).toBe('T')
    expect(lee(ficheros)).toEqual({ formato: 'x', tfg: { silueta: 's.json', tabla_niveles: 'tfg/tabla_niveles.json' }, licencias: 'l.json' })
  })

  it('deja en paz un paquete que ya trae el nombre nuevo, o que no trae tablas', () => {
    for (const tfg of [{ tabla_niveles: 'tfg/tabla_niveles.json' }, null, undefined]) {
      const entrada = new Map([['catalogo.json', catalogo(tfg)]])
      const r = conNombresDeLaWeb(entrada)
      expect(r.renombrada).toBe(false)
      expect(r.ficheros).toBe(entrada)
    }
  })

  it('si el fichero de la tabla no está, lo dirá el validador', () => {
    const { ficheros } = conNombresDeLaWeb(new Map([['catalogo.json', catalogo({ tabla_antigua: 'tfg/no-esta.json' })]]))
    expect(lee(ficheros).tfg).toEqual({ tabla_niveles: 'tfg/no-esta.json' })
  })

  it('un zip sin catálogo no es un paquete', () => {
    expect(() => conNombresDeLaWeb(new Map())).toThrow(/catalogo\.json/)
  })
})

describe('sustituye', () => {
  let carpeta: string
  beforeEach(() => void (carpeta = join(mkdtempSync(join(tmpdir(), 'paquete-')), 'data')))
  afterEach(() => rmSync(join(carpeta, '..'), { recursive: true, force: true }))

  it('deja solo el paquete nuevo, sin restos del anterior', async () => {
    await sustituye(carpeta, new Map([['catalogo.json', bytes('1')], ['lotes/viejo/lote.json', bytes('v')], ['lotes/igual/lote.json', bytes('1')]]))
    await sustituye(carpeta, new Map([['catalogo.json', bytes('2')], ['lotes/nuevo/lote.json', bytes('n')], ['lotes/igual/lote.json', bytes('2')]]))
    expect([...deCarpeta(carpeta).ficheros.keys()].toSorted()).toEqual(['catalogo.json', 'lotes/igual/lote.json', 'lotes/nuevo/lote.json'])
    expect(readFileSync(join(carpeta, 'lotes/igual/lote.json'), 'utf8')).toBe('2')
    expect(existsSync(join(carpeta, 'lotes/viejo'))).toBe(false)
  })
})
