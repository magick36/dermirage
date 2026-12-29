# Dermirage

**La web:** https://magick36.github.io/dermirage/

Web educativa, en castellano y en inglés, que enseña las imágenes de dermatoscopia que generó el modelo de un Trabajo de Fin de Grado (Ingeniería Informática, Universitat de Barcelona) junto a las reales, y en qué zonas del cuerpo falla más un clasificador.

**No es una herramienta médica.** No se puede subir una foto ni obtener un diagnóstico. Si te preocupa una lesión, consulta a un dermatólogo.

*Educational site for a bachelor's thesis on synthetic dermoscopy images. It is not a medical tool.*

## Ponerla en marcha

Hace falta [Node.js](https://nodejs.org) 22 o posterior.

```bash
npm install
npm run datos:ejemplo   # solo si todavía no hay datos en public/data/
npm run dev             # abre http://localhost:5173
```

| Orden | Qué hace |
|---|---|
| `npm run dev` | La web en el ordenador, con recarga al guardar |
| `npm run datos:importar -- "ruta del zip"` | Cambia los datos de `public/data/` por los de un paquete nuevo, si está bien |
| `npm run datos:validar` | Comprueba que el paquete de `public/data/` cumple el formato |
| `npm run datos:ejemplo` | Crea un paquete falso en `public/data-ejemplo/` (nunca se publica) |
| `npm test` · `npm run lint` · `npm run tipos` | Pruebas, estilo y tipos |
| `npm run build` | Construye la web en `dist/` |
| `npm run silueta:generar` | Vuelve a dibujar el cuerpo y sus vasos |

## Cómo está hecha

- **Estática**: Vite, React, TypeScript y Tailwind CSS. Sin servidor, sin cookies, sin analítica y sin llamadas a otros servidores.
- **Publicación**: cada subida a `main` se comprueba y se publica en GitHub Pages (`.github/workflows/publicar.yml`).
- **Los datos mandan**: todo sale de `public/data/catalogo.json` y sus lotes. Para añadir imágenes se cambia el paquete, no el código.
- **La silueta** es código: `scripts/silueta/` hace crecer los vasos con «colonización del espacio», y `src/silueta/` los pinta con WebGL. La parte roja de cada zona es proporcional a lo que acierta el clasificador ahí.
- **Los textos** están en `src/i18n/es.json` y `src/i18n/en.json`. El nombre de la web y los enlaces, en `src/config.ts`.

## Licencias de lo que usa

- Imágenes reales: HAM10000, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Tschandl, Rosendahl y Kittler (2018), [doi:10.7910/DVN/DBW86T](https://doi.org/10.7910/DVN/DBW86T).
- Generador: Stable Diffusion v1-4, CreativeML OpenRAIL-M, ajustado con HAM10000 y solo para uso no comercial.
- Letras: Commissioner y Faculty Glyphic, SIL Open Font License 1.1 (`src/fuentes/OFL.txt`).
