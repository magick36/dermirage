/** Del cuerpo y sus zonas a trazos SVG: busca la curva de nivel 0 en una rejilla. */
import { ALTO, type Cara, rejilla, SEMIANCHO, zona, type Zona } from './cuerpo.ts'

type P = [number, number]

/** Curvas de nivel (marching squares) de un campo muestreado en una rejilla. */
function nivel(v: Float32Array, nx: number, ny: number, aMundo: (i: number, j: number) => P): P[][] {
  const lado = new Map<string, { a: P; otro: string }[]>()
  const une = (k1: string, p1: P, k2: string, p2: P) => {
    lado.set(k1, [...(lado.get(k1) ?? []), { a: p1, otro: k2 }])
    lado.set(k2, [...(lado.get(k2) ?? []), { a: p2, otro: k1 }])
  }
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const q = [v[j * nx + i]!, v[j * nx + i + 1]!, v[(j + 1) * nx + i + 1]!, v[(j + 1) * nx + i]!]
      const caso = (q[0]! < 0 ? 1 : 0) | (q[1]! < 0 ? 2 : 0) | (q[2]! < 0 ? 4 : 0) | (q[3]! < 0 ? 8 : 0)
      if (caso === 0 || caso === 15) continue
      const corte = (a: number, b: number) => a / (a - b)
      const e: Record<string, [string, P]> = {
        n: [`h${i},${j}`, aMundo(i + corte(q[0]!, q[1]!), j)],
        e: [`v${i + 1},${j}`, aMundo(i + 1, j + corte(q[1]!, q[2]!))],
        s: [`h${i},${j + 1}`, aMundo(i + corte(q[3]!, q[2]!), j + 1)],
        o: [`v${i},${j}`, aMundo(i, j + corte(q[0]!, q[3]!))],
      }
      const pares: Record<number, string[]> = {
        1: ['on'], 2: ['ne'], 3: ['oe'], 4: ['es'], 5: ['on', 'es'], 6: ['ns'], 7: ['os'],
        8: ['so'], 9: ['ns'], 10: ['ne', 'so'], 11: ['es'], 12: ['oe'], 13: ['ne'], 14: ['on'],
      }
      for (const par of pares[caso]!) {
        const [k1, p1] = e[par[0]!]!
        const [k2, p2] = e[par[1]!]!
        une(k1, p1, k2, p2)
      }
    }
  const visto = new Set<string>()
  const curvas: P[][] = []
  for (const inicio of lado.keys()) {
    if (visto.has(inicio)) continue
    const c: P[] = []
    let k: string | undefined = inicio
    while (k && !visto.has(k)) {
      visto.add(k)
      const l: { a: P; otro: string }[] = lado.get(k)!
      c.push(l[0]!.a)
      k = l.map((s) => s.otro).find((o) => !visto.has(o))
    }
    if (c.length > 12) curvas.push(c)
  }
  return curvas
}

/** Quita los puntos que no cambian la forma (Ramer-Douglas-Peucker). */
export function simplifica<T extends { x: number; y: number }>(p: readonly T[], tolerancia: number): T[] {
  if (p.length < 3) return [...p]
  const queda = new Uint8Array(p.length)
  queda[0] = queda[p.length - 1] = 1
  const pila: [number, number][] = [[0, p.length - 1]]
  while (pila.length) {
    const [a, b] = pila.pop()!
    const A = p[a]!
    const B = p[b]!
    const dx = B.x - A.x
    const dy = B.y - A.y
    const l = Math.hypot(dx, dy)
    let peor = -1
    let dm = tolerancia
    for (let i = a + 1; i < b; i++) {
      const q = p[i]!
      const d = l < 1e-6 ? Math.hypot(q.x - A.x, q.y - A.y) : Math.abs((q.x - A.x) * dy - (q.y - A.y) * dx) / l
      if (d > dm) {
        dm = d
        peor = i
      }
    }
    if (peor > 0) {
      queda[peor] = 1
      pila.push([a, peor], [peor, b])
    }
  }
  return p.filter((_, i) => queda[i])
}

const n1 = (v: number) => String(Math.round(v * 10) / 10)
function trazo(curvas: P[][], tolerancia: number): string {
  return curvas
    .map((c) => {
      const p = simplifica([...c, c[0]!].map(([x, y]) => ({ x, y })), tolerancia)
      let ax = Math.round(p[0]!.x * 10) / 10
      let ay = Math.round(p[0]!.y * 10) / 10
      let s = `M${n1(ax)} ${n1(ay)}l`
      s += p
        .slice(1, -1)
        .map((q) => {
          const dx = Math.round((q.x - ax) * 10) / 10
          const dy = Math.round((q.y - ay) * 10) / 10
          ax += dx
          ay += dy
          return `${n1(dx)} ${n1(dy)}`
        })
        .join(' ')
      return s + 'z'
    })
    .join('')
}

export function contornos(cara: Cara) {
  const r = rejilla(cara)
  const nx = SEMIANCHO * 2 + 1
  const ny = ALTO + 14
  const aMundo = (i: number, j: number): P => [i - SEMIANCHO, j - 6]
  const cuerpo = new Float32Array(nx * ny)
  const etiqueta: (Zona | null)[] = Array(nx * ny).fill(null)
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const [x, y] = aMundo(i, j)
      const d = r.leer(x, y)
      cuerpo[j * nx + i] = d
      if (d < 0) etiqueta[j * nx + i] = zona(x, y, cara)
    }
  const presentes = [...new Set(etiqueta.filter((z): z is Zona => z !== null))]
  const zonas = {} as Record<Zona, { d: string; centro: P }>
  for (const z of presentes) {
    // Máscara suavizada: las fronteras entre zonas quedan redondeadas y con un hueco fino.
    const m = new Float32Array(nx * ny)
    let sx = 0
    let sy = 0
    let n = 0
    etiqueta.forEach((e, k) => {
      if (e !== z) return
      m[k] = 1
      const [x, y] = aMundo(k % nx, Math.floor(k / nx))
      if (x >= 0) {
        sx += x
        sy += y
        n++
      }
    })
    const suave = desenfoca(desenfoca(m, nx, ny), nx, ny)
    for (let k = 0; k < suave.length; k++) suave[k] = 0.56 - suave[k]!
    const impar = z === 'ear' || z === 'hand' || z === 'foot' || z === 'upper extremity' || z === 'lower extremity'
    zonas[z] = {
      d: trazo(nivel(suave, nx, ny, aMundo), 0.35),
      centro: [impar ? Math.round(sx / n) : 0, Math.round(sy / n)],
    }
  }
  return { contorno: trazo(nivel(cuerpo, nx, ny, aMundo), 0.16), zonas }
}

function desenfoca(m: Float32Array, nx: number, ny: number): Float32Array {
  const pesos = [0.06, 0.24, 0.4, 0.24, 0.06]
  const a = new Float32Array(m.length)
  const b = new Float32Array(m.length)
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      let s = 0
      for (let k = -2; k <= 2; k++) s += pesos[k + 2]! * (m[j * nx + Math.min(nx - 1, Math.max(0, i + k))] ?? 0)
      a[j * nx + i] = s
    }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      let s = 0
      for (let k = -2; k <= 2; k++) s += pesos[k + 2]! * (a[Math.min(ny - 1, Math.max(0, j + k)) * nx + i] ?? 0)
      b[j * nx + i] = s
    }
  return b
}
