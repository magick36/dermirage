/**
 * Comprueba que un paquete de datos cumple el formato `tfg-web-datos/1`.
 *
 *   npm run datos:validar                           el paquete real (public/data)
 *   npm run datos:validar -- public/data-ejemplo    el de ejemplo
 */
import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { valida } from './lib/validar.ts'

const carpeta = resolve(process.argv[2] ?? 'public/data')
if (!existsSync(join(carpeta, 'catalogo.json'))) {
  console.error(`No hay ningún paquete en ${relative('.', carpeta) || carpeta} (falta catalogo.json).`)
  process.exit(1)
}

const ficheros = new Map<string, number>()
for (const f of readdirSync(carpeta, { recursive: true, withFileTypes: true })) {
  if (!f.isFile()) continue
  const completo = join(f.parentPath, f.name)
  ficheros.set(relative(carpeta, completo).replaceAll('\\', '/'), statSync(completo).size)
}

const { errores, avisos, lotes, imagenes } = valida({
  ficheros: new Set(ficheros.keys()),
  texto: (r) => readFileSync(join(carpeta, r), 'utf8'),
  cabecera: (r) => {
    const f = openSync(join(carpeta, r), 'r')
    const b = Buffer.alloc(30)
    const n = readSync(f, b, 0, 30, 0)
    closeSync(f)
    return b.subarray(0, n)
  },
})

const megas = [...ficheros.values()].reduce((s, v) => s + v, 0) / 1e6
if (megas > 900) avisos.push(`el paquete pesa ${Math.round(megas)} MB, y GitHub Pages admite 1 GB en total`)
for (const [f, v] of ficheros) if (v > 95e6) errores.push(`${f} pesa ${Math.round(v / 1e6)} MB, y GitHub no admite ficheros de más de 100`)

console.log(`${imagenes} imágenes en ${lotes.length} lotes, ${ficheros.size} ficheros, ${megas.toFixed(1)} MB`)
for (const l of lotes) console.log(`  ${l.tipo === 'real' ? 'real     ' : 'sintética'}  ${String(l.n).padStart(5)}  ${l.id}`)
for (const a of avisos) console.log(`AVISO  ${a}`)
for (const e of errores) console.log(`ERROR  ${e}`)
console.log(errores.length ? `\nEl paquete NO se puede publicar así: ${errores.length} errores.` : `\nEl paquete cumple el formato${avisos.length ? `, con ${avisos.length} avisos` : ''}.`)
process.exitCode = errores.length ? 1 : 0
