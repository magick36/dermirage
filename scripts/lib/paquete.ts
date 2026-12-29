/** Un paquete de datos en una carpeta o recién sacado del zip, y lo que se dice de él por pantalla. */
import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync, statSync } from 'node:fs'
import { mkdir, readdir, rm, rmdir, writeFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import type { Informe, Lector } from './validar.ts'

export type Ficheros = ReadonlyMap<string, Uint8Array>

const CABECERA = 30

export function deCarpeta(carpeta: string): Lector {
  const ficheros = new Map<string, number>()
  for (const f of readdirSync(carpeta, { recursive: true, withFileTypes: true })) {
    if (!f.isFile()) continue
    const completo = join(f.parentPath, f.name)
    ficheros.set(relative(carpeta, completo).replaceAll('\\', '/'), statSync(completo).size)
  }
  return {
    ficheros,
    texto: (r) => readFileSync(join(carpeta, r), 'utf8'),
    cabecera: (r) => {
      const f = openSync(join(carpeta, r), 'r')
      const b = Buffer.alloc(CABECERA)
      const n = readSync(f, b, 0, CABECERA, 0)
      closeSync(f)
      return b.subarray(0, n)
    },
  }
}

export const deMemoria = (ficheros: Ficheros): Lector => ({
  ficheros: new Map([...ficheros].map(([ruta, datos]) => [ruta, datos.length])),
  texto: (r) => new TextDecoder().decode(ficheros.get(r)),
  cabecera: (r) => ficheros.get(r)!.subarray(0, CABECERA),
})

const TABLA = 'tabla_niveles'

/**
 * La tabla por niveles se llama «tabla_niveles» en la web, y los primeros paquetes la traen con
 * otro nombre, también «tabla_…» (docs/formato-datos.md). Aquí se le pone el bueno, al fichero y
 * a su clave en el catálogo. Un paquete que ya lo trae se queda igual.
 */
export function conNombresDeLaWeb(ficheros: Ficheros): { ficheros: Ficheros; renombrada: boolean } {
  const catalogo = ficheros.get('catalogo.json')
  if (!catalogo) throw new Error('no trae catalogo.json, así que no es un paquete de datos de la web')
  const c = JSON.parse(new TextDecoder().decode(catalogo)) as { tfg?: Record<string, unknown> | null }
  const tfg = c.tfg ?? {}
  const antigua = Object.keys(tfg).find((k) => k.startsWith('tabla_'))
  if (!antigua || TABLA in tfg) return { ficheros, renombrada: false }

  const salida = new Map(ficheros)
  const ruta = String(tfg[antigua])
  const nueva = `tfg/${TABLA}.json`
  const tabla = salida.get(ruta)
  if (tabla) {
    salida.delete(ruta)
    salida.set(nueva, tabla)
  }
  c.tfg = Object.fromEntries(Object.entries(tfg).map(([k, v]) => (k === antigua ? [TABLA, tabla ? nueva : v] : [k, v])))
  salida.set('catalogo.json', new TextEncoder().encode(`${JSON.stringify(c, null, 1)}\n`))
  return { ficheros: salida, renombrada: true }
}

/** Deja en la carpeta estos ficheros y ninguno más. El catálogo se escribe el último: hasta entonces manda el anterior. */
export async function sustituye(carpeta: string, ficheros: Ficheros): Promise<void> {
  const previos = existsSync(carpeta) ? [...deCarpeta(carpeta).ficheros.keys()] : []
  const rutas = [...ficheros.keys()].filter((r) => r !== 'catalogo.json')
  for (const c of new Set(rutas.map((r) => dirname(join(carpeta, r))))) await mkdir(c, { recursive: true })
  const cola = [...rutas]
  const escribe = async () => {
    for (let r = cola.pop(); r !== undefined; r = cola.pop()) await writeFile(join(carpeta, r), ficheros.get(r)!)
  }
  await Promise.all(Array.from({ length: 16 }, escribe))
  await writeFile(join(carpeta, 'catalogo.json'), ficheros.get('catalogo.json')!)
  for (const r of previos) if (!ficheros.has(r)) await rm(join(carpeta, r))
  await quitaCarpetasVacias(carpeta)
}

async function quitaCarpetasVacias(carpeta: string): Promise<void> {
  for (const d of await readdir(carpeta, { withFileTypes: true })) if (d.isDirectory()) await quitaCarpetasVacias(join(carpeta, d.name))
  if ((await readdir(carpeta)).length === 0) await rmdir(carpeta)
}

/** Lo que ha visto el validador, en la terminal. */
export function cuenta({ errores, avisos, lotes, imagenes }: Informe, { ficheros }: Lector): void {
  const megas = [...ficheros.values()].reduce((s, v) => s + v, 0) / 1e6
  console.log(`${imagenes} imágenes en ${lotes.length} lotes, ${ficheros.size} ficheros, ${megas.toFixed(1)} MB`)
  for (const l of lotes) console.log(`  ${l.tipo === 'real' ? 'real     ' : 'sintética'}  ${String(l.n).padStart(5)}  ${l.id}`)
  for (const a of avisos) console.log(`AVISO  ${a}`)
  for (const e of errores) console.log(`ERROR  ${e}`)
  console.log(
    errores.length
      ? `\nEl paquete NO se puede publicar así: ${errores.length} errores.`
      : `\nEl paquete cumple el formato${avisos.length ? `, con ${avisos.length} avisos` : ''}.`,
  )
}
