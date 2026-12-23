'use strict';
// ---- "No puedo comer": oculta recetas y avisa cuando un plato lleva algo de la lista
// Palabras que abarcan varios alimentos (ya en singular y sin acentos)
const GRUPO = {
  cerdo: ['cerdo', 'puerco', 'cochinita', 'longaniza', 'chorizo', 'tocino', 'jamon', 'mortadela', 'salchicha', 'manteca'],
  marisco: ['camaron', 'pulpo', 'calamar', 'jaiba', 'caracol', 'marisco', 'ostion', 'almeja', 'mejillon', 'langosta', 'surimi'],
  pescado: ['pescado', 'tilapia', 'salmon', 'mero', 'huachinango', 'pargo', 'robalo', 'lisa', 'sierra', 'cazon', 'bacalao', 'trucha', 'atun', 'sardina', 'lenguado', 'surimi'],
  lacteo: ['lacteo', 'leche', 'queso', 'yogur', 'requeson', 'mantequilla', 'panela', 'cottage', 'helado', 'flan', 'kefir', 'ricotta', 'mozzarella', 'parmesano', 'cajeta', 'ranch', 'avellana con cacao'],
  huevo: ['huevo', 'clara', 'omelet', 'omelette', 'mayonesa', 'flan'],
  'fruto seco': ['fruto seco', 'nuez', 'almendra', 'pistache', 'cacahuate', 'avellana', 'pinon'], jitomate: ['tomate'], mani: ['cacahuate']
};
GRUPO.puerco = GRUPO.cerdo;
// Trigo y otros cereales con gluten; ante la duda, bloquea de más
GRUPO.trigo = GRUPO.gluten = ['trigo', 'gluten', 'pan', 'bolillo', 'torta', 'tortilla de harina', 'tortilla integral', 'pasta cocida', 'pasta integral', 'espagueti', 'granola', 'galleta', 'ramen', 'dona', 'cuernito', 'pastel', 'panque', 'pizza', 'hamburguesa sencilla', 'empanizado', 'cuscu', 'semola', 'centeno', 'cebada', 'cerveza', 'salsa de soya', 'teriyaki', 'quesadilla de restaurante', 'burrito de frijol con queso'];
// La mezcla de frutos secos puede traer cualquiera de ellos
for (const x of ['nuez', 'almendra', 'pistache', 'cacahuate', 'avellana', 'mani']) GRUPO[x] = [...(GRUPO[x] || [x]), 'mezcla de fruto seco'];
const raiz = w => w.replace(/ces$/, 'z').replace(/([rnldj])es$/, '$1').replace(/([aeiou])s$/, '$1');
const palabras = s => (plano(s).match(/[a-z0-9]+/g) || []).map(raiz);
const clavesDe = termino => { const t = palabras(termino).join(' '); return (GRUPO[t] || [t]).map(x => x.split(' ')); };
// Busca la palabra completa; ignora "sin mantequilla"
function menciona(texto, claves) {
  const p = palabras(texto);
  return claves.some(c => p.some((_, i) => p[i - 1] !== 'sin' && !(c[0] === 'nuez' && p[i + 1] === 'moscada') && c.every((w, j) => p[i + j] === w)));
}
// La leche de coco o la bebida de soya no son lácteos, aunque estén en esa categoría
const VEGETAL = /(bebida|leche|crema) de (coco|soya|almendras?|avena|arroz)/i;
function lleva(texto, cat, t) {
  const c = clavesDe(t);
  if (c.some(k => k[0] === 'leche') && VEGETAL.test(texto)) { texto = texto.replace(new RegExp(VEGETAL, 'gi'), ' . '); cat = ''; }
  return menciona(texto + ' . ' + cat, c);
}
let memoria = new Map();
const limpiaMemoria = () => { memoria = new Map(); };
const evitaAlimento = n => { const a = buscarA(n); return E.evitar.filter(t => lleva(n, a ? a.c : '', t)); };
// Términos de la lista que aparecen en los ingredientes, el nombre o los pasos
function evitaReceta(r) {
  if (!E.evitar.length) return [];
  if (!memoria.has(r)) memoria.set(r, E.evitar.filter(t => r.i.some(x => evitaAlimento(x[0]).includes(t)) || lleva(r.n + ' . ' + (r.h || []).join(' . '), '', t)));
  return memoria.get(r);
}
const recetasOk = () => recetas().filter(r => !evitaReceta(r).length);
const evitaPlato = ings => [...new Set(ings.flatMap(x => evitaAlimento(x[0])))];
// Quita de "Prueba con: papaya / melón" lo que no se puede comer
const sustitutosOk = s => String(s || '').split(' / ').filter(x => !E.evitar.some(t => lleva(x, '', t))).join(' / ');
const lista = a => a.map(x => x.toLowerCase()).join(', ');

