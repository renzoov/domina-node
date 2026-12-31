export const SITIO = 'https://domina-node.pages.dev';
export const REPO = 'https://github.com/renzoov/domina-node';
export const PERFIL = 'https://github.com/renzoov';
/** Código de verificación de Google Search Console: lo que va en `content` de su etiqueta HTML. Pasos en docs/publicar.md */
export const GOOGLE = 'McwpwESwYo4q7OFdGEw4CE0jT2RRsDECF_Nkye1Trrs';
export const DESCRIPCION = 'Node.js a fondo, en español y gratis: el event loop, archivos, streams, HTTP, Express, bases de datos, seguridad y despliegue, con código que se ejecuta en la página.';

/** Abre el formulario «Error en una lección» con la página y el título ya puestos («pagina» es el id del campo en .github/ISSUE_TEMPLATE). */
export const reportarLeccion = (ruta: string, titulo: string) => `${REPO}/issues/new?${new URLSearchParams({ template: '1-error-leccion.yml', title: `[Lección] ${titulo}: `, pagina: `${SITIO}${ruta}` })}`;
