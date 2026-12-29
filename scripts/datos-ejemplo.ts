/**
 * Crea un paquete FALSO en public/data-ejemplo/ que cumple el formato `tfg-web-datos/1`, para
 * trabajar mientras no hay datos reales. Imágenes de color liso con el rótulo «EJEMPLO» y
 * números imposibles de confundir con los del TFG (44,4; 88,8; 22,2…).
 *
 *   npm run datos:ejemplo              unas 200 imágenes
 *   npm run datos:ejemplo -- --n 5000  para probar con muchas
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import sharp from 'sharp'
import type { Bilingue, Catalogo, FilaTabla, FondoNube, ImagenLote, Licencias, Lote, Nube, Resultados, SerieCfg, SeriePasos, TablaSilueta } from '../src/datos/tipos.ts'
import { FORMATO, type Lesion, LESIONES, type Localizacion, LOCALIZACIONES, type Nivel, REGION_DE, REGIONES, type Region, SEXOS, type Sexo, type TipoLote } from '../src/datos/vocabulario.ts'

const { values } = parseArgs({ options: { n: { type: 'string', default: '200' } } })
const N = Number(values.n)
if (!Number.isInteger(N) || N < 20 || N > 20_000) throw new Error('--n tiene que ser un número entre 20 y 20000')

const CARPETA = resolve('public/data-ejemplo')
const MARCA = 'EJEMPLO.txt'
if (existsSync(CARPETA)) {
  // Solo se borra lo que creó este mismo programa.
  if (!existsSync(resolve(CARPETA, MARCA))) throw new Error(`${CARPETA} existe y no lo ha creado este programa: míralo antes de seguir`)
  rmSync(CARPETA, { recursive: true })
}

let semilla = 1
const azar = () => {
  semilla = (Math.imul(semilla, 1103515245) + 12345) >>> 0
  return ((semilla >>> 8) & 0xffffff) / 0x1000000
}
const elige = <T>(l: readonly T[]) => l[Math.floor(azar() * l.length)]!
const r3 = (v: number) => Math.round(v * 1000) / 1000
const ambos = (es: string, en: string): Bilingue => ({ es: `EJEMPLO: ${es}`, en: `SAMPLE: ${en}` })
const escribe = (ruta: string, texto: string) => {
  const f = resolve(CARPETA, ruta)
  mkdirSync(dirname(f), { recursive: true })
  writeFileSync(f, texto)
}
const json = (ruta: string, datos: unknown) => escribe(ruta, JSON.stringify(datos))

/* Un tono liso por lesión; las reales, más claras. Nada que parezca piel. */
const TONO: Record<Lesion, number> = { akiec: 20, bcc: 60, bkl: 110, df: 165, mel: 215, nv: 265, vasc: 320 }
const pendientes: { ruta: string; fondo: string; linea: string }[] = []
function imagen(ruta: string, dx: Lesion, tipo: TipoLote, linea: string, luz = tipo === 'real' ? 72 : 48) {
  pendientes.push({ ruta, fondo: `hsl(${TONO[dx]} 38% ${luz}%)`, linea })
}
async function pintaImagenes() {
  const carpetas = new Set(pendientes.map((p) => dirname(resolve(CARPETA, p.ruta))))
  for (const c of carpetas) mkdirSync(c, { recursive: true })
  const cola = [...pendientes]
  const trabaja = async () => {
    for (let p = cola.pop(); p; p = cola.pop()) {
      const lado = p.ruta.includes('img128') ? 128 : 256
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" fill="${p.fondo}"/><text x="128" y="142" font-family="Arial, sans-serif" font-size="48" font-weight="700" fill="#fff" text-anchor="middle" textLength="224" lengthAdjust="spacingAndGlyphs">EJEMPLO</text><text x="128" y="180" font-family="Arial, sans-serif" font-size="20" fill="#fff" text-anchor="middle">${p.linea}</text></svg>`
      await writeFile(resolve(CARPETA, p.ruta), await sharp(Buffer.from(svg)).resize(lado).webp({ quality: 70, effort: 1 }).toBuffer())
    }
  }
  await Promise.all(Array.from({ length: 8 }, trabaja))
}

