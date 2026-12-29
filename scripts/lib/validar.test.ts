import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'
import { valida } from './validar.ts'
import { medidasWebp } from './webp.ts'

let w128: Uint8Array
let w256: Uint8Array
beforeAll(async () => {
  const lisa = (lado: number) => sharp({ create: { width: lado, height: lado, channels: 3, background: '#888' } }).webp().toBuffer()
  ;[w128, w256] = await Promise.all([lisa(128), lisa(256)])
})

type Json = Record<string, any>
/** Un paquete mínimo y correcto; cada prueba estropea una sola cosa. */
function paquete(estropea: (p: { catalogo: Json; real: Json; sint: Json; silueta: Json; cfg: Json; ficheros: Map<string, string | Uint8Array> }) => void = () => {}) {
  const titulo = { es: 'a', en: 'b' }
  const base = (id: string) => ({ id, dx: 'nv', localization: 'face', region: 'head', age: 50, sex: 'male', nube: [0, 0, 0], img128: `img128/${id}.webp`, img256: `img256/${id}.webp` })
  const catalogo: Json = {
    formato: 'tfg-web-datos/1', generado: '2026-12-29T10:00:00+01:00',
    lotes: [
      { id: 'r', tipo: 'real', n: 1, ruta: 'lotes/r/lote.json', huella: 'x', titulo },
      { id: 's', tipo: 'sintetica', n: 1, ruta: 'lotes/s/lote.json', huella: 'y', titulo },
    ],
    series: [{ id: 'cfg', ruta: 'series/cfg/serie.json' }],
    nube: null, tfg: { silueta: 'tfg/silueta.json' }, licencias: 'licencias.json',
  }
  const real: Json = { id: 'r', tipo: 'real', titulo, imagenes: [{ ...base('r1'), prompt: null, seed: null, lesion_id: 'HAM_1', dx_type: 'histo' }] }
  const sint: Json = { id: 's', tipo: 'sintetica', titulo, meta_pedida: true, imagenes: [{ ...base('s1'), prompt: 'p', seed: 1, sim_train: 0.8 }] }
  const silueta: Json = {
    fuente: 'x.csv',
    filas: [{ split: 'test', modelo: 'ViT-B/16', brazo: 'A', dx: 'nv', region: 'head', nivel: '2B', grupo: 'cabeza', sexo: null, n: 38, recall: 71.1, recall_ic95: [51.3, 91.3], recall_resto: 95.4, brecha: 24.4, brecha_ic95: [4.2, 44.1], mostrable: true, fiable: true }],
  }
  const cfg: Json = { id: 'cfg', valores: [1, 2.5], elegido: 2.5, grupos: [{ dx: 'mel', localization: 'back', region: 'trunk', age: 55, sex: null, prompt: 'p', seed: 2, frames: [{ cfg: 1, img256: 'img256/a.webp', negra: false, sim_train: 0.5 }, { cfg: 2.5, img256: 'img256/b.webp', negra: false, sim_train: 0.5 }] }] }
  const ficheros = new Map<string, string | Uint8Array>([
    ['lotes/r/img128/r1.webp', w128], ['lotes/r/img256/r1.webp', w256], ['lotes/s/img128/s1.webp', w128], ['lotes/s/img256/s1.webp', w256],
    ['series/cfg/img256/a.webp', w256], ['series/cfg/img256/b.webp', w256],
    ['licencias.json', JSON.stringify({ items: [{ que: 'HAM10000', licencia: 'CC BY-NC 4.0' }] })],
  ])
  const p = { catalogo, real, sint, silueta, cfg, ficheros }
  estropea(p)
  for (const [ruta, v] of [['catalogo.json', catalogo], ['lotes/r/lote.json', real], ['lotes/s/lote.json', sint], ['tfg/silueta.json', silueta], ['series/cfg/serie.json', cfg]] as const)
    if (!ficheros.has(ruta)) ficheros.set(ruta, JSON.stringify(v))
  return valida({
    ficheros: new Map([...ficheros].map(([ruta, v]) => [ruta, v.length])),
    texto: (r) => ficheros.get(r) as string,
    cabecera: (r) => (ficheros.get(r) as Uint8Array).subarray(0, 30),
  })
}

