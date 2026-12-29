/** Lo que la web cuenta como un hecho, comprobado con el paquete que se publica (si está). */
import { existsSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { Paquete } from '../src/datos/carga.ts'
import { LESIONES } from '../src/datos/vocabulario.ts'
import { casillas, peorRegion } from '../src/explorador/acierto.ts'
import { agrupa, aLaVista, ordena } from '../src/explorador/grupos.ts'
import { pasosDe, tandas } from '../src/generacion/serie.ts'
import es from '../src/i18n/es.json' with { type: 'json' }
import { traducePaquete } from '../src/i18n/textos.ts'

const RAIZ = 'public/data/'
/** El mismo código que usa la web, pero leyendo del disco. */
const paquete = new Paquete(RAIZ, async (url) => new Response(await readFile(url.replace(/\?.*/, ''))))

describe.runIf(existsSync(`${RAIZ}catalogo.json`))('el paquete que se publica', () => {
  it('los lunares fallan en la cabeza: es lo que enseña el botón de la portada', async () => {
    const silueta = await paquete.opcional('silueta')
    if (silueta) expect(peorRegion(casillas(silueta), 'nv')).toBe('head')
  })

  it('no se esconde ninguna sintética rara: todas llegan a la galería', async () => {
    const { lotes } = await paquete.catalogo()
    const cargados = await Promise.all(lotes.map(async (l) => ({ ...l, ...(await paquete.lote(l)) })))
    expect(cargados.map((l) => [l.id, l.imagenes.length])).toEqual(lotes.map((l) => [l.id, l.n]))
    const todas = ordena(cargados.flatMap((l) => l.imagenes))
    for (const dx of LESIONES) {
      const enLaGaleria = aLaVista(agrupa(todas, { dx }), 'sintetica').flatMap((g) => g.imagenes)
      expect(enLaGaleria).toHaveLength(todas.filter((i) => i.dx === dx && i.tipo === 'sintetica').length)
    }
  })

  it('la web sabe explicar todos los filtros que pasaron las sintéticas', async () => {
    const { lotes } = await paquete.catalogo()
    for (const l of lotes) for (const p of (await paquete.lote(l)).lote.puertas ?? []) expect(Object.keys(es.puertas)).toContain(p)
  })

  it('la serie de pasos termina en la imagen acabada, y hay un ejemplo de cada lesión', async () => {
    const serie = await paquete.opcional('pasos')
    if (!serie) return
    expect(pasosDe(serie).at(-1)).toBe(serie.pasos_totales)
    expect(tandas(serie)[0]!.map((g) => g.dx).toSorted()).toEqual([...LESIONES].toSorted())
    expect(serie.grupos.every((g) => existsSync(g.frames[0]!.img256))).toBe(true)
  })

  it('las licencias se leen también en inglés', () => {
    const { items } = JSON.parse(readFileSync(`${RAIZ}licencias.json`, 'utf8')) as { items: { que: string; licencia: string }[] }
    const sinTraducir = items.flatMap((l) => [l.que, l.licencia]).filter((x) => /\b(de|del|con|solo|uso|paso)\b/i.test(traducePaquete('en', x)))
    expect(sinTraducir).toEqual([])
  })
})
