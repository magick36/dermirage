# Dermirage

**La web:** https://magick36.github.io/dermirage/

Web educativa, en castellano y en inglés, que enseña las imágenes de dermatoscopia que generó el modelo de un Trabajo de Fin de Grado (Ingeniería Informática, Universitat de Barcelona) junto a las reales, y en qué zonas del cuerpo falla más un clasificador.

**No es consejo médico.** Es una web educativa, no una herramienta médica: no se puede subir una foto ni obtener un diagnóstico. Si te preocupa una lesión, consulta a un dermatólogo.

*Educational site for a bachelor's thesis on synthetic dermoscopy images. It is not a medical tool, and nothing here is medical advice.*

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

## Licencias

El código y las imágenes tienen licencias distintas. **Las imágenes, reales y sintéticas, son solo para uso no comercial.**

| Qué | Licencia |
|---|---|
| **Imágenes reales**: del conjunto HAM10000, reducidas a miniaturas de 128 y 256 px | [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/): solo uso no comercial, y citando el trabajo original |
| **Imágenes sintéticas**: generadas con [Stable Diffusion v1-4](https://huggingface.co/CompVis/stable-diffusion-v1-4) y una LoRA entrenada con HAM10000 | [CreativeML OpenRAIL-M](https://huggingface.co/spaces/CompVis/stable-diffusion-license), con sus restricciones de uso; por la LoRA, también solo uso no comercial |
| **Código** | [MIT](#licencia-mit-del-código) |
| **Letras**: Commissioner y Faculty Glyphic | SIL Open Font License 1.1 (`src/fuentes/OFL.txt`) |

En `public/data/`, el campo `tipo` de cada `lote.json` dice si sus imágenes son reales o sintéticas. Las de `public/data/series/` son todas sintéticas.

**Cita de HAM10000:** Tschandl, P., Rosendahl, C. y Kittler, H. (2018). *The HAM10000 dataset, a large collection of multi-source dermatoscopic images of common pigmented skin lesions*. Scientific Data, 5, 180161. [doi:10.1038/sdata.2018.161](https://doi.org/10.1038/sdata.2018.161). Los datos originales: [doi:10.7910/DVN/DBW86T](https://doi.org/10.7910/DVN/DBW86T).

*Licences: the real images come from HAM10000 (CC BY-NC 4.0, non-commercial use only; please cite Tschandl et al., 2018). The synthetic images were generated with Stable Diffusion v1-4 (CreativeML OpenRAIL-M) and a LoRA trained on HAM10000, so they are also for non-commercial use only. The code is MIT.*

### Licencia MIT del código

Vale para el código. No cubre las imágenes ni los datos de `public/data/`, ni las letras de `src/fuentes/`.

```text
MIT License

Copyright (c) 2026 Magí Carrascal

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