function verEvitar() {
  limpiar();
  const comunes = ['Papaya', 'Atún', 'Toronja', 'Cerdo', 'Pescado', 'Mariscos', 'Lácteos', 'Huevo', 'Trigo', 'Cacahuate', 'Nuez'].filter(x => !E.evitar.some(y => palabras(y).join(' ') === palabras(x).join(' ')));
  const ocultas = t => recetas().filter(r => evitaReceta(r).includes(t)).length;
  vista.innerHTML = `<h1>No puedo comer</h1><p>Las recetas con estos ingredientes no aparecen en Recetas ni en el menú automático, y te aviso si un plato los lleva.</p>
  ${E.evitar.map((t, i) => { const n = ocultas(t); return `<div class="fila"><div>${esc(t)}<br><small class="nota">${n === 1 ? '1 receta oculta' : n + ' recetas ocultas'}</small></div><button class="q liso" data-x="${i}" aria-label="Quitar ${esc(t)}">Quitar</button></div>`; }).join('') || '<p class="nota">Tu lista está vacía.</p>'}
  <label for="ev">Agregar un ingrediente</label><div style="display:flex;gap:8px"><input id="ev" style="flex:1;min-width:0" maxlength="40" placeholder="Por ejemplo: piña"><button id="evOk" style="flex:none">Agregar</button></div>
  ${comunes.length ? `<label>Agregar con un toque</label><div class="acc" id="com" style="margin-top:4px">${comunes.map(c => `<button data-t="${c}">${c}</button>`).join('')}</div>` : ''}
  <div class="ali"><p><b>Si es una alergia,</b> revisa siempre las etiquetas: la app no sabe qué traen por dentro el pan, las salsas u otros productos.</p></div>`;
  const pon = v => {
    const t = v.trim(); if (!palabras(t).length) return aviso('Escribe un ingrediente.');
    const k = palabras(t).join(' '); if (E.evitar.some(y => palabras(y).join(' ') === k)) return aviso('Ya está en tu lista.');
    const c = clavesDe(t), hay = alimentos().some(a => menciona(a.n + ' . ' + a.c, c)) || recetas().some(r => menciona(r.n + ' . ' + (r.h || []).join(' . '), c));
    if (!hay && !GRUPO[k] && k !== 'toronja') return aviso(`No encontré «${t}» en alimentos ni recetas. Revisa cómo está escrito.`);
    E.evitar.push(t[0].toUpperCase() + t.slice(1)); limpiaMemoria(); if (guardar('evitar')) { verEvitar(); aviso('Agregado a tu lista'); }
  };
  $('#evOk').onclick = () => pon($('#ev').value); $('#ev').onkeydown = e => { if (e.key === 'Enter') pon(e.target.value); };
  if ($('#com')) $('#com').onclick = e => { if (e.target.dataset.t) pon(e.target.dataset.t); };
  vista.onclick = e => { const i = e.target.dataset.x; if (i === undefined) return; const q = E.evitar.splice(i, 1)[0]; limpiaMemoria(); guardar('evitar'); verEvitar(); aviso('Se quitó ' + q, () => { E.evitar.splice(i, 0, q); limpiaMemoria(); guardar('evitar'); ir('evitar'); }); };
}