/* Lotes: dos reales y tres sintéticos, y uno que «aún no existe» para probar nombres nuevos. */
const LOTES: { id: string; tipo: TipoLote; parte: number; titulo: Bilingue }[] = [
  { id: 'ejemplo_reales', tipo: 'real', parte: 0.4, titulo: ambos('reales de train', 'real training images') },
  { id: 'ejemplo_sint_a', tipo: 'sintetica', parte: 0.3, titulo: ambos('sintéticas, tanda A', 'synthetic images, batch A') },
  { id: 'ejemplo_sint_b', tipo: 'sintetica', parte: 0.2, titulo: ambos('sintéticas, tanda B', 'synthetic images, batch B') },
  { id: 'ejemplo_tanda_nueva', tipo: 'sintetica', parte: 0.1, titulo: ambos('una tanda que aún no existe', 'a batch that does not exist yet') },
]
/** Combinaciones que faltan a propósito: el buscador tendrá que ofrecer las más cercanas. */
const falta = (dx: Lesion, l: Localizacion) =>
  (dx === 'df' && REGION_DE[l] === 'head') || (dx === 'vasc' && l === 'scalp') || (dx === 'mel' && l === 'genital')

const centro = (dx: Lesion, tipo: TipoLote): [number, number, number] => {
  const a = (LESIONES.indexOf(dx) / LESIONES.length) * Math.PI * 2
  const k = tipo === 'real' ? 0.62 : 0.5
  return [Math.cos(a) * k, Math.sin(a) * k, Math.sin(a * 2) * 0.35]
}
const punto = (dx: Lesion, tipo: TipoLote): [number, number, number] => {
  const c = centro(dx, tipo)
  return c.map((v) => r3(Math.max(-1, Math.min(1, v + (azar() + azar() - 1) * 0.3)))) as [number, number, number]
}

const catalogo: Catalogo = {
  formato: FORMATO,
  generado: new Date().toISOString(),
  notebook: { modulo: 'datos-ejemplo.ts', huella: '000000000000' },
  lotes: [],
}
for (const { id, tipo, parte, titulo } of LOTES) {
  const n = Math.round(N * parte)
  const imagenes: ImagenLote[] = []
  for (let i = 0; imagenes.length < n; i++) {
    const dx = LESIONES[i % LESIONES.length]!
    const localization = elige(LOCALIZACIONES)
    if (falta(dx, localization)) continue
    const numero = 9_000_000 + i
    const clave = `${id}-${dx}-${numero}`
    const edad = azar() < 0.05 ? null : 5 * (4 + Math.floor(azar() * 14))
    const sexo = azar() < 0.05 ? null : elige(SEXOS)
    imagenes.push({
      id: clave, dx, localization, region: REGION_DE[localization], age: edad, sex: sexo,
      ...(tipo === 'real'
        ? { prompt: null, seed: null, lesion_id: `EJEMPLO_${String(i).padStart(7, '0')}`, dx_type: elige(['histo', 'follow_up', 'consensus', 'confocal']) }
        : { prompt: `EJEMPLO, no es un prompt real: ${dx}, ${localization}, ${edad ?? '?'}, ${sexo ?? '?'}`, seed: numero, sim_train: r3(0.7 + azar() * 0.25) }),
      nube: punto(dx, tipo),
      img128: `img128/${clave}.webp`, img256: `img256/${clave}.webp`,
    })
    for (const t of ['img128', 'img256']) imagen(`lotes/${id}/${t}/${clave}.webp`, dx, tipo, `${dx} · ${numero}`)
  }
  const lote: Lote = {
    id, tipo, titulo,
    descripcion: ambos('lote de prueba, sin ninguna imagen de verdad', 'test batch, with no actual images'),
    fuente: 'scripts/datos-ejemplo.ts',
    ...(tipo === 'sintetica' && {
      generador: { base: 'EJEMPLO', lora: 'EJEMPLO', muestreador: 'EJEMPLO', pasos: 11, cfg: 1.1, resolucion: 256 },
      puertas: ['negra', 'memorizada_8_orientaciones'],
      seleccion: ambos('hechas al azar por un programa', 'made at random by a script'),
      meta_pedida: true,
    }),
    imagenes,
  }
  json(`lotes/${id}/lote.json`, lote)
  catalogo.lotes.push({ id, tipo, n, ruta: `lotes/${id}/lote.json`, huella: `ejemplo${n}`, titulo })
}

