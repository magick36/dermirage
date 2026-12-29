import { existsSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { SITIO } from './src/config.ts'
import es from './src/i18n/es.json' with { type: 'json' }

/**
 * GitHub Pages sirve la web en /nombre-del-repositorio/ y un dominio propio, en /.
 * La publicación lo dice con BASE_PATH; en el portátil es siempre /.
 */
const ruta = process.env.BASE_PATH || '/'
const base = ruta.endsWith('/') ? ruta : `${ruta}/`

/** Qué paquete hay en public/: el real, el de ejemplo o ninguno. */
const paquete = () => ['data', 'data-ejemplo'].find((c) => existsSync(resolve('public', c, 'catalogo.json'))) ?? null

/** Solo en la web publicada: el navegador bloquea cualquier llamada a otro servidor. */
const SOLO_ESTA_WEB = [
  "default-src 'self'",
  "img-src 'self' data: blob:",
  "style-src 'self' 'unsafe-inline'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

function sitio(): Plugin {
  let publica = false
  let salida = 'dist'
  return {
    name: 'sitio',
    configResolved(c) {
      publica = c.command === 'build'
      salida = resolve(c.root, c.build.outDir)
    },
    configureServer(servidor) {
      servidor.middlewares.use(`${base}__paquete`, (_, res) => {
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(JSON.stringify(paquete()))
      })
    },
    transformIndexHtml(html, { bundle }) {
      const fuentes = Object.keys(bundle ?? {}).filter((f) => /-latin-[\w-]+\.woff2$/.test(f) && !f.includes('latin-ext'))
      return {
        html: html
          .replaceAll('%TITULO%', es.sitio.titulo.replaceAll('{nombre}', SITIO.nombre))
          .replaceAll('%DESCRIPCION%', es.sitio.descripcion.replaceAll('{nombre}', SITIO.nombre))
          .replaceAll('%AUTOR%', SITIO.autor),
        tags: [
          ...(publica
            ? [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: SOLO_ESTA_WEB }, injectTo: 'head-prepend' as const }]
            : []),
          ...fuentes.map((f) => ({
            tag: 'link',
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: base + f, crossorigin: '' },
            injectTo: 'head' as const,
          })),
        ],
      }
    },
    /** El paquete de ejemplo no se publica nunca, aunque esté en el portátil. */
    closeBundle() {
      if (publica) rmSync(resolve(salida, 'data-ejemplo'), { recursive: true, force: true })
    },
  }
}

export default defineConfig({
  base,
  // Un fichero que no existe da 404 en vez de devolver la portada.
  appType: 'mpa',
  plugins: [react(), tailwindcss(), sitio()],
  build: { target: 'es2023', assetsInlineLimit: 0 },
  test: { include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'] },
})
