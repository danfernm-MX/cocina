'use strict';
// ---- Plan de comidas para 7 o 15 días y lista del súper
const MOM = ['Desayuno', 'Comida', 'Cena', 'Colación'];
const PLURAL = { Desayuno: 'Desayunos', Comida: 'Comidas', Cena: 'Cenas', Colación: 'Colaciones' };
let posPlan = 0, posVeces = 0, perReceta = 1, tramo = 'todo';
const planNuevo = () => ({ ini: hoy(), dias: 7, per: 2, mom: [...MOM], d: Array.from({ length: 15 }, () => ({})) });
if (!E.plan || !Array.isArray(E.plan.d)) E.plan = planNuevo();
const recetaDe = n => n ? recetas().find(r => r.n === n) : undefined;
const comidasDia = k => E.plan.mom.map(m => recetaDe(E.plan.d[k][m])).filter(Boolean);
const totalDia = rs => rs.reduce((t, r) => sumar(r.i, buscarA).map((x, i) => x + t[i]), Array(10).fill(0));
const fechaPlan = k => { const [y, m, d] = E.plan.ini.split('-').map(Number); return new Date(y, m - 1, d + k); };
const nomDia = (k, corto) => { const s = fechaPlan(k).toLocaleDateString('es-MX', { weekday: corto ? 'short' : 'long', day: 'numeric', month: corto ? 'short' : 'long' }); return s[0].toUpperCase() + s.slice(1); };
const comidasPlan = (a = 0, b = E.plan.dias) => { const r = []; for (let k = a; k < b; k++) r.push(...comidasDia(k)); return r; };

// Avisa solo si ya están desayuno, comida y cena
const poca = (k, t) => MOM.slice(0, 3).every(m => E.plan.mom.includes(m) && recetaDe(E.plan.d[k][m])) && t[0] < E.ajuste.kcal * .75;

const puestas = m => E.plan.d.slice(0, E.plan.dias).filter(d => recetaDe(d[m])).length;
function filaPlan(k, m, titulo) {
  const r = recetaDe(E.plan.d[k][m]), quien = `${m}, ${nomDia(k)}`;
  return `<div class="fila"><button class="com" ${r ? `data-r="${esc(r.n)}"` : `data-e="${k}/${m}"`}><small>${esc(titulo)}</small>${r ? esc(r.n) : 'Sin elegir'}</button>${r ? (evitaReceta(r).length ? '<span class="chip ROJO">No comer</span>' : chip(colorR(r))) : ''}<button class="q" data-e="${k}/${m}" aria-label="${r ? 'Cambiar' : 'Elegir'} ${esc(quien)}">${r ? 'Cambiar' : 'Elegir'}</button></div>`;
}
function notaDia(k) {
  const rs = comidasDia(k), t = totalDia(rs), pasa = rebasa(t, Array(10).fill(0));
  return rs.length ? `<p class="nota">${num(t[0])} kcal por persona. ${pasa.length ? '<b>Te pasarías: ' + pasa.join(', ') + ' del límite.</b>' : 'Dentro de tus límites.'}${poca(k, t) ? ' Es poca energía para todo el día: sirve más tortilla, arroz o frijol, y súmalo a tu compra.' : ''}</p>` : '';
}
function avisosPlan() {
  const r = []; let bajos = 0;
  for (let k = 0; k < E.plan.dias; k++) { const t = totalDia(comidasDia(k)), p = rebasa(t, Array(10).fill(0)); if (p.length) r.push(`<p><b>${esc(nomDia(k))}:</b> te pasarías en ${p.join(', ')} del límite.</p>`); if (poca(k, t)) bajos++; }
  if (bajos) r.push(`<p>${bajos === 1 ? 'Un día queda' : bajos + ' días quedan'} con poca energía. Sirve más tortilla, arroz o frijol, y súmalo a tu compra.</p>`);
  return r.length ? `<div class="ali">${r.join('')}</div>` : '';
}

