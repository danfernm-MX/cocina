'use strict';
const $ = s => document.querySelector(s), vista = $('#vista');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plano = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const num = (x, d = 0) => Number(x || 0).toLocaleString('es-MX', { maximumFractionDigits: d });
const leerNum = s => { const n = parseFloat(String(s).replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0; };
const fechaISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hoy = () => fechaISO(new Date());

// ---- Datos guardados solo en el teléfono
function leer(k, def) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? def; } catch { return def; } }
const E = {
  ajuste: { ...AJUSTE_BASE, ...leer('ajuste', {}) }, plato: leer('plato', null) || { n: '', i: [] },
  diario: leer('diario', {}), propios: leer('propios', []), misRecetas: leer('misRecetas', []), plan: leer('plan', null), evitar: leer('evitar', []), lista: { ok: {}, extra: [], ...leer('lista', {}) }
};
function guardar(k) { try { localStorage.setItem(k, JSON.stringify(E[k])); return true; } catch { aviso('No se pudo guardar: revisa el espacio del teléfono.'); return false; } }

let indice;
const alimentos = () => [...E.propios, ...DATOS.alimentos];
const recetas = () => [...E.misRecetas, ...DATOS.recetas];
function reindexar() { if (typeof limpiaMemoria === 'function') limpiaMemoria(); indice = new Map(alimentos().map(a => [a.n, a])); }
reindexar();
const buscarA = n => indice.get(n);
const L = () => limites(E.ajuste);
const consumido = (f = hoy()) => (E.diario[f] || []).reduce((t, c) => t.map((x, i) => x + (c.t[i] || 0)), Array(10).fill(0));

// ---- Piezas de pantalla
const TITULO = { VERDE: 'Buena elección', AMARILLO: 'Con cuidado', ROJO: 'Te estás pasando' };
const COLOR = { VERDE: 'Verde', AMARILLO: 'Amarillo', ROJO: 'Rojo' };
const NOMBRE = { sat: 'grasa saturada', sodio: 'sodio', azucar: 'azúcar', trans: 'grasa trans', kcal: 'energía', alcohol: 'alcohol' };
const chip = c => `<span class="chip ${c}">${COLOR[c]}</span>`;
const pct = x => Math.round(x * 100) + '%';
function motivo(c) { return c.motivos.map(m => m === 'alcohol' ? 'Contiene alcohol' : `${NOMBRE[m][0].toUpperCase() + NOMBRE[m].slice(1)}: ${pct(c.p[m])} del día`).join('. '); }

function barras(t, antes) {
  const l = L(), filas = [['Energía', 0, l.kcal, 'kcal', 0], ['Saturada', 5, l.sat, 'g', 1], ['Sodio', 8, l.sodio, 'mg', 0], ['Azúcar libre', 3, l.azucar, 'g', 0], ['Fibra', 7, l.fibra, 'g', 0]];
  return filas.map(([n, i, lim, u, d]) => {
    const a = antes ? antes[i] / lim : 0, x = t[i] / lim, tot = a + x, meta = i === 7;
    const cl = meta ? '' : tot > 1 ? 'pasa' : tot >= .8 ? 'casi' : '';
    const wa = Math.min(a, 1) * 100, wx = Math.min(x, Math.max(0, 1 - a)) * 100;
    return `<div class="nut"><span>${n}</span><div class="pista" role="img" aria-label="${n}: ${pct(tot)} ${meta ? 'de la meta' : 'del límite'} del día"><i class="${tot > 1 && !meta ? 'pasa' : 'antes'}" style="width:${wa}%"></i><i class="${cl}" style="width:${wx}%"></i></div><b>${num(t[i], d)} ${u}</b></div>`;
  }).join('');
}

