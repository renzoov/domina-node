// La agenda de la clínica. Ya está hecha: solo habla con tu API, y enseña lo que le contestas.
const $ = (que) => document.querySelector(que);
// Crea un elemento: h('p', { className: 'nota' }, 'Hola')
const h = (etiqueta, datos = {}, ...dentro) => {
  const x = Object.assign(document.createElement(etiqueta), datos);
  x.append(...dentro.filter((y) => y != null && y !== false));
  return x;
};
// Habla con tu API. Si responde mal, lanza un error con lo que dijo
async function pide(ruta, metodo = 'GET', cuerpo, cabeceras = {}) {
  const r = await fetch(ruta, {
    method: metodo, headers: { ...(cuerpo && { 'Content-Type': 'application/json' }), ...cabeceras },
    body: cuerpo && JSON.stringify(cuerpo),
  });
  if (r.status === 204) return null;
  const datos = await r.json().catch(() => null), dice = datos?.error?.mensaje ?? datos?.error;
  if (r.ok && datos !== null) return datos;
  // Sin JSON, o con un 501, es que esa parte todavía no está escrita
  const falta = r.status === 501 || datos === null;
  throw Object.assign(new Error([dice ?? 'Esta parte todavía no está escrita'].flat().join('. ')), { falta });
}
let reloj;
function avisa(texto, mal = false) {
  $('#aviso').replaceChildren(h('p', { className: mal ? 'mal' : '' }, texto));
  clearTimeout(reloj);
  reloj = setTimeout(() => $('#aviso').replaceChildren(), 6000);
}
// Hace algo que cambia datos, y enseña el error si lo hay
const intenta = async (hacer) => {
  try { return await hacer(); } catch (error) { avisa(error.message, true); }
};
const vacio = (error) => h('p', { className: error.falta ? 'falta' : 'nada' }, error.message);

const HORAS = Array.from({ length: 10 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
const ESTADOS = { pedida: 'Pedida', hecha: 'Hecha', falta: 'No vino' }, FICHA = $('#ficha'), dia = () => $('#dia').value;
let gente = { medicos: [], pacientes: [] };

async function agenda() {
  const fecha = new Date(`${dia()}T00:00:00Z`);
  $('#titulo').textContent = fecha.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  try {
    gente = await pide('/nombres');
    const citas = await pide(`/agenda?dia=${dia()}`);
    const tabla = h('div', { className: 'tabla' }, h('span'), ...gente.medicos.map((m) => h('div', { className: 'medico' },
      h('div', {}, h('h2', {}, m.nombre), h('small', {}, m.especialidad)), h('button', { onclick: () => enfermo(m) }, 'No viene hoy'))));
    tabla.style.setProperty('--n', gente.medicos.length);
    for (const hora of HORAS) {
      tabla.append(h('span', { className: 'hora' }, hora), ...gente.medicos.map((m) => {
        const c = citas.find((x) => x.hora === hora && x.medico === m.nombre);
        return h('div', { className: 'hueco' }, c
          ? h('button', { className: `cita ${c.estado === 'falta' ? 'falta-a' : c.estado}`, onclick: () => abre(c) }, c.paciente, h('small', {}, ESTADOS[c.estado]))
          : h('button', { className: 'libre', onclick: () => nueva(m, hora) }, 'Dar cita'));
      }));
    }
    $('#agenda').replaceChildren(tabla);
  } catch (error) { $('#agenda').replaceChildren(vacio(error)); }
}
const tabla = (titulos, filas) => h('table', {}, h('tr', {}, ...titulos.map((t) => h('th', {}, t))), ...filas.map((f) => h('tr', {}, ...f.map((x) => h('td', {}, x)))));
async function numeros() {
  $('#resumen').replaceChildren(await pide('/informes/resumen').then((l) => tabla(['Médico', 'Mes', 'Citas', 'Hechas', 'No vino'], l.map((f) => [f.medico, f.mes, f.total, f.hechas, f.faltaron]))).catch(vacio));
  $('#faltas').replaceChildren(await pide('/informes/faltas').then((l) => (l.length ? tabla(['Paciente', 'Veces'], l.map((f) => [f.nombre, f.faltas])) : h('p', {}, 'Nadie, por ahora.'))).catch(vacio));
}
const todo = () => Promise.all([agenda(), numeros()]);
const cierra = () => h('button', { type: 'button', onclick: () => FICHA.close() }, 'Cerrar');

function nueva(medico, hora) {
  const guarda = (e) => {
    e.preventDefault();
    const { paciente, motivo } = Object.fromEntries(new FormData(e.target));
    intenta(async () => {
      await pide('/citas', 'POST', { medicoId: medico.id, pacienteId: Number(paciente), dia: dia(), hora, motivo });
      FICHA.close();
      avisa(`Cita con ${medico.nombre} a las ${hora}`);
    }).then(todo);
  };
  FICHA.replaceChildren(h('h2', {}, `${hora}, ${medico.nombre}`), h('form', { onsubmit: guarda },
    h('label', {}, 'Paciente', h('select', { name: 'paciente' }, ...gente.pacientes.map((p) => h('option', { value: p.id }, p.nombre)))),
    h('label', {}, 'Motivo', h('input', { name: 'motivo' })),
    h('div', { className: 'botones' }, h('button', { className: 'si' }, 'Dar cita'), cierra())));
  FICHA.showModal();
}
async function abre(c) {
  const historia = await pide(`/citas/${c.id}/historia`).then((l) => h('ol', { className: 'historia' }, ...l.map((t) => h('li', {}, t)))).catch(vacio);
  const pasa = (estado) => intenta(async () => {
    await pide(`/citas/${c.id}/estado`, 'PUT', { estado });
    FICHA.close();
  }).then(todo);
  FICHA.replaceChildren(h('h2', {}, c.paciente), h('span', {}, `${c.hora}, ${c.medico}`),
    h('div', { className: 'botones' }, h('button', { className: 'si', onclick: () => pasa('hecha') }, 'Hecha'),
      h('button', { onclick: () => pasa('falta') }, 'No vino'), h('button', { onclick: () => pasa('cancelada') }, 'Cancelar la cita')),
    historia, h('div', { className: 'botones' }, cierra()));
  FICHA.showModal();
}
const enfermo = (m) => intenta(async () => {
  const { avisar } = await pide(`/medicos/${m.id}/enfermo?dia=${dia()}`, 'POST');
  avisa(avisar.length ? `Citas canceladas. Avisa a ${avisar.join(', ')}` : 'No tenía citas pendientes');
}).then(todo);
const mueve = (n) => {
  $('#dia').value = new Date(Date.parse(dia()) + n * 86_400_000).toISOString().slice(0, 10);
  agenda();
};
$('#dia').value = new URLSearchParams(location.search).get('dia') ?? '2030-03-11';
$('#dia').onchange = agenda;
$('#antes').onclick = () => mueve(-1);
$('#luego').onclick = () => mueve(1);
await todo();