describe('valida', () => {
  it('da por bueno un paquete correcto', () => {
    expect(paquete()).toMatchObject({ errores: [], avisos: [], imagenes: 2 })
  })

  it.each<[string, Parameters<typeof paquete>[0], RegExp]>([
    ['otro formato', (p) => void (p.catalogo.formato = 'tfg-web-datos/2'), /formato «tfg-web-datos\/2»/],
    ['una sintética memorizada', (p) => void (p.sint.imagenes[0].sim_train = 0.96), /MEMORIZADAS/],
    ['una sintética sin sim_train', (p) => void delete p.sint.imagenes[0].sim_train, /sin sim_train/],
    ['un fotograma memorizado', (p) => void (p.cfg.grupos[0].frames[0].sim_train = 0.97), /serie cfg: sintéticas MEMORIZADAS/],
    ['un id repetido entre lotes', (p) => void (p.sint.imagenes[0].id = 'r1'), /ids repetidos/],
    ['una lesión desconocida', (p) => void (p.real.imagenes[0].dx = 'scc'), /dx no permitido: 1 .*scc/],
    ['una región que no toca', (p) => void (p.real.imagenes[0].region = 'trunk'), /region no corresponde.*face → trunk/],
    ['un recuento que no cuadra', (p) => void (p.catalogo.lotes[0].n = 9), /dice 9 imágenes y hay 1/],
    ['una imagen que falta', (p) => void p.ficheros.delete('lotes/r/img128/r1.webp'), /faltan ficheros de 128 px/],
    ['una imagen de otro tamaño', (p) => void p.ficheros.set('lotes/r/img128/r1.webp', w256), /no miden 128 × 128.*256 × 256/],
    ['restos de otro paquete', (p) => void p.ficheros.set('lotes/viejo/img128/x.webp', w128), /restos de un paquete anterior/],
    ['un número con menos de 5 casos', (p) => void (p.silueta.filas[0].n = 2), /mostrable con menos de 5/],
    ['un intervalo al revés', (p) => void (p.silueta.filas[0].recall_ic95 = [90, 50]), /IC95 de recall al revés/],
    ['una tabla sin fuente', (p) => void delete p.silueta.fuente, /silueta: sin fuente/],
    ['una tabla con la fuente de otra partición', (p) => void (p.silueta.fuente = { val: 'x.csv' }), /silueta: sin fuente/],
    ['el nombre antiguo de la tabla', (p) => void (p.catalogo.tfg.tabla_antigua = 'tfg/tabla_antigua.json'), /datos:importar/],
    ['un lote sintético sin meta_pedida', (p) => void delete p.sint.meta_pedida, /meta_pedida/],
    ['un JSON roto', (p) => void p.ficheros.set('lotes/r/lote.json', '{'), /mal escrito/],
    ['un paquete sin licencias', (p) => void p.ficheros.delete('licencias.json'), /licencias: no existe/],
  ])('detecta %s', (_, estropea, mensaje) => {
    expect(paquete(estropea).errores.join('\n')).toMatch(mensaje)
  })

  it('admite una fuente por partición', () => {
    expect(paquete((p) => void (p.silueta.fuente = { test: 'a.csv', val: 'b.csv' })).errores).toEqual([])
  })

  it('lo opcional puede faltar', () => {
    const r = paquete((p) => {
      delete p.catalogo.tfg
      delete p.catalogo.series
      p.ficheros.delete('series/cfg/img256/a.webp')
      p.ficheros.delete('series/cfg/img256/b.webp')
      p.ficheros.set('series/cfg/serie.json', '')
      p.ficheros.set('tfg/silueta.json', '')
      p.ficheros.delete('series/cfg/serie.json')
    })
    // Solo se queja de lo que sobra, no de lo que falta.
    expect(r.errores.filter((e) => !e.includes('no están en el catálogo'))).toEqual([])
  })
})

describe('medidasWebp', () => {
  it.each([
    ['con pérdida', { lossless: false }, 3],
    ['sin pérdida', { lossless: true }, 3],
    ['con transparencia', { lossless: false }, 4],
  ] as const)('lee un WebP %s', async (_, opciones, channels) => {
    const b = await sharp({ create: { width: 200, height: 120, channels, background: { r: 9, g: 99, b: 200, alpha: 0.5 } } }).webp(opciones).toBuffer()
    expect(medidasWebp(b)).toEqual([200, 120])
  })
  it('no se cree lo que no es un WebP', () => expect(medidasWebp(new Uint8Array(40))).toBeNull())
})
