/**
 * El intérprete del buscador: de una frase libre a lesión, zona, sexo y edad. Sin ninguna IA:
 * palabras conocidas (sinonimos.ts), plurales y erratas de una letra. Lo que no entiende, lo dice.
 */
import { esRegion, type Lesion, regionDe, type Sexo, type TipoLote, type Zona } from '../datos/vocabulario.ts'
import { EDAD, LESION, NO_ES_ERRATA, NUMEROS, RELLENO, SEXO, TIPO, UNIDADES, VARIAS, ZONA } from './sinonimos.ts'

export interface Filtro {
  dx?: Lesion
  zona?: Zona
  sexo?: Sexo
  edad?: number
}

export interface Interpretacion {
  filtro: Filtro
  /** La frase pide solo reales o solo sintéticas. */
  tipo?: TipoLote
  /** Una palabra que puede ser varias lesiones, si no hay otra más clara. */
  duda?: { texto: string; lesiones: readonly Lesion[] }
  /** Se entiende, pero no cabe: solo se busca una lesión, una zona y un sexo a la vez. */
  sobra: string[]
  /** No está en el vocabulario. */
  desconocido: string[]
}

type Significado =
  | { que: 'dx'; dx: Lesion }
  | { que: 'varias'; lesiones: readonly Lesion[] }
  | { que: 'zona'; zona: Zona }
  | { que: 'persona'; sexo?: Sexo; edad?: number }
  | { que: 'tipo'; tipo: TipoLote }

/** Sin tildes, mayúsculas ni apóstrofos. */
const llana = (palabra: string) =>
  palabra
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
const palabrasDe = (texto: string) => texto.split(/\s+/).filter(Boolean)

const DICCIONARIO = new Map<string, Significado>()
/** Todas las palabras sueltas que existen, para saber cuál es la forma conocida de un plural. */
const CONOCIDAS = new Set<string>()
/** Las que pueden estar mal escritas: las que significan algo y tienen al menos 5 letras. */
const CORREGIBLES = new Set<string>()
let MAS_LARGA = 1

function aprende(frases: readonly string[], s: Significado) {
  for (const f of frases) {
    const antes = DICCIONARIO.get(f)
    // «Niño» es a la vez sexo y edad.
    DICCIONARIO.set(f, antes?.que === 'persona' && s.que === 'persona' ? { ...antes, ...s } : s)
    const palabras = palabrasDe(f)
    MAS_LARGA = Math.max(MAS_LARGA, palabras.length)
    for (const p of palabras) {
      CONOCIDAS.add(p)
      if (p.length >= 5) CORREGIBLES.add(p)
    }
  }
}
for (const [dx, f] of Object.entries(LESION)) aprende(f, { que: 'dx', dx: dx as Lesion })
for (const [f, lesiones] of VARIAS) aprende(f, { que: 'varias', lesiones })
for (const [zona, f] of Object.entries(ZONA)) aprende(f, { que: 'zona', zona: zona as Zona })
for (const [edad, f] of EDAD) aprende(f, { que: 'persona', edad })
for (const [sexo, f] of Object.entries(SEXO)) aprende(f, { que: 'persona', sexo: sexo as Sexo })
for (const [tipo, f] of Object.entries(TIPO)) aprende(f, { que: 'tipo', tipo: tipo as TipoLote })
const DE_RELLENO = new Set(palabrasDe(RELLENO))
for (const p of [...DE_RELLENO, ...palabrasDe(NO_ES_ERRATA), ...Object.keys(NUMEROS), ...Object.keys(UNIDADES)]) CONOCIDAS.add(p)

/** Letras que hay que cambiar, poner, quitar o intercambiar para ir de una palabra a otra. */
function distancia(a: string, b: string): number {
  let previa: number[] = []
  let fila = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i]
    for (let j = 1; j <= b.length; j++) {
      const cambio = a[i - 1] === b[j - 1] ? 0 : 1
      let d = Math.min(fila[j]! + 1, nueva[j - 1]! + 1, fila[j - 1]! + cambio)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, previa[j - 2]! + 1)
      nueva.push(d)
    }
    previa = fila
    fila = nueva
  }
  return fila[b.length]!
}

