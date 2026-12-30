/** Programa que envía una petición al servidor de la lección y enseña la respuesta */
export function cartero(principal, pide) {
  const [, metodo, ruta, cuerpo] = pide.match(/^(\w+) (\S+)(?: ([\s\S]*))?$/);
  return `import { setTimeout as espera } from 'node:timers/promises';\nawait import('./${principal}');\nawait espera(30);\nconst r = await fetch('http://localhost:3000${ruta}', { method: '${metodo}'${cuerpo ? `, headers: { 'content-type': 'application/${/^\s*[[{]/.test(cuerpo) || !/=/.test(cuerpo) ? 'json' : 'x-www-form-urlencoded'}' }, body: ${JSON.stringify(cuerpo)}` : ''}, redirect: 'manual' });\nconst texto = await r.text();\nconsole.log('@@' + JSON.stringify({ estado: r.status, nombre: r.statusText, tipo: r.headers.get('content-type'), lugar: r.headers.get('location'), texto }));\nawait espera(20);\nprocess.exit();\n`;
}