/* Series de los deslizadores */
const caso = (dx: Lesion, localization: Localizacion, seed: number) => ({
  dx, localization, region: REGION_DE[localization], age: 55, sex: 'female' as Sexo, prompt: `EJEMPLO, no es un prompt real: ${dx}, ${localization}`, seed,
})
const valores = [1, 1.5, 2.5, 4, 7.5, 12]
const cfg: SerieCfg = {
  id: 'cfg', valores, elegido: 2.5,
  grupos: ([['mel', 'back'], ['nv', 'face'], ['bcc', 'chest']] as const).map(([dx, l], g) => ({
    ...caso(dx, l, 9_100_000 + g),
    frames: valores.map((v, i) => {
      const img256 = `img256/cfg-${dx}-${9_100_000 + g}-cfg${String(v).replace('.', '_')}.webp`
      imagen(`series/cfg/${img256}`, dx, 'sintetica', `CFG ${v}`, 70 - i * 7)
      return { cfg: v, img256, negra: false, sim_train: r3(0.7 + azar() * 0.2) }
    }),
  })),
}
json('series/cfg/serie.json', cfg)
const PASOS = [1, 2, 3, 5, 7, 10, 13, 16, 20, 24, 27, 30]
const pasos: SeriePasos = {
  id: 'pasos', pasos_totales: 31, muestreador: 'EJEMPLO', cfg: 1.1,
  grupos: ([['nv', 'back'], ['mel', 'lower extremity']] as const).map(([dx, l], g) => ({
    ...caso(dx, l, 9_200_000 + g), sim_train: 0.777,
    frames: [...PASOS, 31].map((paso) => {
      const final = paso === 31
      const img256 = `img256/pasos-${dx}-${9_200_000 + g}-${final ? 'final' : `p${String(paso).padStart(2, '0')}`}.webp`
      imagen(`series/pasos/${img256}`, dx, 'sintetica', final ? 'final' : `paso ${paso}`, 25 + paso)
      return { paso, img256, ...(final && { final: true }) }
    }),
  })),
}
json('series/pasos/serie.json', pasos)
catalogo.series = [{ id: 'cfg', ruta: 'series/cfg/serie.json' }, { id: 'pasos', ruta: 'series/pasos/serie.json' }]

/* Nube */
const nube: Nube = {
  metodo: 'EJEMPLO: puntos al azar, no es un UMAP',
  ajuste: ambos('puntos inventados por un programa', 'points made up by a script'),
  parametros: { n_components: 3 }, escala: 'EJEMPLO',
  que_es: ambos('en el paquete real, un mapa en el que las imágenes parecidas quedan cerca', 'in the real package, a map where similar images sit close together'),
}
json('nube/nube.json', nube)
const fondo: FondoNube = { puntos: Array.from({ length: 3000 }, () => { const dx = elige(LESIONES); return [...punto(dx, 'real'), dx] }) }
json('nube/fondo_train.json', fondo)
catalogo.nube = 'nube/nube.json'
catalogo.fondo_nube = 'nube/fondo_train.json'

