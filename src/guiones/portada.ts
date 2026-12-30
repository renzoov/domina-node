// Portada: el patio de trenes, las tarjetas, el 2009 y el servidor de prueba (este último, en editor.ts).
import { $, $$, lienzo, Modelo } from './lienzo.js';
import { dibujos } from './trenes.js';
import { lee } from './progreso';
const M = new Modelo(6); for (let i = 0; i < 160; i++) M.paso(.05); M.hechas = 0; let u = 0;
const cuenta = () => { $('#n1').textContent = M.cola.length + M.lista.length; $('#n2').textContent = M.de('espera').length; $('#n3').textContent = M.hechas; $('#lee').textContent = M.frase; };
lienzo($('#esc'), (x: CanvasRenderingContext2D, w: number, h: number, t: number, dt: number) => { M.paso(dt); dibujos.escena(x, w, h, t, dt, M); if (t - u > .35) { u = t; cuenta(); } }); cuenta();
$('#mas').onclick = () => { for (let i = 0; i < 5; i++) M.entra(); cuenta(); }; $('#blo').onclick = () => { M.bloquea(); cuenta(); };
$$('.tar canvas').forEach((c: HTMLElement) => lienzo(c, (x: CanvasRenderingContext2D, w: number, h: number, t: number) => dibujos.mini(x, w, h, t, Number(c.dataset.i))));
lienzo($('#anio'), dibujos.anio);
const { ultima } = lee(), a = $('#empieza') as HTMLAnchorElement; if (ultima) { a.href = ultima; a.textContent = 'Seguir donde lo dejaste'; }
