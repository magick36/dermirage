/**
 * Página para que Magí decida el diseño (paso 1). Solo existe en el portátil: no se publica.
 * Por eso sus textos están aquí, en castellano, y no en src/i18n.
 */
import { type CSSProperties, type ReactNode, useEffect, useMemo, useState } from 'react'
import { BandaEjemplo } from '../componentes/BandaEjemplo.tsx'
import { Cabecera } from '../componentes/Cabecera.tsx'
import { Miniatura } from '../componentes/Miniatura.tsx'
import { Pie } from '../componentes/Pie.tsx'
import { useDatos } from '../datos/almacen.ts'
import { useIdioma } from '../i18n/contexto.ts'
import { Portada } from '../portada/Portada.tsx'
import type { NombreAspecto } from '../silueta/aspectos.ts'
import { contraste } from './contraste.ts'
import './muestra.css'

const PROPUESTAS: { aspecto: NombreAspecto; nombre: string }[] = [
  { aspecto: 'quirofano', nombre: 'Quirófano' },
  { aspecto: 'angiografia', nombre: 'Angiografía' },
]

export default function Muestra() {
  const [aspecto, pon] = useState<NombreAspecto>('quirofano')
  const elige = (a: NombreAspecto) => {
    document.documentElement.dataset.aspecto = a
    pon(a)
  }
  useEffect(() => () => void (document.documentElement.dataset.aspecto = 'quirofano'), [])
  return (
    <>
      <BandaEjemplo />
      <Cabecera />
      <main id="contenido">
        <Portada aspecto={aspecto} />
        <Idea aspecto={aspecto} />
        <Letra />
        <Color aspecto={aspecto} />
        <Piezas />
        <Tono />
      </main>
      <Pie />
      <fieldset className="elige">
        <legend>Propuesta</legend>
        {PROPUESTAS.map((p, i) => (
          <label key={p.aspecto}>
            <input type="radio" name="propuesta" checked={p.aspecto === aspecto} onChange={() => elige(p.aspecto)} />
            <span>
              {i + 1}. {p.nombre}
            </span>
          </label>
        ))}
      </fieldset>
    </>
  )
}

function Bloque({ titulo, entrada, ancho, children }: { titulo: string; entrada: ReactNode; ancho?: boolean; children: ReactNode }) {
  return (
    <section className="bloque">
      <div className="bloque-entrada">
        <h2 className="text-seccion">{titulo}</h2>
        <p className="mt-4 max-w-[34rem] text-suave">{entrada}</p>
      </div>
      <div className={ancho ? 'bloque-ancho' : 'min-w-0'}>{children}</div>
    </section>
  )
}

const IDEAS: Record<NombreAspecto, { titulo: string; entrada: string; puntos: string[] }> = {
  quirofano: {
    titulo: 'Verde de quirófano',
    entrada:
      'La ropa de quirófano es verde porque el verde es el contrario del rojo: descansa la vista y hace que la sangre resalte. Aquí hace lo mismo con los vasos.',
    puntos: [
      'Se ven todos los vasos, hasta los finos. El latido es tranquilo.',
      'Se lee bien de día, en el móvil y con el proyector de una sala.',
      'Las fotos de piel van sobre blanco, sin un fondo que les cambie el color.',
    ],
  },
  angiografia: {
    titulo: 'Placa de angiografía',
    entrada:
      'En una angiografía se inyecta un contraste y se ve avanzar por las arterias sobre una película oscura. Aquí la sangre hace lo mismo: sale del corazón, se enciende y se apaga.',
    puntos: [
      'Solo se ven los vasos grandes. Es más limpia y más espectacular.',
      'Pierde fuerza en una sala con luz, y las fotos de piel parecen más claras de lo que son.',
      'La web oscura con brillo es más habitual: recuerda a otras páginas de IA.',
    ],
  },
}