function consejos(t, ings, cal) {
  const r = [], idx = { sat: 5, sodio: 8, azucar: 3, trans: 6 };
  for (const m of cal.motivos) {
    if (!(m in idx)) continue;
    const a = culpable(ings, idx[m], buscarA);
    if (a) r.push(`Lo que más ${m === 'azucar' ? 'azúcar' : NOMBRE[m]} aporta: <b>${esc(a.n)}</b>.${sustitutosOk(a.s) ? ' Prueba con: ' + esc(sustitutosOk(a.s)) + '.' : ' Reduce la cantidad.'}`);
  }
  if (cal.motivos.includes('kcal')) r.push('Es una comida con mucha energía. Sirve una porción menor.');
  if (cal.p.fibra < .25) r.push('Para subir la fibra, agrega ½ taza de frijol o lentejas, o más verdura.');
  else r.push('Tiene buena fibra, que ayuda a bajar el colesterol.');
  return r;
}
// Límites del día que se rebasan al sumar este plato a lo ya comido
function rebasa(t, antes) {
  if (!antes) return [];
  const l = L();
  return [['sat', 5, l.sat], ['sodio', 8, l.sodio], ['azucar', 3, l.azucar], ['kcal', 0, l.kcal]].filter(([, i, lim]) => antes[i] + t[i] > lim).map(([k, i, lim]) => `${NOMBRE[k]} ${pct((antes[i] + t[i]) / lim)}`);
}
function luz(t, ings, antes, evita = evitaPlato(ings)) {
  const c = calificar(t, L(), true), con = consejos(t, ings, c), pasa = rebasa(t, antes), color = evita.length ? 'ROJO' : pasa.length && c.color === 'VERDE' ? 'AMARILLO' : c.color;
  return { c, arriba: `<div class="luz ${color}"><h1>${evita.length ? 'No puedes comer esto' : pasa.length ? 'Hoy te pasarías' : TITULO[color]}</h1>${evita.length ? `<p><b>Lleva algo de tu lista: ${esc(lista(evita))}.</b></p>` : ''}${pasa.length ? `<p><b>Con lo que ya comiste: ${pasa.join(', ')} del límite.</b></p>` : ''}<p>${evita.length ? 'Por nutrientes: ' + COLOR[c.color].toLowerCase() : pasa.length ? 'Este plato solo: ' + COLOR[c.color].toLowerCase() : COLOR[c.color]}. ${motivo(c) || 'Dentro de los límites para una comida.'}</p></div>`, abajo: `<div class="ali">${con.map(x => `<p>${x}</p>`).join('')}</div>` };
}

let temporizador;
function aviso(txt, deshacer) {
  const a = $('#aviso'); a.innerHTML = `<span>${esc(txt)}</span>${deshacer ? '<button id="deshacer">Deshacer</button>' : ''}`; a.hidden = false;
  if (deshacer) $('#deshacer').onclick = () => { a.hidden = true; deshacer(); };
  clearTimeout(temporizador); temporizador = setTimeout(() => { a.hidden = true; }, 5000);
}