function verPlan() {
  limpiar(); const P = E.plan, n = comidasPlan().length, huecos = P.dias * P.mom.length - n, malas = comidasPlan().filter(r => evitaReceta(r).length).length, porComida = P.vista !== 'dia', dias = Array.from({ length: P.dias }, (_, k) => k);
  vista.innerHTML = `<h1>Plan de comidas</h1>
  <div class="dos"><div><label for="pd">Duración</label><select id="pd"><option value="7">1 semana</option><option value="15">Quincena</option></select></div>
  <div><label for="pp">Personas</label><select id="pp">${[1, 2, 3, 4, 5, 6].map(x => `<option>${x}</option>`).join('')}</select></div></div>
  <label for="pi">Empieza el</label><input id="pi" type="date" value="${esc(P.ini)}">
  <label>Comidas que quieres planear</label><div class="filtros" id="pm">${MOM.map(m => `<button data-m="${m}" aria-pressed="${P.mom.includes(m)}">${m}</button>`).join('')}</div>
  <div class="acc">${n ? '<button class="pri" id="sup">Ver lista del súper</button>' : ''}<button id="veces" ${n ? '' : 'class="pri"'}>Elegir recetas y veces</button>${huecos ? `<button id="prop">${n ? 'Llenar lo que falta' : 'Proponer un menú'}</button>` : ''}${n ? '<button id="nuevoP">Vaciar plan</button>' : ''}</div>
  <p class="nota">${n ? `${n} de ${P.dias * P.mom.length} comidas elegidas.` : 'Elige cuántas veces quieres cada receta, llena comida por comida aquí abajo, o deja que la app proponga un menú.'}</p>
  ${malas ? `<div class="ali"><p><b>${malas === 1 ? 'Una comida lleva' : malas + ' comidas llevan'} algo que no puedes comer.</b></p><div class="acc"><button id="camb">Cambiarlas por otras</button></div></div>` : ''}
  <div class="filtros" id="vp"><button data-v="comida" aria-pressed="${porComida}">Ver por comida</button><button data-v="dia" aria-pressed="${!porComida}">Ver por día</button></div>
  ${porComida ? avisosPlan() + P.mom.map(m => `<div class="dia"><h2>${PLURAL[m]}, ${puestas(m)} de ${P.dias}</h2><button data-w="${m}">Por veces</button></div>${dias.map(k => filaPlan(k, m, nomDia(k))).join('')}`).join('')
    : dias.map(k => `<h2>${esc(nomDia(k))}</h2>${notaDia(k)}${P.mom.map(m => filaPlan(k, m, m)).join('')}`).join('')}`;
  $('#pd').value = P.dias; $('#pp').value = P.per;
  const cambia = () => { posPlan = vista.scrollTop; guardar('plan'); pintar(); };
  $('#pd').onchange = e => { P.dias = +e.target.value; tramo = 'todo'; cambia(); };
  $('#pp').onchange = e => { P.per = +e.target.value; guardar('plan'); aviso(`Lista calculada para ${P.per} ${P.per === 1 ? 'persona' : 'personas'}`); };
  $('#pi').onchange = e => { if (e.target.value) { P.ini = e.target.value; cambia(); } };
  $('#pm').onclick = e => { const m = e.target.dataset.m; if (!m) return; const y = P.mom.includes(m); if (y && P.mom.length === 1) return aviso('Deja al menos una comida.'); P.mom = MOM.filter(x => x === m ? !y : P.mom.includes(x)); cambia(); };
  if ($('#sup')) $('#sup').onclick = () => { posPlan = 0; ir('super'); };
  if ($('#prop')) $('#prop').onclick = () => { const a = JSON.stringify(P.d); proponer(); cambia(); aviso('Menú propuesto. Cambia lo que quieras.', () => { E.plan.d = JSON.parse(a); guardar('plan'); ir('plan'); }); };
  if ($('#camb')) $('#camb').onclick = () => {
    const a = JSON.stringify(P.d), sitios = [];
    for (let k = 0; k < P.dias; k++) for (const m of P.mom) { const r = recetaDe(P.d[k][m]); if (r && evitaReceta(r).length) { delete P.d[k][m]; sitios.push(k + '/' + m); } }
    proponer(sitios); cambia(); aviso('Comidas cambiadas', () => { E.plan.d = JSON.parse(a); guardar('plan'); ir('plan'); });
  };
  if ($('#nuevoP')) $('#nuevoP').onclick = () => {
    const a = JSON.stringify([E.plan, E.lista.ok]); E.plan = { ...planNuevo(), dias: P.dias, per: P.per, mom: P.mom, vista: P.vista }; E.lista.ok = {}; guardar('lista'); posPlan = 0; guardar('plan'); pintar();
    aviso('Plan vacío', () => { [E.plan, E.lista.ok] = JSON.parse(a); guardar('plan'); guardar('lista'); ir('plan'); });
  };
  $('#vp').onclick = e => { if (e.target.dataset.v) { P.vista = e.target.dataset.v; cambia(); } };
  if ($('#veces')) $('#veces').onclick = () => { posVeces = 0; ir('veces/' + encodeURIComponent(P.mom[0])); };
  vista.onclick = e => {
    const w = e.target.closest('[data-w]'); if (w) { posPlan = vista.scrollTop; posVeces = 0; return ir('veces/' + encodeURIComponent(w.dataset.w)); }
    const b = e.target.closest('[data-e],[data-r]'); if (!b) return; posPlan = vista.scrollTop;
    if (b.dataset.e) ir('elegir/' + encodeURIComponent(b.dataset.e)); else { perReceta = P.per; ir('receta/' + encodeURIComponent(b.dataset.r)); }
  };
}