function Idea({ aspecto }: { aspecto: NombreAspecto }) {
  const { titulo, entrada, puntos } = IDEAS[aspecto]
  return (
    <Bloque titulo={titulo} entrada={entrada}>
      <ul className="lineas text-lectura">
        {puntos.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </Bloque>
  )
}

function Letra() {
  return (
    <Bloque
      titulo="Dos letras, dos trabajos"
      entrada="Faculty Glyphic, con trazos que parecen tallados, para los titulares. Commissioner, clara y con cifras que se alinean en columna, para el texto y para todos los números. Las dos son libres y se sirven desde la propia web."
    >
      <article className="max-w-[44rem]">
        <h3 className="text-seccion">Con los lunares de la cabeza falla más</h3>
        <p className="mt-5 text-lectura">
          El clasificador reconoce peor los lunares de la cabeza y el cuello que los del resto del cuerpo. En el test final la
          diferencia es de <strong>24,4 puntos</strong> (IC95: 4,2 a 44,1; n = 38).
        </p>
        <p className="mt-3 text-nota text-suave">Test final, ViT-B/16, brazo A: entrenado solo con imágenes reales.</p>
      </article>
      <dl className="letras mt-12">
        {[
          ['Titular', 'Faculty Glyphic, 33 a 56 px', <span key="t" className="font-titular text-titular leading-none">Melanoma</span>],
          ['Subtítulo', 'Faculty Glyphic, 20 y 28 px', <span key="s" className="font-titular text-subtitulo">Cuero cabelludo</span>],
          ['Texto', 'Commissioner, 17 px', <span key="p" className="text-lectura">Si te preocupa una mancha, consulta a un dermatólogo.</span>],
          ['Dato', 'Commissioner 700, cifras alineadas', <span key="d" className="text-lectura font-bold tabular-nums">24,4 (4,2 a 44,1)</span>],
          ['Nota', 'Commissioner, 14 px', <span key="n" className="text-nota text-suave">Edad y sexo pedidos en el prompt.</span>],
        ].map(([uso, letra, ejemplo]) => (
          <div key={uso as string}>
            <dt>
              {uso}
              <span className="block text-nota text-suave">{letra}</span>
            </dt>
            <dd>{ejemplo}</dd>
          </div>
        ))}
      </dl>
    </Bloque>
  )
}

const COLORES = [
  { token: 'fondo', nombre: 'Fondo', uso: 'toda la página', parte: 30 },
  { token: 'superficie', nombre: 'Superficie', uso: 'debajo de imágenes y campos', parte: 12, conTinta: true },
  { token: 'tinta', nombre: 'Tinta', uso: 'texto y botones', parte: 6 },
  { token: 'arteria', nombre: 'Arteria', uso: 'solo sangre: nunca un botón ni un error', parte: 4 },
  { token: 'vena', nombre: 'Vena', uso: 'la sangre que vuelve', parte: 0 },
  { token: 'vacio', nombre: 'Sin oxígeno', uso: 'lo que se le escapa', parte: 0 },
]

function Color({ aspecto }: { aspecto: NombreAspecto }) {
  const { num } = useIdioma()
  const hex = useMemo(() => {
    void aspecto // los colores se leen de la página, que ya tiene puesta la propuesta elegida
    const estilo = getComputedStyle(document.documentElement)
    return Object.fromEntries(COLORES.map((c) => [c.token, estilo.getPropertyValue(`--${c.token}`).trim()]))
  }, [aspecto])
  const { fondo = '', tinta = '' } = hex
  return (
    <Bloque
      ancho
      titulo="El rojo es sangre"
      entrada="Un color para el lugar, uno para leer y el rojo solo para los vasos. Así, cuando algo es rojo, significa algo. Cuanto más ocupa un color en la web, más grande es su franja. AA pide un contraste de 4,5 en el texto."
    >
      <ul className="paleta">
        {COLORES.map((c) => {
          const color = hex[c.token]!
          return (
            <li key={c.token} style={{ '--parte': c.parte, background: color, color: contraste(color, '#f4faf7') < 4.5 ? '#10211c' : '#f4faf7' } as CSSProperties}>
              <strong>{c.nombre}</strong>
              <span>{c.uso}</span>
              <span className="tabular-nums">
                {color}
                {c.token !== 'fondo' && (
                  <span className="block">{c.conTinta ? `tinta encima, ${num(contraste(tinta, color), 1)}` : `contraste ${num(contraste(color, fondo), 1)}`}</span>
                )}
              </span>
            </li>
          )
        })}
      </ul>
    </Bloque>
  )
}

const ETIQUETAS = ['Melanoma', 'Espalda', 'Hombre', '60 años']

function Piezas() {
  const { imagenes } = useDatos()
  const [quedan, pon] = useState(ETIQUETAS)
  const muestra = useMemo(() => {
    const de = (tipo: string) => imagenes.filter((i) => i.tipo === tipo)
    const [s, r] = [de('sintetica'), de('real')]
    return [s[0], r[1], s[2], s[3], r[4], s[5], r[6], s[8]].filter((i) => i !== undefined)
  }, [imagenes])
  return (
    <Bloque
      titulo="Aire entre las cosas, orden dentro"
      entrada="Todo se mide en múltiplos de 4 px. Lo que va junto está a 8 o 16; entre secciones hay 96 en el móvil y 144 en el escritorio. Esquinas redondas solo en lo que se pulsa; las imágenes, rectas, como una placa."
    >
      <div className="grid grid-cols-1 gap-12">
        <ol className="medidas" aria-label="Espacios en píxeles">
          {[4, 8, 16, 24, 48, 96, 144].map((m) => (
            <li key={m}>
              <span style={{ width: m }} />
              {m}
            </li>
          ))}
        </ol>
        <div>
          <label className="font-semibold" htmlFor="muestra-buscador">
            Buscador (llega en el paso 2)
          </label>
          <input id="muestra-buscador" type="search" className="campo mt-2" placeholder="melanoma en la espalda de un hombre de 60 años" />
          <ul className="mt-3 flex min-h-11 flex-wrap items-center gap-2" aria-label="Lo que ha entendido">
            {quedan.map((e) => (
              <li key={e}>
                <button type="button" className="ficha" onClick={() => pon(quedan.filter((x) => x !== e))} aria-label={`Quitar ${e}`}>
                  {e}
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M2.5 2.5l7 7m0-7l-7 7" />
                  </svg>
                </button>
              </li>
            ))}
            {quedan.length < ETIQUETAS.length && (
              <li>
                <button type="button" className="px-2 text-nota underline underline-offset-4" onClick={() => pon(ETIQUETAS)}>
                  Volver a ponerlas
                </button>
              </li>
            )}
          </ul>
        </div>
        {muestra.length > 0 && (
          <div>
            <p className="font-semibold">Las sintéticas llevan siempre su sello, dentro de la imagen</p>
            <div className="mt-3 grid max-w-[36rem] grid-cols-2 gap-2 sm:grid-cols-4">
              {muestra.map((i) => (
                <Miniatura key={i.id} imagen={i} />
              ))}
            </div>
          </div>
        )}
      </div>
    </Bloque>
  )
}

const TONO = [
  ['De cada 100 lunares de la cabeza, el clasificador reconoce 71. Del resto del cuerpo, 95.', 'El recall de la clase nv presenta una degradación en la región head.'],
  ['Las imágenes sintéticas no han mejorado al clasificador.', 'Las imágenes sintéticas abren un futuro prometedor para la IA médica.'],
  ['Edad y sexo pedidos en el prompt.', 'Mujer de 45 años.'],
  ['Puede que use la zona del cuerpo como atajo. Es una hipótesis, sin demostrar.', 'El modelo hace trampa con la zona del cuerpo.'],
] as const

function Tono() {
  return (
    <Bloque
      titulo="Dice lo que sabe, y hasta dónde"
      entrada="Frases cortas, palabras de la calle y el número al lado. Un mal resultado se cuenta igual de claro que uno bueno. En inglés, el mismo tono: cambia a EN arriba para verlo en la portada y en el pie."
    >
      <table className="tono">
        <thead>
          <tr>
            <th scope="col">Así sí</th>
            <th scope="col">Así no</th>
          </tr>
        </thead>
        <tbody>
          {TONO.map(([si, no]) => (
            <tr key={si}>
              <td className="font-titular text-lectura leading-snug md:text-destacado">{si}</td>
              <td className="text-suave">{no}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Bloque>
  )
}