/** La forma conocida de una palabra: tal cual, en singular o sin su errata. */
function conocida(p: string): string {
  for (const forma of [p, p.replace(/s$/, ''), p.replace(/es$/, '')]) if (CONOCIDAS.has(forma)) return forma
  if (p.length < 5) return p
  let mejores: string[] = []
  let menor = p.length >= 9 ? 2 : 1
  for (const c of CORREGIBLES) {
    if (Math.abs(c.length - p.length) > menor) continue
    const d = distancia(p, c)
    if (d < menor) mejores = []
    if (d <= menor) {
      menor = d
      mejores.push(c)
    }
  }
  // Si dos palabras se parecen igual («hombrr»), no se adivina.
  return mejores.length === 1 ? mejores[0]! : p
}

export function interpreta(frase: string): Interpretacion {
  const trozos = [...frase.matchAll(/\d+|\p{L}[\p{L}\p{M}'’]*/gu)].map(([texto]) => ({ texto, p: conocida(llana(texto)) }))
  const r: Interpretacion = { filtro: {}, sobra: [], desconocido: [] }
  let edadDicha: number | undefined
  let zonas: { zona: Zona; texto: string }[] = []

  for (let i = 0; i < trozos.length; ) {
    let n = Math.min(MAS_LARGA, trozos.length - i)
    let s: Significado | undefined
    for (; n > 0; n--) {
      s = DICCIONARIO.get(trozos.slice(i, i + n).map((t) => t.p).join(' '))
      if (s) break
    }
    const texto = trozos.slice(i, i + Math.max(n, 1)).map((t) => t.texto).join(' ')
    if (!s) {
      i += edad(i) || (anota(trozos[i]!), 1)
      continue
    }
    i += n
    if (s.que === 'dx') pon('dx', s.dx, texto)
    else if (s.que === 'varias') r.duda ??= { texto, lesiones: s.lesiones }
    else if (s.que === 'zona') zonas.push({ zona: s.zona, texto })
    else if (s.que === 'tipo') r.tipo ??= s.tipo
    else {
      if (s.sexo) pon('sexo', s.sexo, texto)
      edadDicha ??= s.edad
    }
  }
  r.filtro.edad ??= edadDicha
  if (r.filtro.edad === undefined) delete r.filtro.edad
  if (r.filtro.dx) delete r.duda
  resuelveZonas()
  return r

  function pon<K extends 'dx' | 'sexo'>(que: K, valor: NonNullable<Filtro[K]>, texto: string) {
    if (r.filtro[que] === undefined) r.filtro[que] = valor
    else if (r.filtro[que] !== valor) r.sobra.push(texto)
  }

  function anota({ texto, p }: { texto: string; p: string }) {
    if (!DE_RELLENO.has(p) && !r.desconocido.includes(texto)) r.desconocido.push(texto)
  }

  /** «60», «60s», «sesenta y dos», «sixty-two». Devuelve cuántas palabras ha usado. */
  function edad(i: number): number {
    const { texto, p } = trozos[i]!
    const sig = trozos[i + 1]?.p
    let valor: number
    let usadas = 1
    if (/^\d+$/.test(texto)) {
      valor = Number(texto)
      if (sig === 's' && valor % 10 === 0) {
        valor += 5
        usadas = 2
      }
    } else if (p in NUMEROS) {
      valor = NUMEROS[p]!
      const k = sig === 'y' ? 2 : 1
      const unidad = UNIDADES[trozos[i + k]?.p ?? '']
      if (valor >= 20 && valor % 10 === 0 && unidad) {
        valor += unidad
        usadas = k + 1
      }
    } else return 0
    if (valor > 120) return 0
    if (r.filtro.edad === undefined) r.filtro.edad = valor
    else if (r.filtro.edad !== valor) r.sobra.push(texto)
    return usadas
  }

  /** Varias zonas de la misma región («brazos y piernas») son la región; «cabeza, en la oreja», la oreja. */
  function resuelveZonas() {
    const concretas = zonas.filter((z) => !zonas.some((o) => o !== z && o.zona !== z.zona && esRegion(z.zona) && regionDe(o.zona) === z.zona))
    if (concretas.length) zonas = concretas
    const primera = zonas[0]
    if (!primera) return
    const region = regionDe(primera.zona)
    const juntas = zonas.filter((z) => z.zona === primera.zona || (region && regionDe(z.zona) === region))
    r.filtro.zona = juntas.every((z) => z.zona === primera.zona) ? primera.zona : region!
    r.sobra.push(...zonas.filter((z) => !juntas.includes(z)).map((z) => z.texto))
  }
}

export const estaVacio = (f: Filtro) => !f.dx && !f.zona && !f.sexo && f.edad === undefined
