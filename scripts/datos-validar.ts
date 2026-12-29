/**
 * Comprueba que un paquete de datos cumple el formato `tfg-web-datos/1`.
 *
 *   npm run datos:validar                           el paquete real (public/data)
 *   npm run datos:validar -- public/data-ejemplo    el de ejemplo
 */
import { existsSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { cuenta, deCarpeta } from './lib/paquete.ts'
import { valida } from './lib/validar.ts'

const carpeta = resolve(process.argv[2] ?? 'public/data')
if (!existsSync(join(carpeta, 'catalogo.json'))) {
  console.error(`No hay ningún paquete en ${relative('.', carpeta) || carpeta} (falta catalogo.json).`)
  process.exit(1)
}
const lector = deCarpeta(carpeta)
const informe = valida(lector)
cuenta(informe, lector)
process.exitCode = informe.errores.length ? 1 : 0
