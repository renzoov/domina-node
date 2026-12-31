// El .zip de un proyecto: lo que hay en proyectos/comun y proyectos/<slug>/base más un LEEME.md, dentro de una carpeta con su nombre.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { PROYECTOS } from '../../datos/proyectos';
import { descargable, notaBase } from '../../util/descargables';
import { zip } from '../../util/zip';
export const getStaticPaths = async () => (await getCollection('proyectos')).flatMap((guia) => [{ params: { slug: guia.id }, props: { guia, ts: false } }, ...(guia.data.ts ? [{ params: { slug: `${guia.id}-typescript` }, props: { guia, ts: true } }] : [])]);
export const GET: APIRoute = ({ params, props, site }) => {
  const carpeta = params.slug!, slug = props.guia.id as string, d = props.guia.data as { probar: string; instala: boolean; pasos: { titulo: string; haz: string[] }[] }, p = PROYECTOS.find((x) => x.slug === slug)!;
  const nota = notaBase(JSON.parse(descargable(slug).base['package.json']).dependencies ?? {});
  const leeme = `# ${p.titulo.replaceAll('`', '')}\n\n${p.resumen}\n\nLa guía, con pistas y soluciones: ${new URL(`/proyectos/${slug}`, site)}\n\n## Para empezar\n\nNecesitas Node 24 o uno más nuevo.${d.instala ? '' : ' No hay que instalar nada más.'}\n\n\`\`\`\n${d.instala ? 'npm install\n' : ''}${d.probar}\n\`\`\`\n${nota && `\n${nota}\n`}\n## Los pasos\n\n${d.pasos.map((x, i) => `### ${i + 1}. ${x.titulo}\n\n${x.haz.map((h) => `- ${h}`).join('\n')}\n\nSe comprueba con \`npm run paso ${i + 1}\`.\n`).join('\n')}\nCon \`npm run paso\` se comprueban todos.\n`;
  const cosas = descargable(slug), enTs = `# ${p.titulo.replaceAll('`', '')}, en TypeScript\n\n${p.resumen}\n\nEs el proyecto con todos sus pasos resueltos. La guía cuenta qué cambia respecto a JavaScript: ${new URL(`/proyectos/${slug}#typescript`, site)}\n\n## Para empezar\n\nNecesitas Node 24 o uno más nuevo. Ejecuta los archivos \`.ts\` directamente: no hay que compilar nada.\n\n\`\`\`\nnpm install\n${d.probar}\n\`\`\`\n${nota && `\n${nota}\n`}\n## Las comprobaciones\n\n- \`npm run paso\`: las mismas que en JavaScript.\n- \`npm run tipos\`: revisa los tipos. Si no dice nada, están bien.\n- \`npm run paso reto\`: «Ahora tú solo» está sin hacer. Es tuyo.\n`;
  return new Response(new Uint8Array(zip(Object.entries({ ...(props.ts ? cosas.ts! : cosas.base), 'LEEME.md': props.ts ? enTs : leeme }).map(([f, t]) => [`${carpeta}/${f}`, Buffer.from(t, 'utf8')]))), { headers: { 'content-type': 'application/zip' } });
};