// ---- Navegación (el botón Atrás del teléfono funciona)
const ir = h => { if (location.hash === '#' + h) pintar(); else location.hash = h; };
function pintar() {
  const [v, ...r] = decodeURIComponent(location.hash.slice(1) || 'cocinar').split('/'), arg = r.join('/');
  const f = { cocinar: verCocinar, agregar: verAgregar, recetas: verRecetas, receta: verReceta, dia: verDia, alimentos: verAlimentos, alimento: verAlimento, nuevo: verNuevo, ajustes: verAjustes, plan: verPlan, elegir: verElegir, veces: verVeces, super: verSuper, evitar: verEvitar }[v] || verCocinar;
  f(arg); vista.scrollTop = v === 'plan' ? posPlan : v === 'veces' ? posVeces : 0;
  if (window.Pantalla) window.Pantalla.activa(v === 'cocinar' || v === 'receta' || v === 'super');
  const activa = { agregar: 'cocinar', receta: 'recetas', alimento: 'alimentos', nuevo: 'alimentos', ajustes: 'dia', elegir: 'plan', veces: 'plan', super: 'plan', evitar: 'dia' }[v] || v;
  document.querySelectorAll('#menu button').forEach(b => b.dataset.ir === activa ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
addEventListener('hashchange', pintar);
$('#menu').onclick = e => { const b = e.target.closest('button'); if (b) ir(b.dataset.ir); };

// ---- Cocinar
function verCocinar() {
  const P = E.plato;
  if (!P.i.length) {
    vista.innerHTML = `<div class="luz"><h1>¿Qué vas a cocinar?</h1><p>Agrega los ingredientes y te digo cómo va tu plato.</p></div>
    <div class="acc"><button class="pri" id="add">Agregar ingrediente</button><button id="rec">Elegir una receta</button></div>
    <h2>Empieza con uno de tus platos</h2>${DATOS.recetas.filter(r => r.t === 'Tus platos' && !evitaReceta(r).length).map(filaReceta).join('')}`;
    $('#add').onclick = () => ir('agregar'); $('#rec').onclick = () => ir('recetas'); enlazarRecetas(); return;
  }
  vista.innerHTML = `<div id="luz"></div><div id="barras"></div><p class="nota" id="leyenda"></p>
  <h2>${esc(P.n || 'Ingredientes')}</h2><p class="nota">Gramos ya cocinados, por persona.</p>
  <div>${P.i.map(([n, g], k) => `<div class="fila ing"><div>${esc(n)}</div><button class="q" data-m="${k}" aria-label="Quitar cantidad a ${esc(n)}">−</button><input class="g" inputmode="decimal" id="g${k}" data-k="${k}" value="${g}" aria-label="Gramos de ${esc(n)}"><button class="q" data-p="${k}" aria-label="Aumentar ${esc(n)}">+</button><button class="q liso x" data-x="${k}" aria-label="Quitar ${esc(n)}">Quitar</button></div>`).join('')}</div>
  <div class="acc"><button id="add">Agregar ingrediente</button></div>
  <div id="consejo"></div>
  <div class="acc"><button class="pri" id="comer">Me lo comí: sumar a mi día</button></div>
  <div class="acc"><button id="guardaR">Guardar como receta</button><button id="vaciar">Vaciar</button></div>`;
  const calc = () => {
    const t = sumar(P.i, buscarA), antes = consumido(), hay = (E.diario[hoy()] || []).length > 0, z = luz(t, P.i, hay ? antes : null);
    $('#luz').innerHTML = z.arriba; $('#consejo').innerHTML = z.abajo; $('#barras').innerHTML = '<h2>Parte de tu día</h2>' + barras(t, hay ? antes : null);
    $('#leyenda').textContent = hay ? 'La parte gris es lo que ya comiste hoy. Fibra: entre más llena, mejor.' : 'Fibra: entre más llena, mejor.';
    guardar('plato'); return t;
  };
  calc();
  vista.oninput = e => { const k = e.target.dataset.k; if (k !== undefined) { P.i[k][1] = leerNum(e.target.value); calc(); } };
  vista.onclick = e => {
    const d = e.target.dataset;
    const paso = k => { const g = P.i[k][1]; return g >= 40 ? 10 : g >= 10 ? 5 : g > 2 ? 1 : .5; };
    for (const [c, s] of [['m', -1], ['p', 1]]) if (d[c] !== undefined) { const k = d[c]; P.i[k][1] = Math.max(0, redondear(P.i[k][1] + s * paso(k), 1)); $('#g' + k).value = P.i[k][1]; calc(); }
    if (d.x !== undefined) { const q = P.i.splice(d.x, 1)[0], pos = +d.x; guardar('plato'); verCocinar(); aviso('Se quitó ' + q[0], () => { P.i.splice(pos, 0, q); guardar('plato'); ir('cocinar'); }); }
  };
  $('#add').onclick = () => ir('agregar');
  $('#comer').onclick = () => { if (comer(P.n || resumen(P.i), P.i)) { E.plato = { n: '', i: [] }; guardar('plato'); } };
  $('#vaciar').onclick = () => { const a = E.plato; E.plato = { n: '', i: [] }; guardar('plato'); limpiar(); verCocinar(); aviso('Plato vacío', () => { E.plato = a; guardar('plato'); ir('cocinar'); }); };
  $('#guardaR').onclick = () => {
    vista.insertAdjacentHTML('beforeend', `<div id="ponNombre"><label for="nomR">Nombre de tu receta</label><input id="nomR" maxlength="80" value="${esc(P.n)}"><div class="acc"><button class="pri" id="okR">Guardar receta</button></div></div>`);
    $('#guardaR').disabled = true; $('#nomR').focus(); $('#ponNombre').scrollIntoView();
    $('#okR').onclick = () => {
      const n = $('#nomR').value.trim(); if (!n) return aviso('Escribe un nombre.');
      if (recetas().some(r => r.n === n)) return aviso('Ya existe una receta con ese nombre.');
      E.misRecetas.unshift({ n, t: 'Mis recetas', p: '1 plato', i: P.i.map(x => [...x]) }); if (guardar('misRecetas')) { P.n = n; guardar('plato'); verCocinar(); aviso('Receta guardada en Mis recetas'); }
    };
  };
}
const limpiar = () => { vista.oninput = vista.onclick = vista.onchange = null; };
const resumen = i => i.slice(0, 2).map(x => x[0]).join(' y ');
function comer(n, ings) {
  const f = hoy(), t = sumar(ings, buscarA).map(x => redondear(x, 2)); (E.diario[f] ||= []).push({ n, t, c: calificar(t, L(), true).color, h: Date.now() });
  if (!guardar('diario')) { E.diario[f].pop(); return false; }
  ir('dia'); aviso('Sumado a tu día'); return true;
}

// ---- Buscador de alimentos
// Acepta plurales y otros nombres: «semillas», «nueces», «yogurt», «jitomate»
const OTRO_NOMBRE = { yogurt: 'yogur', yoghurt: 'yogur', jitomate: 'tomate', blueberry: 'azul', blueberries: 'azul', stevia: 'estevia', mani: 'cacahuate', albaricoque: 'chabacano', deslactosado: 'deslactosad', deslactosada: 'deslactosad', arandanos: 'arandano', especia: 'condimento', especias: 'condimento' };
const terminos = q => plano(q).split(/\s+/).filter(Boolean).filter((w, i, a) => a.length === 1 || !['de', 'la', 'el', 'con', 'y'].includes(w)).map(w => OTRO_NOMBRE[w] || w);
const contiene = (texto, w) => { const t = plano(texto); return t.includes(w) || t.includes(raiz(w)); };
function listaA(q, cat, limite = 60) {
  const p = terminos(q);
  const r = alimentos().filter(a => (!cat || a.c === cat) && p.every(w => contiene(a.n + ' ' + a.c, w)));
  if (p.length) r.sort((a, b) => plano(b.n).startsWith(p[0]) - plano(a.n).startsWith(p[0]));
  return { r: r.slice(0, limite), n: r.length };
}
const filaA = a => `<button class="item" data-a="${esc(a.n)}"><span class="t">${esc(a.n)}${evitaAlimento(a.n).length ? '<span class="chip ROJO">No comer</span>' : chip(calificarAlimento(a, a.g, L()).color)}</span><small>${esc(a.p)}: ${num(a.v[0] * a.g / 100)} kcal</small></button>`;
function buscador(alElegir) {
  let cat = ''; const cats = [...new Set(alimentos().map(a => a.c))];
  const pinta = () => {
    const { r, n } = listaA($('#q').value, cat);
    $('#res').innerHTML = r.map(filaA).join('') || '<p>No lo encontré. Puedes agregarlo tú con los datos de su etiqueta.</p>';
    if (n > r.length) $('#res').insertAdjacentHTML('beforeend', `<p class="nota">Se muestran ${r.length} de ${n}. Escribe para acotar.</p>`);
    $('#cats').innerHTML = ['', ...cats].map(c => `<button data-c="${esc(c)}" aria-pressed="${c === cat}">${esc(c || 'Todos')}</button>`).join('');
  };
  pinta(); $('#q').oninput = pinta;
  $('#cats').onclick = e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.c; const x = $('#cats').scrollLeft; pinta(); $('#cats').scrollLeft = x; } };
  $('#res').onclick = e => { const b = e.target.closest('[data-a]'); if (b) alElegir(b.dataset.a); };
}
const htmlBuscador = `<input id="q" type="search" placeholder="Buscar: leche light, semillas" aria-label="Buscar alimento"><div class="filtros" id="cats"></div><div id="res"></div>`;
function verAgregar() {
  limpiar(); vista.innerHTML = `<h1>Agregar ingrediente</h1>${htmlBuscador}<div class="acc"><button id="nuevo">Agregar un producto por su etiqueta</button></div>`;
  buscador(n => { const a = buscarA(n), ya = E.plato.i.find(x => x[0] === n); if (ya) ya[1] += a.g; else E.plato.i.push([n, a.g]); guardar('plato'); history.back(); aviso(`${n}: ${num(a.g, 1)} g`); });
  $('#nuevo').onclick = () => ir('nuevo');
}

