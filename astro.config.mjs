// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://domina-node.pages.dev',
  devToolbar: { enabled: false },
  // Un archivo por página: Cloudflare Pages lo sirve sin redirigir a la versión con barra final
  build: { format: 'file' },
  trailingSlash: 'never',
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  vite: { server: { watch: { ignored: ['**/docs/**', '**/motor/**'] } } },
});