// Llena los huecos: solo recetas en verde, sin repetir de cerca, cuidando el total del día y reusando ingredientes
function proponer(solo) {
  const P = E.plan, usos = {}, cerca = (k, n) => [k - 2, k - 1, k, k + 1, k + 2].some(q => q >= 0 && q < P.dias && P.mom.some(m => P.d[q][m] === n));
  const ya = new Set(comidasPlan().flatMap(r => r.i.map(x => x[0]))); comidasPlan().forEach(r => { usos[r.n] = (usos[r.n] || 0) + 1; });
  const verdes = recetasOk().filter(r => r.m && r.t !== 'Tradicional' && colorR(r) === 'VERDE');
  for (let k = 0; k < P.dias; k++) for (const m of P.mom) {
    if (recetaDe(P.d[k][m]) || (solo && !solo.includes(k + '/' + m))) continue;
    const base = totalDia(comidasDia(k));
    const nota = r => (usos[r.n] || 0) * 1.2 + (cerca(k, r.n) ? 12 : 0) + r.i.filter(x => !ya.has(x[0])).length * .8 - Math.min(sumar(r.i, buscarA)[0], 700) / 60 + (rebasa(sumar(r.i, buscarA), base).length ? 40 : 0) + Math.random() * 2;
    const el = verdes.filter(r => r.m === m).map(r => [nota(r), r]).sort((a, b) => a[0] - b[0])[0]?.[1];
    if (!el) continue;
    P.d[k][m] = el.n; usos[el.n] = (usos[el.n] || 0) + 1; el.i.forEach(x => ya.add(x[0]));
  }
}

