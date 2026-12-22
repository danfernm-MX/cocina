// Reglas de calificación. Son las mismas del Excel (hoja Inicio).
// v = [kcal, proteína, carbohidratos, azúcar libre, grasa, saturada, trans, fibra, sodio, colesterol] por 100 g
'use strict';
const REGLA = { alAma: .10, alRojo: .20, plAma: .30, plRojo: .40, buena: .25 };
const AJUSTE_BASE = { kcal: 2000, pctSat: 6, sodio: 2300 };

function limites(a) {
  return { kcal: a.kcal, sat: a.kcal * a.pctSat / 100 / 9, trans: a.kcal * .01 / 9, sodio: a.sodio, azucar: a.kcal * .1 / 4, fibra: a.kcal * 14 / 1000 };
}
function redondear(x, d) { const f = 10 ** d; return Math.round((x + Number.EPSILON) * f) / f; }
function sumar(ings, buscar) {
  const t = Array(10).fill(0);
  for (const [n, g] of ings) { const a = buscar(n); if (a) a.v.forEach((x, i) => { t[i] += (x || 0) * g / 100; }); }
  return t;
}
function partes(t, L) {
  return { kcal: t[0] / L.kcal, azucar: t[3] / L.azucar, sat: t[5] / L.sat, trans: t[6] / L.trans, fibra: t[7] / L.fibra, sodio: t[8] / L.sodio };
}
function calificar(t, L, plato, alcohol) {
  const p = partes(t, L), ama = plato ? REGLA.plAma : REGLA.alAma, rojo = plato ? REGLA.plRojo : REGLA.alRojo;
  const satCuenta = t[5] / Math.max(t[4], .01) > REGLA.buena;
  const motivos = [];
  if (p.sat >= rojo || (p.sat >= ama && satCuenta)) motivos.push('sat');
  if (p.sodio >= ama) motivos.push('sodio');
  if (p.azucar >= ama) motivos.push('azucar');
  if (p.trans >= ama) motivos.push('trans');
  if (plato && p.kcal >= REGLA.plRojo) motivos.push('kcal');
  if (alcohol) motivos.push('alcohol');
  const esRojo = ['sat', 'sodio', 'azucar', 'trans'].some(k => p[k] >= rojo);
  return { color: esRojo ? 'ROJO' : motivos.length ? 'AMARILLO' : 'VERDE', motivos, p };
}
// Un alimento por porción se redondea igual que en la hoja Catalogo.
function calificarAlimento(a, g, L) {
  const dec = [0, 1, 1, 1, 1, 1, 2, 1, 0, 0];
  return calificar(a.v.map((x, i) => redondear((x || 0) * g / 100, dec[i])), L, false, a.c === 'Alcohol');
}
// Ingrediente que más aporta a un nutriente
function culpable(ings, i, buscar) {
  let mejor = null, max = 0;
  for (const [n, g] of ings) { const a = buscar(n), x = a ? (a.v[i] || 0) * g : 0; if (x > max) { max = x; mejor = a; } }
  return mejor;
}
