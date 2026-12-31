# Publicar la web y llevarla a Google

La web está en [domina-node.pages.dev](https://domina-node.pages.dev), en Cloudflare Pages, conectada a `renzoov/domina-node`. Cada subida a `main` publica.

## 1. Antes de subir

```bash
npm run build
npm run enlaces    # enlaces, anclas y fichas viejas
npm run apoyo      # las páginas de apoyo, en un navegador
npm run google     # títulos, descripciones, datos, verificación y mapa del sitio
```

## 2. Cloudflare Pages

| Campo | Valor |
|---|---|
| Rama de producción | `main` |
| Framework preset | Ninguno |
| Build command | `npm run build` |
| Build output directory | `dist` |

La versión de Node sale de `.node-version`.

Después de publicar, comprueba la portada, una lección, una dirección inventada (tiene que salir «Vía sin salida») y [/sitemap.xml](https://domina-node.pages.dev/sitemap.xml).

Si cambia la dirección, cámbiala en `astro.config.mjs` (`site`), `src/datos/sitio.ts`, `public/robots.txt`, `herramientas/google.mjs` y el README.

## 3. Google Search Console

1. Entra en [search.google.com/search-console](https://search.google.com/search-console) y añade una propiedad de tipo **Prefijo de la URL**: `https://domina-node.pages.dev`. La de tipo «Dominio» no sirve, porque `pages.dev` no es tuyo.
2. Elige **Etiqueta HTML** y compara su `content="…"` con `GOOGLE`, en `src/datos/sitio.ts`. Si es otro, cámbialo ahí y vuelve a publicar.
3. Con la web nueva en línea, pulsa **Verificar**. Deja la etiqueta puesta: Google la vuelve a mirar.
4. En **Sitemaps**, escribe `sitemap.xml` y envíalo.
5. En **Inspección de URLs**, pega la portada y pide su indexación. Haz lo mismo con:
   - `https://domina-node.pages.dev/node-js-a-fondo`
   - `https://domina-node.pages.dev/express-y-sus-alternativas`
   - `https://domina-node.pages.dev/datos-y-orm`
   - `https://domina-node.pages.dev/node-en-produccion`
   - `https://domina-node.pages.dev/proyectos`
   - `https://domina-node.pages.dev/errores`

   El resto lo encuentra por los enlaces y el mapa.

Aparecer tarda entre unos días y varias semanas, y no es seguro que Google guarde todas las páginas. Lo que más ayuda es que otras webs la enlacen: las hermanas, tu perfil y el repositorio de GitHub.

Para Bing, en [bing.com/webmasters](https://www.bing.com/webmasters) se puede importar lo hecho en Google.

## Qué lleva ya cada página

- Título y descripción propios, dirección principal (`canonical`), imagen para compartir y la etiqueta de verificación.
- Datos de schema.org: la portada es un `WebSite`; cada línea, un `Course`; cada lección y cada proyecto, un `LearningResource`; cada error, un `TechArticle`. Todas menos la portada llevan su camino desde el inicio.
- `robots.txt` y `sitemap.xml`. Las lecciones, los proyectos y los errores nuevos entran solos en el mapa; una página de apoyo se añade en `src/pages/sitemap.xml.ts`.
- No salen en Google, a propósito: la 404, el buscador y las fichas en versión web.
- El mapa no lleva fechas de cambio: Google solo les hace caso si son exactas, y al construir no se conocen.
