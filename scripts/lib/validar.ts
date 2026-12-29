/** Comprueba que un paquete de datos cumple el formato `tfg-web-datos/1`. No toca el disco: lo lee quien lo llama. */
import {
  DIAGNOSTICO_POR, esLesion, esLocalizacion, esRegion, esSexo, esTipoLote, FORMATO, MINIMO_MOSTRABLE, NIVELES, PARTICIONES,
  REGION_DE, UMBRAL_MEMORIZADA,
} from '../../src/datos/vocabulario.ts'
import { medidasWebp } from './webp.ts'

export interface Lector {
  /** Todos los ficheros del paquete, con rutas relativas y «/», y lo que pesa cada uno en bytes. */
  ficheros: ReadonlyMap<string, number>
  texto(ruta: string): string
  /** Los primeros bytes de un fichero. */
  cabecera(ruta: string): Uint8Array
}

export interface Informe {
  /** El paquete no se puede publicar así. */
  errores: string[]
  /** Se puede publicar, pero conviene mirarlo. */
  avisos: string[]
  lotes: { id: string; tipo: string; n: number }[]
  imagenes: number
}

type Objeto = Record<string, unknown>
const esObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v)
const esTexto = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const esNumero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const esEntero = (v: unknown): v is number => Number.isInteger(v)
const esBilingue = (v: unknown) => esObjeto(v) && esTexto(v.es) && esTexto(v.en)
const vacio = (v: unknown) => v === null || v === undefined
const lista = (v: unknown): Objeto[] => (Array.isArray(v) ? v.filter(esObjeto) : [])

