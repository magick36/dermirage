/** Sin WebGL (algunos navegadores lo tienen apagado): el mismo dibujo, quieto. */
import { CUERPO, estiron, type Vaso } from './geometria.ts'
import type { Encuadre, Objetivo } from './pintor.ts'
import { SANGRE } from './sangre.ts'

export function pintaQuieto(lienzo: HTMLCanvasElement, vasos: readonly Vaso[], e: Encuadre, { riego }: Objetivo) {
  const g = lienzo.getContext('2d')
  if (!g) return
  const densidad = Math.min(window.devicePixelRatio || 1, 2)
  lienzo.width = Math.round(e.ancho * densidad)
  lienzo.height = Math.round(e.alto * densidad)
  g.setTransform(densidad * e.escala, 0, 0, densidad * e.escala, e.x * densidad, e.y * densidad)
  g.lineCap = g.lineJoin = 'round'
  const [izquierda, derecha] = [estiron(e.x, e.escala), estiron(e.ancho - e.x, e.escala)]
  const x = (v: number) => (Math.abs(v) > CUERPO ? Math.sign(v) * (CUERPO + (Math.abs(v) - CUERPO) * (v < 0 ? izquierda : derecha)) : v)
  for (const v of vasos.toSorted((p, q) => Number(q.fuera) - Number(p.fuera) || q.fase - p.fase || Number(q.vena) - Number(p.vena))) {
    const [cerca, lejos] = v.vena ? [SANGRE.venaCerca, SANGRE.venaLejos] : [SANGRE.arteriaCerca, SANGRE.arteriaLejos]
    const k = Math.min(1, v.d[0]! / 820)
    let color = cerca.map((n, i) => Math.round(n + (lejos[i]! - n) * k)) as readonly number[]
    let alfa: number = v.fuera ? SANGRE.fuera : (riego ? SANGRE.fasesRiego : SANGRE.fases)[v.fase]!
    const suRiego = riego?.[v.zona[0]!] ?? 1
    if (v.fase > 0 && !v.fuera && suRiego < 0) {
      color = SANGRE.sinDato
      alfa *= 0.6
    } else if (v.fase > 0 && !v.fuera && v.umbral >= suRiego) color = SANGRE.vacio
    g.globalAlpha = alfa
    g.strokeStyle = `rgb(${color.join(' ')})`
    for (let i = 1; i < v.x.length; i++) {
      g.lineWidth = Math.max(0.6, v.r[i]! * 2)
      g.beginPath()
      g.moveTo(x(v.x[i - 1]!), v.y[i - 1]!)
      g.lineTo(x(v.x[i]!), v.y[i]!)
      g.stroke()
    }
  }
  // Bajo los textos, los vasos se borran casi del todo. Se usa solo la sombra del rectángulo: tiene el borde suave.
  g.setTransform(densidad, 0, 0, densidad, 0, 0)
  g.globalAlpha = 1
  g.globalCompositeOperation = 'destination-out'
  g.shadowColor = 'rgb(0 0 0 / 0.88)'
  g.shadowBlur = 36 * densidad
  g.shadowOffsetX = 2 * e.ancho * densidad
  for (const [i, s, d, b] of e.textos) g.fillRect(i - 16 - 2 * e.ancho, s - 10, d - i + 32, b - s + 20)
}
