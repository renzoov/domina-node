// @ts-check
import { defineConfig } from 'astro/config';

// Las letras de Fontsource vienen con «swap»: primero se ve otra letra y después cambia. Con «block», el texto espera a la suya.
// Unbounded repite el espacio en cada alfabeto, y por él se descargaban cuatro archivos que no se usan: se quita.
const letras = { name: 'letras-sin-parpadeo', enforce: /** @type {const} */ ('pre'), transform: (/** @type {string} */ code, /** @type {string} */ id) => (/@fontsource[^?]*\.css/.test(id) ? code.replaceAll('font-display: swap', 'font-display: block').replace(/(unicode-range:\s*)U\+20,\s*U\+A0,\s*/gi, '$1') : undefined) };

export default defineConfig({
  site: 'https://domina-node.pages.dev',
  devToolbar: { enabled: false },
  // Un archivo por página: Cloudflare Pages lo sirve sin redirigir a la versión con barra final
  build: { format: 'file' },
  trailingSlash: 'never',
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  vite: { plugins: [letras], server: { watch: { ignored: ['**/docs/**', '**/motor/**'] } } },
});