// ---- Elegir recetas por número de veces; la app las reparte en los días libres
const vecesDe = (n, m) => E.plan.d.slice(0, E.plan.dias).filter(d => d[m] === n).length;
function sumaVez(n, m) {
  const P = E.plan, libres = [], con = [];
  for (let k = 0; k < P.dias; k++) { if (!recetaDe(P.d[k][m])) libres.push(k); if (MOM.some(x => P.d[k][x] === n)) con.push(k); }
  if (!libres.length) return false;
  // El día libre más alejado de los días que ya llevan esa receta
  const lejos = k => con.length ? Math.min(...con.map(c => Math.abs(c - k))) : 0;
  P.d[libres.reduce((a, k) => lejos(k) > lejos(a) ? k : a)][m] = n;
  if (!P.mom.includes(m)) P.mom = MOM.filter(x => x === m || P.mom.includes(x));
  return true;
}
function restaVez(n, m) { for (let k = E.plan.dias - 1; k >= 0; k--) if (E.plan.d[k][m] === n) { delete E.plan.d[k][m]; return; } }
function verVeces(m) {
  limpiar(); const P = E.plan; if (!MOM.includes(m)) return ir('plan');
  let todas = false;
  vista.innerHTML = `<h1>¿Cuántas veces?</h1><div class="filtros" id="mm"></div><div class="fijo"><p id="van"></p><button class="pri" id="listo">Listo</button></div>
  <p class="nota">Toca + por cada día que quieras comerla. Las reparto en los días libres y luego puedes cambiarlas de día.</p>
  <input id="q" type="search" placeholder="Buscar: pollo, lentejas, rápido" aria-label="Buscar receta o ingrediente"><div class="filtros" id="f"></div><div id="res"></div>`;
  const cuenta = () => {
    const n = puestas(m); $('#van').innerHTML = `<b>${n} de ${P.dias}</b> ${PLURAL[m].toLowerCase()}${n === P.dias ? '. Completo' : ''}`;
    $('#mm').innerHTML = MOM.map(x => `<button data-m="${x}" aria-pressed="${x === m}">${PLURAL[x]} ${puestas(x)}/${P.dias}</button>`).join('');
  };
  const pinta = () => {
    $('#f').innerHTML = `<button aria-pressed="${!todas}">Para ${m.toLowerCase()}</button><button aria-pressed="${todas}">Todas, también tradicionales</button>`;
    const p = plano($('#q').value).split(/\s+/).filter(Boolean);
    const r = recetas().filter(x => (!evitaReceta(x).length || vecesDe(x.n, m)) && (todas || x.m === m || x.t === 'Mis recetas' || vecesDe(x.n, m)) && p.every(w => plano(x.n + ' ' + (x.min <= 15 ? 'rapido ' : '') + x.i.map(y => y[0]).join(' ')).includes(w)));
    r.sort((a, b) => (vecesDe(b.n, m) > 0) - (vecesDe(a.n, m) > 0));
    $('#res').innerHTML = r.map(x => { const v = vecesDe(x.n, m); return `<div class="vez"><button class="com" data-r="${esc(x.n)}">${esc(x.n)}<small>${[x.min ? x.min + ' min' : x.t, num(sumar(x.i, buscarA)[0]) + ' kcal'].join(', ')}</small></button>${chip(colorR(x))}<div class="paso"><button class="q" data-menos="${esc(x.n)}" ${v ? '' : 'disabled'} aria-label="Una vez menos: ${esc(x.n)}">−</button><b aria-live="polite">${v}</b><button class="q" data-mas="${esc(x.n)}" aria-label="Una vez más: ${esc(x.n)}">+</button></div></div>`; }).join('') || '<p>Ninguna receta coincide. Prueba con «Todas».</p>';
  };
  cuenta(); pinta(); $('#q').oninput = pinta; $('#listo').onclick = () => history.back();
  $('#mm').onclick = e => { const x = e.target.dataset.m; if (x && x !== m) { history.replaceState(null, '', '#veces/' + encodeURIComponent(x)); posVeces = 0; pintar(); } };
  $('#mm').querySelector('[aria-pressed=true]').scrollIntoView({ inline: 'center', block: 'nearest' });
  $('#f').onclick = e => { const b = e.target.closest('button'); if (b) { todas = b === $('#f').lastElementChild; pinta(); } };
  $('#res').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.r) { posVeces = vista.scrollTop; perReceta = P.per; return ir('receta/' + encodeURIComponent(d.r)); }
    if (d.mas && !sumaVez(d.mas, m)) return aviso(`Ya están los ${P.dias} días. Quita una para agregar otra.`);
    if (d.menos) restaVez(d.menos, m);
    guardar('plan'); cuenta(); const caja = b.parentElement, v = vecesDe(d.mas || d.menos, m);
    caja.querySelector('b').textContent = v; caja.querySelector('[data-menos]').disabled = !v;
  };
}