/* Tablas del TFG: cifras repetidas, para que nadie las tome por resultados. */
const GRUPO: Record<Region, string> = { head: 'cabeza', trunk: 'tronco', extremities: 'extremidades', acral: 'acral' }
function fila(split: 'test' | 'val', modelo: string, dx: Lesion, nivel: Nivel, region: Region | null, sexo: Sexo | null): FilaTabla {
  const flojo = region === 'head' && dx === 'nv'
  const pocos = (dx === 'df' && region === 'head') || (dx === 'vasc' && region === 'acral')
  const n = pocos ? 2 : 44
  const recall = flojo ? 44.4 : 88.8
  return {
    split, modelo, brazo: 'A', dx, region, nivel, sexo,
    grupo: ['EJEMPLO', region && GRUPO[region], sexo === 'male' ? 'hombre' : sexo === 'female' ? 'mujer' : null].filter(Boolean).join(' '),
    n, n_train: 111,
    recall, recall_ic95: [recall - 11.1, recall + 11.1], precision: 77.7, precision_ic95: [66.6, 88.8], f1: 55.5, f1_ic95: [44.4, 66.6],
    recall_resto: 88.8, brecha: flojo ? 44.4 : 0, brecha_ic95: flojo ? [33.3, 55.5] : [-11.1, 11.1],
    mostrable: !pocos, fiable: !pocos,
  }
}
const casillas = (niveles: readonly Nivel[]) =>
  (['test', 'val'] as const).flatMap((split) => ['ViT-B/16', 'ResNet-50'].flatMap((m) => LESIONES.flatMap((dx) => niveles.flatMap((nivel) => {
    if (nivel === '1') return [fila(split, m, dx, nivel, null, null)]
    if (nivel === '2A') return SEXOS.map((s) => fila(split, m, dx, nivel, null, s))
    if (nivel === '2B') return REGIONES.map((r) => fila(split, m, dx, nivel, r, null))
    return SEXOS.flatMap((s) => REGIONES.map((r) => fila(split, m, dx, nivel, r, s)))
  }))))
const nota = ambos('números inventados por un programa', 'numbers made up by a script')
const fuente = { test: 'scripts/datos-ejemplo.ts', val: 'scripts/datos-ejemplo.ts' }
const silueta: TablaSilueta = { fuente, nota, filas: casillas(['2B']) }
json('tfg/silueta.json', silueta)
json('tfg/tabla_niveles.json', { fuente, nota, filas: casillas(['1', '2A', '2B', '3']) } satisfies TablaSilueta)
const resultados: Resultados = {
  global: ['ResNet-50', 'ViT-B/16'].flatMap((modelo) => ['A', 'B', 'C1'].map((brazo) => ({ modelo, brazo, f1_macro: 55.5, ic95: '[44.4, 66.6]' }))),
  hipotesis: ['H1', 'H2', 'H3', 'H4'].map((h) => ({ hipotesis: h, estimacion: 0, ic95: '[-11.1, 11.1]', veredicto: 'EJEMPLO' })),
}
json('tfg/resultados.json', resultados)
catalogo.tfg = { silueta: 'tfg/silueta.json', tabla_niveles: 'tfg/tabla_niveles.json', resultados: 'tfg/resultados.json' }

const licencias: Licencias = {
  items: [
    { que: 'HAM10000', licencia: 'CC BY-NC 4.0', cita: 'EJEMPLO: la cita completa llega con el paquete real', url: 'https://doi.org/10.7910/DVN/DBW86T' },
    { que: 'Stable Diffusion v1-4', licencia: 'CreativeML OpenRAIL-M' },
    { que: 'LoRA del TFG', licencia: 'solo uso no comercial (entrenada con HAM10000)' },
  ],
}
json('licencias.json', licencias)
catalogo.licencias = 'licencias.json'

escribe(MARCA, 'Paquete FALSO creado por scripts/datos-ejemplo.ts. Se puede borrar entero. Nunca se publica.\n')
await pintaImagenes()
json('catalogo.json', catalogo)
const leido = JSON.parse(readFileSync(resolve(CARPETA, 'catalogo.json'), 'utf8')) as Catalogo
console.log(`Paquete de ejemplo en public/data-ejemplo/: ${leido.lotes.length} lotes, ${leido.lotes.reduce((s, l) => s + l.n, 0)} imágenes (${pendientes.length} ficheros).`)
