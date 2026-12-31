// Envía el boletín y pregunta cada medio segundo cómo va. El progreso funciona a partir del paso 6.
const $ = (q) => document.querySelector(q);
let envio;

function pinta({ total, enviados, fallidos, pendientes }) {
  $('#hechos').textContent = enviados;
  $('#total').textContent = total;
  for (const [k, v] of Object.entries({ enviados, fallidos, pendientes })) $(`#${k}`).textContent = v;
  $('#b-enviados').style.width = `${(enviados * 100) / total}%`;
  $('#b-fallidos').style.width = `${(fallidos * 100) / total}%`;
  $('#otra').hidden = pendientes > 0 || fallidos === 0;
}

async function sigue() {
  for (;;) {
    const r = await fetch(`/boletines/${envio}`);
    if (!r.ok) return;
    const p = await r.json();
    pinta(p);
    if (!p.pendientes) { $('#dice').textContent = p.fallidos ? 'Terminado, con fallos.' : 'Terminado.'; return; }
    await new Promise((si) => setTimeout(si, 500));
  }
}

$('form').onsubmit = async (e) => {
  e.preventDefault();
  const { asunto, texto, cuantas } = Object.fromEntries(new FormData(e.target)), t = performance.now();
  const para = Array.from({ length: +cuantas }, (_, i) => `persona${i + 1}@ejemplo.com`);
  const r = await fetch('/boletines', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ asunto, texto, para }) });
  const d = await r.json();
  if (!r.ok) { $('#dice').textContent = d.error; return; }
  envio = d.envio;
  $('#dice').textContent = `Apuntados en ${Math.round(performance.now() - t)} ms. Ya puedes cerrar la página.`;
  pinta({ total: d.correos, enviados: 0, fallidos: 0, pendientes: d.correos });
  sigue();
};

$('#otra').onclick = async () => { await fetch(`/boletines/${envio}/reintentar`, { method: 'POST' }); $('#dice').textContent = 'Otra vez…'; sigue(); };
