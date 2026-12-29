import { describe, expect, it } from 'vitest'
import { LESIONES, LOCALIZACIONES, REGIONES, SEXOS, type Zona } from '../datos/vocabulario.ts'
import { IDIOMAS } from '../i18n/textos.ts'
import { frase } from './frase.ts'
import { type Filtro, interpreta } from './interpreta.ts'

describe('frases reales', () => {
  it.each<[string, Filtro]>([
    // Las tres del encargo
    ['melanoma en la espalda de un hombre de 60 años', { dx: 'mel', zona: 'back', sexo: 'male', edad: 60 }],
    ['nevus on the face', { dx: 'nv', zona: 'face' }],
    ['df pierna mujer', { dx: 'df', zona: 'lower extremity', sexo: 'female' }],
    // Castellano
    ['Lunares en la cabeza', { dx: 'nv', zona: 'head' }],
    ['LUNAR EN LA CARA DE UNA NIÑA', { dx: 'nv', zona: 'face', sexo: 'female', edad: 10 }],
    ['quiero ver fotos de carcinoma basocelular en la nariz', { dx: 'bcc', zona: 'face' }],
    ['carcinoma de células basales, cuero cabelludo, varón, 82 años', { dx: 'bcc', zona: 'scalp', sexo: 'male', edad: 82 }],
    ['queratosis seborreicas en el tronco', { dx: 'bkl', zona: 'trunk' }],
    ['enfermedad de Bowen en la pantorrilla de una señora mayor', { dx: 'akiec', zona: 'lower extremity', sexo: 'female', edad: 75 }],
    ['angioma en el pecho', { dx: 'vasc', zona: 'chest' }],
    ['lesiones vasculares en los brazos', { dx: 'vasc', zona: 'upper extremity' }],
    ['léntigo solar', { dx: 'bkl' }],
    ['léntigo maligno en la mejilla', { dx: 'mel', zona: 'face' }],
    ['nevus melanocíticos en la planta del pie', { dx: 'nv', zona: 'foot' }],
    ['mujer de sesenta y dos años', { sexo: 'female', edad: 62 }],
    ['melanomas en brazos y piernas', { dx: 'mel', zona: 'extremities' }],
    ['lunares en cabeza y cuello', { dx: 'nv', zona: 'head' }],
    ['lunar en la cabeza, en la oreja', { dx: 'nv', zona: 'ear' }],
    ['dermatofibroma zona genital', { dx: 'df', zona: 'genital' }],
    // Inglés
    ['Melanoma on the back of a 60-year-old man', { dx: 'mel', zona: 'back', sexo: 'male', edad: 60 }],
    ['moles on the head and neck', { dx: 'nv', zona: 'head' }],
    ["Bowen's disease on a woman's leg", { dx: 'akiec', zona: 'lower extremity', sexo: 'female' }],
    ['basal cell carcinoma nose 75yo male', { dx: 'bcc', zona: 'face', sexo: 'male', edad: 75 }],
    ['seborrheic keratoses on her lower back', { dx: 'bkl', zona: 'back' }],
    ['cherry angioma, arms', { dx: 'vasc', zona: 'upper extremity' }],
    ['a man in his sixties', { sexo: 'male', edad: 65 }],
    ['women, 40s', { sexo: 'female', edad: 45 }],
    ['old man', { sexo: 'male', edad: 75 }],
    ['twenty-five year old woman, melanoma, upper arm', { dx: 'mel', zona: 'upper extremity', sexo: 'female', edad: 25 }],
    ['hands and feet', { zona: 'acral' }],
    // Mezcla y siglas
    ['bcc cara', { dx: 'bcc', zona: 'face' }],
    ['AK scalp 70', { dx: 'akiec', zona: 'scalp', edad: 70 }],
  ])('%s', (texto, filtro) => {
    const r = interpreta(texto)
    expect(r.filtro).toEqual(filtro)
    expect(r.desconocido).toEqual([])
    expect(r.sobra).toEqual([])
    expect(r.duda).toBeUndefined()
  })
})

it.each<[string, Filtro]>([
  ['melanona en la espada', { dx: 'mel', zona: 'back' }],
  ['lunra en el abdomn', { dx: 'nv', zona: 'abdomen' }],
  ['dermatofribroma rodila', { dx: 'df', zona: 'lower extremity' }],
  ['carsinoma vasocelular', { dx: 'bcc' }],
  ['melenoma on the sholder', { dx: 'mel', zona: 'upper extremity' }],
])('perdona las erratas: %s', (texto, filtro) => expect(interpreta(texto).filtro).toEqual(filtro))

describe('lo que no entiende, lo dice', () => {
  it('palabras que no están', () => {
    expect(interpreta('melanoma en Marte de color azul')).toMatchObject({ filtro: { dx: 'mel' }, desconocido: ['Marte', 'color', 'azul'] })
    expect(interpreta('scaly patch on the face')).toMatchObject({ filtro: { zona: 'face' }, desconocido: ['scaly', 'patch'] })
    expect(interpreta('melanoma no en la cara').desconocido).toEqual(['no'])
  })
  it('palabras que pueden ser varias lesiones', () => {
    expect(interpreta('queratosis en la cara')).toMatchObject({ filtro: { zona: 'face' }, duda: { texto: 'queratosis', lesiones: ['akiec', 'bkl'] } })
    expect(interpreta('cáncer de piel').duda).toEqual({ texto: 'cáncer de piel', lesiones: ['mel', 'bcc', 'akiec'] })
    // Si la frase ya lo aclara, no pregunta.
    expect(interpreta('melanoma maligno, cáncer').duda).toBeUndefined()
  })
  it('una segunda lesión, zona o sexo', () => {
    expect(interpreta('melanoma o nevus en la cara y la espalda')).toMatchObject({ filtro: { dx: 'mel', zona: 'face' }, sobra: ['nevus', 'espalda'] })
  })
  it('no adivina si una errata se parece a dos palabras', () => {
    expect(interpreta('hombrr')).toMatchObject({ filtro: {}, desconocido: ['hombrr'] })
  })
  it('una frase vacía o de relleno no busca nada', () => {
    for (const f of ['', '   ', 'enséñame una imagen de la piel', '¿¡…!?', '999']) expect(interpreta(f).filtro).toEqual({})
  })
})

it('distingue si se piden reales o sintéticas', () => {
  expect(interpreta('lunares reales en la cara').tipo).toBe('real')
  expect(interpreta('synthetic melanoma').tipo).toBe('sintetica')
  expect(interpreta('melanoma').tipo).toBeUndefined()
})

/** Las etiquetas reescriben la frase del buscador: ninguna combinación puede perderse por el camino. */
it.each(IDIOMAS)('entiende todo lo que escribe la propia web (%s)', (idioma) => {
  const zonas: (Zona | undefined)[] = [undefined, ...new Set<Zona>([...LOCALIZACIONES, ...REGIONES])]
  let n = 0
  for (const dx of [undefined, ...LESIONES])
    for (const zona of zonas)
      for (const sexo of [undefined, ...SEXOS])
        for (const edad of [undefined, 0, 8, 11, 45, 60, 85]) {
          const filtro: Filtro = { ...(dx && { dx }), ...(zona && { zona }), ...(sexo && { sexo }), ...(edad !== undefined && { edad }) }
          const texto = frase(filtro, idioma)
          expect(interpreta(texto), texto).toEqual({ filtro, sobra: [], desconocido: [] })
          n++
        }
  expect(n).toBe(8 * 17 * 3 * 7)
})
