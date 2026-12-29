/**
 * Cambia los datos de la web (public/data) por los de un paquete del notebook.
 *
 *   npm run datos:importar -- "paquetes/web_data_20261229_0827.zip"
 *
 * Primero lo comprueba todo sin tocar el disco: si el zip está dañado o no cumple el formato,
 * public/data se queda como estaba. Solo entonces la vacía y pone los ficheros nuevos.
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { conNombresDeLaWeb, cuenta, deCarpeta, deMemoria, sustituye } from './lib/paquete.ts'
import { valida } from './lib/validar.ts'
import { leeZip } from './lib/zip.ts'

const DESTINO = resolve('public/data')

function para(motivo: string): never {
  console.error(`\n${motivo}\nNo he cambiado nada: public/data sigue como estaba.`)
  process.exit(1)
}

const zip = process.argv[2]
if (!zip) para('Falta la ruta del zip. Por ejemplo:\n  npm run datos:importar -- "paquetes/web_data_20261229_0827.zip"')
if (!existsSync(zip)) para(`No encuentro ${resolve(zip)}`)

const leido = (() => {
  try {
    return conNombresDeLaWeb(leeZip(readFileSync(zip)))
  } catch (e) {
    return para(`No puedo leer ${zip}: ${(e as Error).message}`)
  }
})()

const enMemoria = deMemoria(leido.ficheros)
const informe = valida(enMemoria)
cuenta(informe, enMemoria)
if (informe.errores.length) para('El paquete tiene errores.')
if (leido.renombrada) console.log('La tabla por niveles venía con su nombre antiguo; en la web se llama tabla_niveles.')

await sustituye(DESTINO, leido.ficheros)
const { errores } = valida(deCarpeta(DESTINO))
if (errores.length) {
  console.error(`\nLo escrito en public/data no coincide con el paquete:\n${errores.join('\n')}\nVuelve a ejecutar la misma orden.`)
  process.exit(1)
}
console.log('\nHecho: public/data tiene ahora este paquete, comprobado otra vez en el disco. Prueba la web y haz commit.')
