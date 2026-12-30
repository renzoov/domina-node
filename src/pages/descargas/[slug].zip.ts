// El .zip de un proyecto: lo que hay en proyectos/comun y proyectos/<slug>/base más un LEEME.md, dentro de una carpeta con su nombre.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { PROYECTOS } from '../../datos/proyectos';
import { descargable, notaBase } from '../../util/descargables';
import { zip } from '../../util/zip';
export const getStaticPaths = async () => (await getCollection('proyectos')).map((guia) => ({ params: { slug: guia.id }, props: { guia } }));
export const GET: APIRoute = ({ params, props, site }) => {
  const slug = params.slug!, d = props.guia.data as { probar: string; instala: boolean; pasos: { titulo: string; haz: string[] }[] }, p = PROYECTOS.find((x) => x.slug === slug)!;
  const nota = notaBase(JSON.parse(descargable(slug).base['package.json']).dependencies ?? {});
  const leeme = `# ${p.titulo.replaceAll('`', '')}\n\n${p.resumen}\n\nLa guía, con pistas y soluciones: ${new URL(`/proyectos/${slug}`, site)}\n\n## Para empezar\n\nNecesitas Node 24 o uno más nuevo.${d.instala ? '' : ' No hay que instalar nada más.'}\n\n\`\`\`\n${d.instala ? 'npm install\n' : ''}${d.probar}\n\`\`\`\n${nota && `\n${nota}\n`}\n## Los pasos\n\n${d.pasos.map((x, i) => `### ${i + 1}. ${x.titulo}\n\n${x.haz.map((h) => `- ${h}`).join('\n')}\n\nSe comprueba con \`npm run paso ${i + 1}\`.\n`).join('\n')}\nCon \`npm run paso\` se comprueban todos.\n`;
  return new Response(new Uint8Array(zip(Object.entries({ ...descargable(slug).base, 'LEEME.md': leeme }).map(([f, t]) => [`${slug}/${f}`, Buffer.from(t, 'utf8')]))), { headers: { 'content-type': 'application/zip' } });
};