// ---- Alimentos
function verAlimentos() {
  limpiar(); vista.innerHTML = `<h1>Alimentos</h1>${htmlBuscador}<div class="acc"><button id="nuevo">Agregar un producto por su etiqueta</button></div>`;
  buscador(n => ir('alimento/' + encodeURIComponent(n))); $('#nuevo').onclick = () => ir('nuevo');
}
function verAlimento(n) {
  limpiar(); const a = buscarA(n); if (!a) return ir('alimentos');
  const t = a.v.map(x => (x || 0) * a.g / 100), c = calificarAlimento(a, a.g, L()), propio = E.propios.includes(a);
  const val = (i, u, d = 1) => a.v[i] == null ? 'sin dato' : num(t[i], d) + ' ' + u;
  vista.innerHTML = `<div class="luz ${c.color}"><h1>${esc(a.n)}</h1><p>${COLOR[c.color]}. ${motivo(c) || 'Dentro de los límites por porción.'}</p></div>
  <h2>${esc(a.p)}</h2>${barras(t)}
  <p>Proteína ${val(1, 'g')}, carbohidratos ${val(2, 'g')}, grasa total ${val(4, 'g')}, grasa trans ${val(6, 'g', 2)}, colesterol ${val(9, 'mg', 0)}.</p>
  ${evitaAlimento(n).length ? '<div class="ali"><p><b>Está en tu lista de lo que no puedes comer.</b></p></div>' : ''}${sustitutosOk(a.s) ? `<div class="ali"><p><b>En su lugar:</b> ${esc(sustitutosOk(a.s))}</p></div>` : ''}${a.o ? `<p>${esc(a.o)}</p>` : ''}
  <p class="nota">Fuente: ${esc(a.q)}.</p>
  <div class="acc"><button class="pri" id="usar">Agregar a mi plato</button>${propio ? '<button id="borra">Borrar producto</button>' : ''}</div>`;
  $('#usar').onclick = () => { const ya = E.plato.i.find(x => x[0] === n); if (ya) ya[1] += a.g; else E.plato.i.push([n, a.g]); guardar('plato'); ir('cocinar'); };
  if (propio) $('#borra').onclick = () => {
    if (E.plato.i.some(x => x[0] === n) || E.misRecetas.some(r => r.i.some(x => x[0] === n))) return aviso('Está en tu plato o en una de tus recetas. Quítalo de ahí primero.');
    E.propios = E.propios.filter(x => x !== a); guardar('propios'); reindexar(); ir('alimentos'); aviso('Producto borrado', () => { E.propios.push(a); guardar('propios'); reindexar(); pintar(); });
  };
}
function verNuevo() {
  limpiar(); const c = [['kcal', 'Energía (kcal)'], ['pro', 'Proteína (g)'], ['car', 'Carbohidratos (g)'], ['azu', 'Azúcares añadidos (g)'], ['gra', 'Grasa total (g)'], ['sat', 'Grasa saturada (g)'], ['tra', 'Grasa trans (g)'], ['fib', 'Fibra (g)'], ['sod', 'Sodio (mg)']];
  vista.innerHTML = `<h1>Producto nuevo</h1><p>Copia los datos de la etiqueta tal como vienen y dime a cuántos gramos corresponden.</p>
  <label for="nn">Nombre y marca</label><input id="nn" maxlength="80">
  <label for="ng">Los datos de la etiqueta son por (g o ml)</label><input id="ng" inputmode="decimal" value="100">
  <div class="dos">${c.map(([k, t]) => `<div><label for="n_${k}">${t}</label><input id="n_${k}" inputmode="decimal"></div>`).join('')}</div>
  <label for="np">Porción que sueles usar (g o ml)</label><input id="np" inputmode="decimal" value="30">
  <div class="acc"><button class="pri" id="okN">Guardar producto</button></div>`;
  $('#okN').onclick = () => {
    const n = $('#nn').value.trim(), g = leerNum($('#ng').value), p = leerNum($('#np').value);
    if (!n) return aviso('Escribe el nombre del producto.');
    if (buscarA(n)) return aviso('Ya hay un alimento con ese nombre.');
    if (!g || !p) return aviso('Los gramos deben ser mayores que cero.');
    if (['kcal', 'sat', 'sod'].some(k => $('#n_' + k).value.trim() === '')) return aviso('Faltan energía, grasa saturada o sodio.');
    const v = c.map(([k]) => { const s = $('#n_' + k).value.trim(); return s === '' ? null : redondear(leerNum(s) * 100 / g, 3); }); v.push(null);
    E.propios.unshift({ n, c: 'Mis productos', v, p: num(p, 1) + ' g', g: p, s: '', o: '', q: 'etiqueta capturada por ti' });
    if (guardar('propios')) { reindexar(); ir('alimento/' + encodeURIComponent(n)); aviso('Producto guardado'); }
  };
}