export function valida(p: Lector): Informe {
  const errores: string[] = []
  const avisos: string[] = []
  const informe: Informe = { errores, avisos, lotes: [], imagenes: 0 }
  /** Los problemas que se repiten se cuentan juntos: «37 con … (p. ej. …)». */
  const repetidos = new Map<string, { donde: string[]; error: boolean }>()
  const apunta = (que: string, donde: string, error = true) => {
    const r = repetidos.get(que) ?? { donde: [], error }
    r.donde.push(donde)
    repetidos.set(que, r)
  }
  const usados = new Set<string>(['catalogo.json'])

  const lee = (ruta: unknown, para: string): Objeto | null => {
    if (!esTexto(ruta)) {
      errores.push(`${para}: falta la ruta en el catálogo`)
      return null
    }
    usados.add(ruta)
    if (!p.ficheros.has(ruta)) {
      errores.push(`${para}: no existe ${ruta}`)
      return null
    }
    try {
      const v: unknown = JSON.parse(p.texto(ruta))
      if (esObjeto(v)) return v
      errores.push(`${ruta}: no es un objeto JSON`)
    } catch {
      errores.push(`${ruta}: el JSON está mal escrito`)
    }
    return null
  }
  const imagen = (base: string, ruta: unknown, lado: number, que: string, donde: string) => {
    if (!esTexto(ruta)) return apunta(`${que}: imágenes sin ruta de ${lado} px`, donde)
    const f = base + ruta
    if (usados.has(f)) apunta(`${que}: el mismo fichero lo usan dos imágenes`, donde)
    usados.add(f)
    if (!p.ficheros.has(f)) return apunta(`${que}: faltan ficheros de ${lado} px`, f)
    const m = medidasWebp(p.cabecera(f))
    if (!m) apunta(`${que}: ficheros que no son WebP`, f)
    else if (m[0] !== lado || m[1] !== lado) apunta(`${que}: imágenes que no miden ${lado} × ${lado}`, `${f} (${m.join(' × ')})`)
  }
  const parecido = (v: unknown, que: string, donde: string) => {
    if (!esNumero(v) || v < 0 || v > 1) apunta(`${que}: sintéticas sin sim_train (no se sabe si están memorizadas)`, donde)
    else if (v >= UMBRAL_MEMORIZADA) apunta(`${que}: sintéticas MEMORIZADAS (sim_train ≥ ${UMBRAL_MEMORIZADA}); no pueden publicarse`, `${donde} (${v})`)
  }
  const sitio = (i: Objeto, que: string, donde: string) => {
    if (!esLesion(i.dx)) apunta(`${que}: dx no permitido`, `${donde} (${String(i.dx)})`)
    if (!esLocalizacion(i.localization)) apunta(`${que}: localization no permitida`, `${donde} (${String(i.localization)})`)
    else if ((i.region ?? null) !== REGION_DE[i.localization]) apunta(`${que}: region no corresponde a su localization`, `${donde} (${i.localization} → ${String(i.region)})`)
    if (!vacio(i.age) && !(esEntero(i.age) && i.age >= 0 && i.age <= 120)) apunta(`${que}: age no es un entero ni null`, `${donde} (${String(i.age)})`)
    if (!vacio(i.sex) && !esSexo(i.sex)) apunta(`${que}: sex no permitido`, `${donde} (${String(i.sex)})`)
  }

  const c = lee('catalogo.json', 'catalogo.json')
  if (!c) return informe
  if (c.formato !== FORMATO) errores.push(`catalogo.json: formato «${String(c.formato)}», y la web lee «${FORMATO}»`)
  if (!esTexto(c.generado) || Number.isNaN(Date.parse(c.generado))) avisos.push('catalogo.json: «generado» no es una fecha')
  if (!Array.isArray(c.lotes) || c.lotes.length === 0) errores.push('catalogo.json: no hay ningún lote')

  /* Lotes e imágenes */
  const idsLote = new Set<string>()
  const ids = new Set<string>()
  for (const e of lista(c.lotes)) {
    const id = String(e.id)
    const que = `lote ${id}`
    if (idsLote.has(id)) errores.push(`${que}: está dos veces en el catálogo`)
    idsLote.add(id)
    if (!esTipoLote(e.tipo)) errores.push(`${que}: tipo «${String(e.tipo)}» no permitido`)
    if (!esBilingue(e.titulo)) avisos.push(`${que}: sin título en los dos idiomas en el catálogo`)
    if (!esTexto(e.huella)) avisos.push(`${que}: sin huella; si cambia, el navegador puede enseñar el viejo`)
    const l = lee(e.ruta, que)
    if (!l) continue
    const base = String(e.ruta).slice(0, String(e.ruta).lastIndexOf('/') + 1)
    if (l.id !== e.id) errores.push(`${que}: lote.json dice que se llama «${String(l.id)}»`)
    if (l.tipo !== e.tipo) errores.push(`${que}: el catálogo dice «${String(e.tipo)}» y lote.json «${String(l.tipo)}»`)
    if (!esBilingue(l.titulo)) errores.push(`${que}: sin título en los dos idiomas`)
    const sintetico = e.tipo === 'sintetica'
    if (sintetico && l.meta_pedida !== true) errores.push(`${que}: falta meta_pedida: true (la edad y el sexo son los pedidos en el prompt)`)
    if (!Array.isArray(l.imagenes)) {
      errores.push(`${que}: sin lista de imágenes`)
      continue
    }
    const imagenes = lista(l.imagenes)
    if (e.n !== l.imagenes.length) errores.push(`${que}: el catálogo dice ${String(e.n)} imágenes y hay ${l.imagenes.length}`)
    informe.lotes.push({ id, tipo: String(e.tipo), n: imagenes.length })
    informe.imagenes += imagenes.length
    imagenes.forEach((i, k) => {
      const donde = esTexto(i.id) ? i.id : `la número ${k + 1}`
      if (!esTexto(i.id)) apunta(`${que}: imágenes sin id`, donde)
      else if (ids.has(i.id)) apunta('ids repetidos en el catálogo', i.id)
      else ids.add(i.id)
      sitio(i, que, donde)
      if (sintetico) {
        if (!esTexto(i.prompt)) apunta(`${que}: sintéticas sin prompt`, donde)
        if (!esEntero(i.seed)) apunta(`${que}: sintéticas sin semilla`, donde)
        parecido(i.sim_train, que, donde)
      } else {
        if (!vacio(i.prompt) || !vacio(i.seed)) apunta(`${que}: reales con prompt o semilla (¿son sintéticas?)`, donde)
        if (!esTexto(i.lesion_id)) apunta(`${que}: reales sin lesion_id`, donde, false)
        if (!(DIAGNOSTICO_POR as readonly unknown[]).includes(i.dx_type)) apunta(`${que}: dx_type no permitido`, `${donde} (${String(i.dx_type)})`)
      }
      if (!vacio(i.nube)) {
        if (!Array.isArray(i.nube) || i.nube.length !== 3 || !i.nube.every(esNumero)) apunta(`${que}: nube no son 3 números`, donde)
        else if (i.nube.some((v: number) => Math.abs(v) > 1.5)) apunta(`${que}: puntos de la nube muy fuera de [−1, 1]`, donde, false)
      }
      imagen(base, i.img128, 128, que, donde)
      imagen(base, i.img256, 256, que, donde)
      if (esTexto(i.id) && i.img256 !== `img256/${i.id}.webp`) apunta(`${que}: el fichero no se llama como su id`, donde, false)
    })
  }

  /* Series de los deslizadores */
  for (const s of lista(c.series)) {
    const que = `serie ${String(s.id)}`
    const d = lee(s.ruta, que)
    if (!d) continue
    const base = String(s.ruta).slice(0, String(s.ruta).lastIndexOf('/') + 1)
    const grupos = lista(d.grupos)
    if (!grupos.length) errores.push(`${que}: sin grupos`)
    const valores = Array.isArray(d.valores) ? d.valores : []
    if (s.id === 'cfg' && !valores.includes(d.elegido)) errores.push(`${que}: el valor elegido (${String(d.elegido)}) no está en la lista`)
    if (s.id === 'pasos' && !esEntero(d.pasos_totales)) errores.push(`${que}: sin pasos_totales`)
    for (const g of grupos) {
      const donde = `${String(g.dx)} ${String(g.seed)}`
      sitio(g, que, donde)
      const frames = lista(g.frames)
      if (s.id === 'pasos') {
        parecido(g.sim_train, que, donde)
        if (frames.some((f, i) => i > 0 && !(Number(f.paso) > Number(frames[i - 1]!.paso)))) apunta(`${que}: pasos desordenados`, donde)
        if (frames.at(-1)?.final !== true) apunta(`${que}: el último fotograma no está marcado como final`, donde)
      } else if (s.id === 'cfg') {
        if (frames.length !== valores.length || frames.some((f) => !valores.includes(f.cfg))) apunta(`${que}: los fotogramas no coinciden con los valores de CFG`, donde)
        for (const f of frames) parecido(f.sim_train, que, `${donde} CFG ${String(f.cfg)}`)
      }
      for (const f of frames) imagen(base, f.img256, 256, que, donde)
    }
  }

  /* Nube */
  if (!vacio(c.nube)) {
    const n = lee(c.nube, 'nube')
    if (n && !esBilingue(n.que_es)) avisos.push('nube: sin la frase «que_es» en los dos idiomas')
  }
  if (!vacio(c.fondo_nube)) {
    const f = lee(c.fondo_nube, 'fondo de la nube')
    const puntos = Array.isArray(f?.puntos) ? (f.puntos as unknown[]) : []
    if (f && !puntos.length) errores.push('fondo de la nube: sin puntos')
    puntos.forEach((q, i) => {
      if (!Array.isArray(q) || q.length !== 4 || !q.slice(0, 3).every(esNumero) || !esLesion(q[3])) apunta('fondo de la nube: puntos mal escritos', `el ${i + 1}`)
    })
  }

  /* Tablas del TFG */
  const tfg = esObjeto(c.tfg) ? c.tfg : {}
  for (const cual of ['silueta', 'tabla_niveles'] as const) {
    if (vacio(tfg[cual])) continue
    const t = lee(tfg[cual], cual)
    if (!t) continue
    const filas = lista(t.filas)
    // La fuente es una frase o una por partición: { test: …, val: … }.
    const { fuente } = t
    if (!esTexto(fuente) && !(esObjeto(fuente) && filas.every((f) => esTexto(fuente[String(f.split)]))))
      errores.push(`${cual}: sin fuente, y cada cifra tiene que decir de dónde sale`)
    if (!filas.length) errores.push(`${cual}: sin filas`)
    const vistas = new Set<string>()
    for (const f of filas) tabla(f, cual, vistas)
  }
  function tabla(f: Objeto, que: string, vistas: Set<string>) {
    const donde = [f.split, f.modelo, f.brazo, f.dx, f.nivel, f.region, f.sexo].map((v) => String(v ?? '—')).join(' · ')
    if (vistas.has(donde)) apunta(`${que}: filas repetidas`, donde)
    vistas.add(donde)
    if (!(PARTICIONES as readonly unknown[]).includes(f.split)) apunta(`${que}: split no permitido`, donde)
    if (!esTexto(f.modelo) || !esTexto(f.brazo)) apunta(`${que}: filas sin modelo o sin brazo`, donde)
    if (!esLesion(f.dx)) apunta(`${que}: dx no permitido`, donde)
    if (!vacio(f.region) && !esRegion(f.region)) apunta(`${que}: region no permitida`, donde)
    if (que === 'silueta' && !esRegion(f.region)) apunta(`${que}: filas sin región`, donde)
    if (!vacio(f.sexo) && !esSexo(f.sexo)) apunta(`${que}: sexo no permitido`, donde)
    if (!(NIVELES as readonly unknown[]).includes(f.nivel)) apunta(`${que}: nivel no permitido`, donde)
    if (!esEntero(f.n) || f.n < 0) apunta(`${que}: n no es un entero`, donde)
    if (typeof f.mostrable !== 'boolean') apunta(`${que}: mostrable no es true o false`, donde)
    else if (f.mostrable && esNumero(f.n) && f.n < MINIMO_MOSTRABLE) apunta(`${que}: mostrable con menos de ${MINIMO_MOSTRABLE} imágenes`, donde)
    if (!f.mostrable) return
    for (const m of ['recall', 'precision', 'f1'] as const) {
      const v = f[m]
      if (vacio(v)) {
        if (m === 'recall') apunta(`${que}: mostrable y sin recall`, donde)
        continue
      }
      if (!esNumero(v) || v < 0 || v > 100) apunta(`${que}: ${m} fuera de 0-100`, donde)
      intervalo(f[`${m}_ic95`], v, m)
    }
    if (!vacio(f.brecha)) {
      intervalo(f.brecha_ic95, f.brecha, 'brecha')
      if (esNumero(f.recall_resto) && esNumero(f.recall) && esNumero(f.brecha) && Math.abs(f.recall_resto - f.recall - f.brecha) > 0.15)
        apunta(`${que}: la brecha no es recall_resto − recall`, donde, false)
    }
    function intervalo(ic: unknown, v: unknown, m: string) {
      if (!Array.isArray(ic) || ic.length !== 2 || !ic.every(esNumero)) return apunta(`${que}: ${m} sin su IC95`, donde)
      const [a, b] = ic as [number, number]
      if (a > b) apunta(`${que}: IC95 de ${m} al revés`, donde)
      else if (esNumero(v) && (v < a - 0.05 || v > b + 0.05)) apunta(`${que}: ${m} fuera de su IC95`, donde, false)
    }
  }
  for (const k of Object.keys(tfg))
    if (!['silueta', 'tabla_niveles', 'resultados'].includes(k))
      errores.push(`catalogo.json: la web no conoce «tfg.${k}» (si es la tabla por niveles con otro nombre, «npm run datos:importar» se lo cambia)`)
  if (!vacio(tfg.resultados)) {
    const r = lee(tfg.resultados, 'resultados')
    if (r && (!lista(r.global).length || !lista(r.hipotesis).length)) errores.push('resultados: faltan «global» o «hipotesis»')
  }

  /* Licencias: la web las tiene que enseñar siempre. */
  const licencias = lee(c.licencias ?? 'licencias.json', 'licencias')
  if (licencias && (!lista(licencias.items).length || lista(licencias.items).some((i) => !esTexto(i.que) || !esTexto(i.licencia))))
    errores.push('licencias: vacías o incompletas')

  /* Lo que sobra también se publicaría. */
  for (const f of p.ficheros.keys()) {
    if (usados.has(f)) continue
    if (/^(lotes|series)\//.test(f)) apunta('ficheros que no están en el catálogo y se publicarían (¿restos de un paquete anterior? Vacía public/data/ y descomprime otra vez)', f)
    else if (!/^tfg\/tablas\/[^/]+\.csv$/.test(f) && f !== 'EJEMPLO.txt') apunta('ficheros que el formato no menciona', f, false)
  }
  for (const f of p.ficheros.keys())
    if (/\.(json|csv|txt)$/.test(f) && /[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(p.texto(f))) apunta('posibles correos electrónicos dentro de los datos', f, false)

  /* Lo que admite GitHub. */
  for (const [f, bytes] of p.ficheros) if (bytes > 95e6) errores.push(`${f} pesa ${Math.round(bytes / 1e6)} MB, y GitHub no admite ficheros de más de 100`)
  const megas = [...p.ficheros.values()].reduce((s, v) => s + v, 0) / 1e6
  if (megas > 900) avisos.push(`el paquete pesa ${Math.round(megas)} MB, y GitHub Pages admite 1 GB en total`)

  for (const [que, { donde, error }] of repetidos) {
    const ejemplos = donde.slice(0, 3).join('; ') + (donde.length > 3 ? '…' : '')
    ;(error ? errores : avisos).push(`${que}: ${donde.length} (p. ej. ${ejemplos})`)
  }
  return informe
}