function verElegir(arg) {
  limpiar(); const [a, m] = arg.split('/'), k = +a, P = E.plan; if (!(k >= 0 && k < 15) || !MOM.includes(m)) return ir('plan');
  let todas = false; const act = P.d[k][m];
  vista.innerHTML = `<h1>${m}, ${esc(nomDia(k))}</h1><input id="q" type="search" placeholder="Buscar: pollo, lentejas, rápido" aria-label="Buscar receta o ingrediente">
  <div class="filtros" id="f"></div>${act ? '<div class="acc"><button id="nada">Dejar sin elegir</button></div>' : ''}<div id="res"></div>`;
  const pon = n => { if (n) P.d[k][m] = n; else delete P.d[k][m]; guardar('plan'); history.back(); };
  const pinta = () => {
    $('#f').innerHTML = `<button aria-pressed="${!todas}">Para ${m.toLowerCase()}</button><button aria-pressed="${todas}">Todas, también tradicionales</button>`;
    const p = plano($('#q').value).split(/\s+/).filter(Boolean);
    const r = recetasOk().filter(x => (todas || x.m === m || x.t === 'Mis recetas') && p.every(w => plano(x.n + ' ' + (x.min <= 15 ? 'rapido ' : '') + x.i.map(y => y[0]).join(' ')).includes(w)));
    $('#res').innerHTML = r.map(filaReceta).join('') || '<p>Ninguna receta coincide. Prueba con «Todas».</p>';
    vista.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => pon(b.dataset.r); });
  };
  pinta(); $('#q').oninput = pinta;
  $('#f').onclick = e => { const b = e.target.closest('button'); if (b) { todas = b === $('#f').lastElementChild; pinta(); } };
  if (act) $('#nada').onclick = () => pon('');
}

// Desde una receta: elegir día y comida
function formPlan(r) {
  const P = E.plan; $('#alPlan').disabled = true;
  vista.insertAdjacentHTML('beforeend', `<div id="fp"><h2>Agregar al plan</h2><div class="dos"><div><label for="fd">Día</label><select id="fd">${Array.from({ length: P.dias }, (_, k) => `<option value="${k}">${esc(nomDia(k, true))}</option>`).join('')}</select></div><div><label for="fm">Comida</label><select id="fm">${MOM.map(m => `<option ${m === (r.m || 'Comida') ? 'selected' : ''}>${m}</option>`).join('')}</select></div></div><p class="nota" id="fn"></p><div class="acc"><button class="pri" id="fo">Poner en el plan</button></div></div>`);
  const nota = () => { const x = recetaDe(P.d[$('#fd').value][$('#fm').value]); $('#fn').textContent = x ? `Reemplaza a: ${x.n}` : ''; };
  const libre = P.d.findIndex((d, k) => k < P.dias && !recetaDe(d[$('#fm').value])); if (libre >= 0) $('#fd').value = libre;
  nota(); $('#fd').onchange = $('#fm').onchange = nota; $('#fp').scrollIntoView();
  $('#fo').onclick = () => { const m = $('#fm').value; P.d[$('#fd').value][m] = r.n; if (!P.mom.includes(m)) P.mom = MOM.filter(x => x === m || P.mom.includes(x)); if (guardar('plan')) { $('#fp').remove(); $('#alPlan').disabled = false; aviso('Agregada al plan'); } };
}