// ---- Recetas
const filtro = { q: '', m: '', min: 0, t: '' };
const colorR = r => calificar(sumar(r.i, buscarA), L(), true).color;
const filaReceta = r => { const t = sumar(r.i, buscarA); return `<button class="item" data-r="${esc(r.n)}"><span class="t">${esc(r.n)}${chip(calificar(t, L(), true).color)}</span><small>${[r.m, r.min ? r.min + ' min' : r.t, num(t[0]) + ' kcal', num(t[7]) + ' g de fibra'].filter(Boolean).join(', ')}</small></button>`; };
function enlazarRecetas() { vista.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => ir('receta/' + encodeURIComponent(b.dataset.r)); }); }
function verRecetas() {
  limpiar();
  vista.innerHTML = `<h1>Recetas</h1><input id="q" type="search" placeholder="Buscar: pollo, lentejas, rápido" aria-label="Buscar receta o ingrediente" value="${esc(filtro.q)}"><div class="filtros" id="f"></div><p class="nota" id="cuenta"></p><div id="res"></div><div class="acc"><button id="noP">No puedo comer</button></div>`; $('#noP').onclick = () => ir('evitar');
  const pinta = () => {
    const op = [['m', 'Desayuno'], ['m', 'Comida'], ['m', 'Cena'], ['m', 'Colación'], ['min', 15, 'Hasta 15 min'], ['min', 25, 'Hasta 25 min'], ['t', 'Cardioprotectora', 'Cardioprotectoras'], ['t', 'Familiar', 'Familiares'], ['t', 'Tradicional', 'Tradicionales'], ...(E.misRecetas.length ? [['t', 'Mis recetas']] : [])];
    $('#f').innerHTML = op.map(([k, v, t], i) => `<button data-i="${i}" aria-pressed="${filtro[k] === v}">${t || v}</button>`).join('');
    const p = terminos(filtro.q);
    const ocultas = recetas().length - recetasOk().length, r = recetasOk().filter(x => (filtro.t ? x.t === filtro.t : x.t !== 'Tradicional' || p.length) && (!filtro.m || x.m === filtro.m) && (!filtro.min || (x.min && x.min <= filtro.min)) && p.every(w => contiene(x.n + ' ' + x.t + ' ' + (x.m || '') + ' ' + (x.min <= 15 ? 'rapido ' : '') + x.i.map(y => y[0]).join(' '), w)));
    $('#cuenta').textContent = (r.length === 1 ? '1 receta' : r.length + ' recetas') + (ocultas ? `. ${ocultas === 1 ? 'Hay 1 oculta' : `Hay ${ocultas} ocultas`} por lo que no puedes comer.` : ''); $('#res').innerHTML = r.map(filaReceta).join('') || '<p>Ninguna receta coincide. Quita algún filtro.</p>'; enlazarRecetas();
    $('#f').onclick = e => { const b = e.target.closest('button'); if (!b) return; const [k, v] = op[b.dataset.i]; filtro[k] = filtro[k] === v ? (k === 'min' ? 0 : '') : v; const x = $('#f').scrollLeft; pinta(); $('#f').scrollLeft = x; };
  };
  pinta(); $('#q').oninput = e => { filtro.q = e.target.value; pinta(); };
}
function verReceta(n) {
  limpiar(); const r = recetas().find(x => x.n === n); if (!r) return ir('recetas');
  const t = sumar(r.i, buscarA), z = luz(t, r.i, (E.diario[hoy()] || []).length ? consumido() : null, evitaReceta(r)), propia = E.misRecetas.includes(r);
  let per = perReceta; perReceta = 1;
  vista.innerHTML = `<h1>${esc(r.n)}</h1><p>${[r.m, r.min ? r.min + ' minutos' : '', r.p].filter(Boolean).map(esc).join(', ')}</p>
  ${z.arriba}
  <div class="dia"><h2>Ingredientes</h2><div class="per"><label for="per">Personas</label><select id="per">${[1, 2, 3, 4, 5, 6].map(x => `<option ${x === per ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div><ul id="ing"></ul><p class="nota">Pesos ya cocinados. 130 g de pollo cocido salen de unos 170 g crudos.</p>
  ${r.h ? `<h2>Preparación</h2><ol>${r.h.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
  ${r.x ? `<div class="ali"><p><b>Consejo:</b> ${esc(r.x)}</p></div>` : ''}
  <h2>Por persona</h2>${barras(t)}${z.abajo}
  <div class="acc"><button class="pri" id="coc">Cocinar y ajustar</button><button id="com">Me la comí</button><button id="alPlan">Agregar al plan</button>${propia ? '<button id="bor">Borrar receta</button>' : ''}</div>`;
  const ing = () => { $('#ing').innerHTML = r.i.map(([a, g]) => `<li>${esc(a)}, ${num(g * per, 1)} g</li>`).join(''); }; ing();
  $('#per').onchange = e => { per = +e.target.value; ing(); };
  $('#coc').onclick = () => { E.plato = { n: r.n, i: r.i.map(x => [...x]) }; guardar('plato'); ir('cocinar'); };
  $('#com').onclick = () => comer(r.n, r.i);
  $('#alPlan').onclick = () => formPlan(r);
  if (propia) $('#bor').onclick = () => { E.misRecetas = E.misRecetas.filter(x => x !== r); guardar('misRecetas'); ir('recetas'); aviso('Receta borrada', () => { E.misRecetas.unshift(r); guardar('misRecetas'); pintar(); }); };
}

// ---- Mi día
function verDia(f) {
  limpiar(); f = /^\d{4}-\d\d-\d\d$/.test(f) ? f : hoy(); const [y, m, d] = f.split('-').map(Number), D = new Date(y, m - 1, d), lista = E.diario[f] || [], t = consumido(f), l = L();
  const mov = k => { const x = new Date(y, m - 1, d + k); return fechaISO(x); };
  const nom = f === hoy() ? 'Hoy' : f === fechaISO(new Date(new Date().setDate(new Date().getDate() - 1))) ? 'Ayer' : D.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  const al = []; for (const [k, i, lim] of [['sat', 5, l.sat], ['sodio', 8, l.sodio], ['azucar', 3, l.azucar], ['kcal', 0, l.kcal]]) { const x = t[i] / lim; if (x > 1) al.push(['ROJO', `Te pasaste en ${NOMBRE[k]}: ${pct(x)} del límite.`]); else if (x >= .8) al.push(['AMARILLO', `Ya casi llegas al límite de ${NOMBRE[k]}: ${pct(x)}.`]); }
  const color = al.some(x => x[0] === 'ROJO') ? 'ROJO' : al.length ? 'AMARILLO' : 'VERDE';
  const sem = []; for (let k = 6; k >= 0; k--) { const x = new Date(); x.setDate(x.getDate() - k); const c = consumido(fechaISO(x)); if (E.diario[fechaISO(x)]?.length) sem.push([x, c]); }
  vista.innerHTML = `<div class="dia"><button id="ant" aria-label="Día anterior">‹</button><h1>${esc(nom)}</h1><button id="sig" aria-label="Día siguiente" ${f >= hoy() ? 'disabled style="visibility:hidden"' : ''}>›</button></div>
  ${lista.length ? `<div class="luz ${color}"><h1>${{ VERDE: 'Vas bien', AMARILLO: 'Cerca del límite', ROJO: 'Te pasaste' }[color]}</h1><p>${al.length ? al.map(x => x[1]).join(' ') : 'Todo dentro de tus límites del día.'}</p></div>${barras(t)}<p class="nota">Límites: ${num(l.kcal)} kcal, ${num(l.sat, 1)} g de saturada, ${num(l.sodio)} mg de sodio, ${num(l.azucar)} g de azúcar libre. Meta de fibra: ${num(l.fibra)} g.</p>
  <h2>Lo que comiste</h2>${lista.map((c, k) => `<div class="fila"><div>${esc(c.n)}<br><small class="nota">${num(c.t[0])} kcal</small></div>${chip(c.c)}<button class="q liso" data-x="${k}">Quitar</button></div>`).join('')}`
    : `<p>No hay comidas registradas este día.</p><div class="acc"><button class="pri" id="reg">Registrar una comida</button></div>`}
  ${sem.length > 1 ? `<h2>Grasa saturada, últimos 7 días</h2>${sem.map(([x, c]) => { const q = c[5] / l.sat; return `<div class="nut"><span>${x.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' })}</span><div class="pista"><i class="${q > 1 ? 'pasa' : q >= .8 ? 'casi' : ''}" style="width:${Math.min(q, 1) * 100}%"></i></div><b>${pct(q)}</b></div>`; }).join('')}` : ''}
  <div class="acc"><button id="aj">Cambiar mis límites</button><button id="noP">No puedo comer</button></div>`; $('#noP').onclick = () => ir('evitar');
  $('#ant').onclick = () => ir('dia/' + mov(-1)); $('#sig').onclick = () => ir('dia/' + mov(1)); $('#aj').onclick = () => ir('ajustes');
  if ($('#reg')) $('#reg').onclick = () => ir('cocinar');
  vista.onclick = e => { const k = e.target.dataset.x; if (k === undefined) return; const q = lista.splice(k, 1)[0]; guardar('diario'); verDia(f); aviso('Comida quitada', () => { lista.splice(k, 0, q); guardar('diario'); ir('dia/' + f); }); };
}

function verAjustes() {
  limpiar(); const a = E.ajuste;
  vista.innerHTML = `<h1>Mis límites</h1><p>Son valores generales. Ajústalos con tu médico o nutriólogo, sobre todo si tomas medicamentos o tienes diabetes, presión alta o enfermedad renal.</p>
  <label for="ak">Energía al día (kcal)</label><input id="ak" inputmode="numeric" value="${a.kcal}">
  <label for="as">Grasa saturada (% de la energía)</label><select id="as">${[5, 6, 7, 10].map(x => `<option value="${x}" ${x === a.pctSat ? 'selected' : ''}>${x} %${x === 6 ? ', para bajar el colesterol' : x === 7 ? ', general' : ''}</option>`).join('')}</select>
  <label for="an">Sodio al día</label><select id="an">${[1500, 2000, 2300].map(x => `<option value="${x}" ${x === a.sodio ? 'selected' : ''}>${num(x)} mg${x === 1500 ? ', para presión alta' : ''}</option>`).join('')}</select>
  <div class="acc"><button class="pri" id="ok">Guardar límites</button><button id="orig">Volver a los originales</button></div>
  <h2>Acerca de los datos</h2><p>Los valores vienen de USDA FoodData Central (SR Legacy). Algunos alimentos locales son estimados y otros vienen de su etiqueta; cada ficha lo indica. Las cantidades de las recetas son aproximadas.</p><p>Esta app compara alimentos; no da diagnósticos. Lo que registras no se env&iacute;a a ning&uacute;n servidor: se queda en este teléfono. Si borras el icono de la app, se borra tu historial.</p>`;
  $('#ok').onclick = () => { const k = leerNum($('#ak').value); if (k < 1000 || k > 5000) return aviso('La energía debe estar entre 1,000 y 5,000 kcal.'); E.ajuste = { kcal: k, pctSat: +$('#as').value, sodio: +$('#an').value }; if (guardar('ajuste')) { ir('dia'); aviso('Límites guardados'); } };
  $('#orig').onclick = () => { E.ajuste = { ...AJUSTE_BASE }; guardar('ajuste'); verAjustes(); aviso('Límites originales'); };
}
