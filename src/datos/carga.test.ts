import { describe, expect, it, vi } from 'vitest'
import { creaAlmacen } from './almacen.ts'
import { Paquete } from './carga.ts'

const catalogo = {
  formato: 'tfg-web-datos/1',
  generado: '2026-12-29T10:00:00Z',
  lotes: [
    { id: 'uno', tipo: 'real', n: 2, ruta: 'lotes/uno/lote.json', huella: 'ab c' },
    { id: 'dos', tipo: 'sintetica', n: 4, ruta: 'lotes/dos/lote.json' },
  ],
  tfg: { silueta: 'tfg/silueta.json', resultados: null },
}
const foto = (id: string, mas: object = {}) => ({ id, dx: 'nv', localization: 'face', img128: `img128/${id}.webp`, img256: `img256/${id}.webp`, ...mas })
const TODO: Record<string, unknown> = {
  'catalogo.json': catalogo,
  'lotes/uno/lote.json?v=ab%20c': { id: 'uno', imagenes: [foto('a'), foto('rara', { dx: 'desconocida' })] },
  'lotes/dos/lote.json': {
    id: 'dos',
    imagenes: [foto('b', { sim_train: 0.9 }), foto('copia', { sim_train: 0.959 }), foto('sin-medir'), foto('c', { sim_train: 0.95 })],
  },
}
function servidor(datos: Record<string, unknown> = TODO) {
  return vi.fn(async (url: string) => {
    const v = datos[url.replace('/repo/data/', '')]
    return v === undefined ? new Response('', { status: 404 }) : Response.json(v)
  })
}

describe('Paquete', () => {
  it('pide cada fichero una sola vez', async () => {
    const pide = servidor()
    const p = new Paquete('/repo/data/', pide)
    await Promise.all([p.catalogo(), p.catalogo(), p.lote(catalogo.lotes[0] as never), p.lote(catalogo.lotes[0] as never)])
    expect(pide).toHaveBeenCalledTimes(2)
  })
  it('da las rutas completas y se salta lo que no entiende', async () => {
    const { imagenes } = await new Paquete('/repo/data/', servidor()).lote(catalogo.lotes[0] as never)
    expect(imagenes).toMatchObject([{ id: 'a', lote: 'uno', tipo: 'real', img128: '/repo/data/lotes/uno/img128/a.webp' }])
  })
  it('nunca enseña una sintética memorizada ni una sin medir', async () => {
    const { imagenes } = await new Paquete('/repo/data/', servidor()).lote(catalogo.lotes[1] as never)
    expect(imagenes.map((i) => i.id)).toEqual(['b', 'c'])
  })
  it('lo opcional que falta es null, no un error', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const p = new Paquete('/repo/data/', servidor())
    expect(await p.opcional('resultados')).toBeNull() // null en el catálogo
    expect(await p.opcional('cfg')).toBeNull() // no está en el catálogo
    expect(await p.opcional('silueta')).toBeNull() // está en el catálogo, pero no existe
  })
  it('completa las rutas de las series y no enseña un ejemplo memorizado', async () => {
    const paso = (sim_train: number) => ({ dx: 'nv', sim_train, frames: [{ paso: 1, img256: 'img256/p1.webp' }] })
    const cfg = (...sims: number[]) => ({ dx: 'mel', frames: sims.map((sim_train, i) => ({ cfg: i, img256: `img256/c${i}.webp`, sim_train })) })
    const p = new Paquete('/repo/data/', servidor({
      'catalogo.json': { ...catalogo, series: [{ id: 'pasos', ruta: 'series/pasos/serie.json' }, { id: 'cfg', ruta: 'series/cfg/serie.json' }] },
      'series/pasos/serie.json': { id: 'pasos', grupos: [paso(0.8), paso(0.97)] },
      'series/cfg/serie.json': { id: 'cfg', grupos: [cfg(0.8, 0.96), cfg(0.7, 0.9)] },
    }))
    const pasos = await p.opcional('pasos')
    expect(pasos!.grupos.map((g) => g.frames[0]!.img256)).toEqual(['/repo/data/series/pasos/img256/p1.webp'])
    const deCfg = await p.opcional('cfg')
    expect(deCfg!.grupos).toHaveLength(1)
    expect(deCfg!.grupos[0]!.frames[1]!.img256).toBe('/repo/data/series/cfg/img256/c1.webp')
  })
  it('después de un fallo vuelve a intentarlo', async () => {
    const datos: Record<string, unknown> = {}
    const p = new Paquete('/repo/data/', servidor(datos))
    await expect(p.catalogo()).rejects.toThrow('404')
    datos['catalogo.json'] = catalogo
    await expect(p.catalogo()).resolves.toMatchObject({ formato: 'tfg-web-datos/1' })
  })
  it('no lee un formato que no conoce', async () => {
    const p = new Paquete('/repo/data/', servidor({ 'catalogo.json': { ...catalogo, formato: 'tfg-web-datos/2' } }))
    await expect(p.catalogo()).rejects.toThrow('tfg-web-datos/2')
  })
})

describe('almacén', () => {
  it('enseña los lotes según llegan, en el orden del catálogo', async () => {
    let suelta = () => {}
    const espera = new Promise<void>((r) => (suelta = r))
    const normal = servidor()
    const a = creaAlmacen(async () => ({
      ejemplo: false,
      paquete: new Paquete('/repo/data/', async (url) => {
        if (url.includes('uno')) await espera
        return normal(url)
      }),
    }))
    await a.empieza()
    await vi.waitFor(() => expect(a.lee().pendientes).toBe(1))
    expect(a.lee()).toMatchObject({ fase: 'listo', imagenes: [{ id: 'b' }, { id: 'c' }] })
    suelta()
    await vi.waitFor(() => expect(a.lee().pendientes).toBe(0))
    expect(a.lee().imagenes.map((i) => i.id)).toEqual(['a', 'b', 'c'])
  })
  it('un lote roto no impide ver los demás', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { 'lotes/dos/lote.json': _, ...resto } = TODO
    const a = creaAlmacen(async () => ({ ejemplo: false, paquete: new Paquete('/repo/data/', servidor(resto)) }))
    await a.empieza()
    await vi.waitFor(() => expect(a.lee().pendientes).toBe(0))
    expect(a.lee()).toMatchObject({ fase: 'listo', fallidos: ['dos'], imagenes: [{ id: 'a' }] })
  })
  it('distingue que no haya paquete de que no se pueda leer', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const sin = creaAlmacen(async () => null)
    await sin.empieza()
    expect(sin.lee().fase).toBe('sin-datos')
    const falta = creaAlmacen(async () => ({ ejemplo: false, paquete: new Paquete('/repo/data/', servidor({})) }))
    await falta.empieza()
    expect(falta.lee().fase).toBe('sin-datos')
    const roto = creaAlmacen(async () => ({ ejemplo: false, paquete: new Paquete('/repo/data/', async () => new Response('', { status: 500 })) }))
    await roto.empieza()
    expect(roto.lee().fase).toBe('error')
  })
})