// ---- Lista del súper
function verSuper() {
  limpiar(); const P = E.plan, S = E.lista; if (P.dias === 7) tramo = 'todo';
  const [a, b] = { todo: [0, P.dias], uno: [0, 7], dos: [7, 15] }[tramo], grupos = listaCompra(comidasPlan(a, b), P.per);
  // Una marca vale mientras no haga falta más cantidad que la que se marcó
  const llave = n => tramo + '|' + n, ok = c => S.ok[llave(c.n)] !== undefined && S.ok[llave(c.n)] >= c.cant;
  const fila = (n, txt, si, at) => `<label class="marca"><input type="checkbox" ${at} ${si ? 'checked' : ''}><span>${esc(n)}</span><b>${esc(txt)}</b></label>`;
  const cuenta = () => { const t = grupos.flatMap(g => g.cosas), f = t.filter(c => !ok(c)).length + S.extra.filter(x => !x.ok).length; $('#falta').textContent = f ? `Faltan ${f} de ${t.length + S.extra.length}. Marca también lo que ya tienes en casa.` : t.length + S.extra.length ? 'Ya tienes todo.' : ''; };
  vista.innerHTML = `<h1>Lista del súper</h1><p>${P.dias === 7 ? '1 semana' : 'Quincena'}, ${P.per} ${P.per === 1 ? 'persona' : 'personas'}</p>
  ${P.dias === 15 ? `<div class="filtros" id="tr">${[['todo', 'Todo junto'], ['uno', 'Días 1 a 7'], ['dos', 'Días 8 a 15']].map(([v, t]) => `<button data-t="${v}" aria-pressed="${v === tramo}">${t}</button>`).join('')}</div>` : ''}
  <p class="nota" id="falta"></p>
  ${grupos.map(g => `<h2>${g.pasillo}</h2>${g.cosas.map(c => fila(c.n, c.txt, ok(c), `data-n="${esc(c.n)}" data-c="${c.cant}"`)).join('')}`).join('') || '<p>Tu plan no tiene comidas en estos días.</p>'}
  <h2>Otras cosas</h2>${S.extra.map((x, i) => `<div class="fila"><div>${fila(x.n, '', x.ok, `data-x="${i}"`)}</div><button class="q liso" data-q="${i}" aria-label="Quitar ${esc(x.n)}">Quitar</button></div>`).join('')}
  <label for="ex">Agregar algo más</label><div class="per"><input id="ex" maxlength="80" placeholder="Jabón, café"><button id="exOk">Agregar</button></div>
  <div class="acc"><button class="pri" id="env">Enviar lista</button><button id="des">Desmarcar todo</button></div>
  <div class="ali"><p>Las cantidades son para comprar en crudo, con cáscara o hueso, y están redondeadas hacia arriba. Son aproximadas.</p><p>Pollo, carne molida y pescado frescos: congela lo que no vayas a cocinar en 1 o 2 días.</p></div>`;
  cuenta();
  if ($('#tr')) $('#tr').onclick = e => { if (e.target.dataset.t) { tramo = e.target.dataset.t; verSuper(); } };
  vista.onchange = e => {
    const d = e.target.dataset, si = e.target.checked;
    if (d.n !== undefined) { if (si) S.ok[llave(d.n)] = +d.c; else delete S.ok[llave(d.n)]; } else if (d.x !== undefined) S.extra[d.x].ok = si; else return;
    guardar('lista'); cuenta();
  };
  vista.onclick = e => { const i = e.target.dataset.q; if (i === undefined) return; const y = vista.scrollTop, q = S.extra.splice(i, 1)[0]; guardar('lista'); verSuper(); vista.scrollTop = y; aviso('Se quitó ' + q.n, () => { S.extra.splice(i, 0, q); guardar('lista'); ir('super'); }); };
  const mas = () => { const n = $('#ex').value.trim(); if (!n) return aviso('Escribe qué quieres agregar.'); const y = vista.scrollTop; S.extra.push({ n, ok: false }); guardar('lista'); verSuper(); vista.scrollTop = y + 60; };
  $('#exOk').onclick = mas; $('#ex').onkeydown = e => { if (e.key === 'Enter') mas(); };
  $('#des').onclick = () => { const v = JSON.stringify(S); for (const k of Object.keys(S.ok)) if (k.startsWith(tramo + '|')) delete S.ok[k]; S.extra.forEach(x => { x.ok = false; }); guardar('lista'); verSuper(); aviso('Lista desmarcada', () => { E.lista = JSON.parse(v); guardar('lista'); ir('super'); }); };
  $('#env').onclick = () => {
    const t = textoLista(grupos, ok); if (!t) return aviso('No falta nada por comprar.');
    if (window.Pantalla?.compartir) window.Pantalla.compartir(t); else navigator.clipboard.writeText(t).then(() => aviso('Lista copiada'), () => aviso('No se pudo copiar'));
  };
}
function textoLista(grupos, ok) {
  const r = grupos.map(g => [g.pasillo, g.cosas.filter(c => !ok(c)).map(c => `- ${c.n}: ${c.txt}`)]), x = E.lista.extra.filter(y => !y.ok).map(y => '- ' + y.n);
  if (x.length) r.push(['Otras cosas', x]);
  const s = r.filter(y => y[1].length).map(([p, c]) => `*${p}*\n${c.join('\n')}`).join('\n\n');
  return s && `Lista del súper (${E.plan.per} ${E.plan.per === 1 ? 'persona' : 'personas'})\n\n${s}`;
}
pintar();
