'use strict';
// Convierte los gramos de receta (cocidos y limpios) en lo que se compra (crudo, con cáscara o hueso).
// Ingrediente: [qué comprar, pasillo, factor de compra, modo, peso por unidad, singular, plural]
// Modos: k = peso, p = piezas, m = líquido. Los factores son rendimientos aproximados de cocina.
const PASILLOS = ['Frutas y verduras', 'Carnes y pescados', 'Lácteos y huevo', 'Tortillas y pan', 'Abarrotes', 'Despensa', 'Otros'];
const COMPRA = (() => {
  const V = PASILLOS[0], C = PASILLOS[1], L = PASILLOS[2], T = PASILLOS[3], A = PASILLOS[4], D = PASILLOS[5];
  const pz = ['pieza', 'piezas'];
  return {
    // Frutas y verduras
    'Tomate crudo': ['Tomate', V, 1.05, 'p', 120, ...pz], 'Cebolla cruda': ['Cebolla blanca', V, 1.12, 'p', 180, ...pz],
    'Cebolla morada': ['Cebolla morada', V, 1.12, 'p', 180, ...pz], 'Pepino con cáscara': ['Pepino', V, 1.05, 'p', 300, ...pz],
    'Zanahoria cruda': ['Zanahoria', V, 1.15, 'p', 80, ...pz], 'Zanahoria cocida': ['Zanahoria', V, 1.25, 'p', 80, ...pz],
    'Calabacita cocida': ['Calabacita', V, 1.15, 'p', 200, ...pz], 'Chayote cocido': ['Chayote', V, 1.3, 'p', 300, ...pz],
    'Brócoli cocido sin sal': ['Brócoli', V, 1.3, 'k'], 'Ejotes cocidos sin sal': ['Ejotes', V, 1.1, 'k'],
    'Chaya cocida': ['Chaya (o espinaca)', V, 1.5, 'k'], 'Nopales cocidos': ['Nopales limpios', V, 1.4, 'k'],
    'Champiñones cocidos': ['Champiñones', V, 1.6, 'k'], 'Repollo crudo': ['Repollo', V, 1.15, 'k'], 'Repollo cocido': ['Repollo', V, 1.3, 'k'],
    'Lechuga romana': ['Lechuga romana', V, 1.15, 'p', 400, ...pz], 'Espinaca cruda': ['Espinaca', V, 1.1, 'k'],
    'Berenjena cocida': ['Berenjena', V, 1.3, 'p', 350, ...pz], 'Rábano': ['Rábano', V, 1.1, 'k'], 'Jícama': ['Jícama', V, 1.2, 'p', 500, ...pz],
    'Pimiento verde': ['Pimiento verde', V, 1.2, 'p', 160, ...pz], 'Pimiento rojo': ['Pimiento rojo', V, 1.2, 'p', 160, ...pz],
    'Chile xcatic': ['Chile xcatic', V, 1.1, 'p', 35, ...pz], 'Ajo': ['Ajo', V, 1.15, 'p', 40, 'cabeza', 'cabezas'],
    'Cilantro': ['Cilantro', V, 1.3, 'p', 60, 'manojo', 'manojos'], 'Epazote': ['Epazote', V, 1.3, 'p', 40, 'manojo', 'manojos'],
    'Tomate verde (tomatillo)': ['Tomate verde', V, 1.1, 'k'], 'Apio crudo': ['Apio', V, 1.15, 'p', 60, 'tallo', 'tallos'],
    'Calabaza local cocida': ['Calabaza local', V, 1.4, 'k'], 'Elote cocido': ['Elote', V, 1, 'p', 103, ...pz],
    'Papa cocida': ['Papa', V, 1.15, 'p', 150, ...pz], 'Camote cocido': ['Camote', V, 1.25, 'p', 250, ...pz],
    'Plátano macho cocido': ['Plátano macho', V, 1.5, 'p', 280, ...pz], 'Plátano macho frito': ['Plátano macho', V, 1.7, 'p', 280, ...pz],
    'Jugo de limón / naranja agria': ['Limón (o naranja agria)', V, 2.5, 'p', 60, ...pz],
    'Papaya': ['Papaya', V, 1.5, 'k'], 'Manzana con cáscara': ['Manzana', V, 1, 'p', 182, ...pz], 'Plátano': ['Plátano', V, 1.5, 'p', 177, ...pz],
    'Guayaba': ['Guayaba', V, 1.1, 'p', 60, ...pz], 'Mango': ['Mango', V, 1.5, 'p', 300, ...pz], 'Pitahaya': ['Pitahaya', V, 1.6, 'p', 400, ...pz],
    'Piña': ['Piña', V, 1.9, 'p', 1500, ...pz], 'Fresas': ['Fresas', V, 1.05, 'k'], 'Aguacate': ['Aguacate', V, 1.4, 'p', 200, ...pz],
    'Acelga cocida': ['Acelga', V, 1.4, 'k'], 'Coliflor cocida': ['Coliflor', V, 1.3, 'k'], 'Chile poblano': ['Chile poblano', V, 1.1, 'p', 100, ...pz],
    'Naranja': ['Naranja', V, 1.4, 'p', 200, ...pz], 'Mandarina': ['Mandarina', V, 1.35, 'p', 115, ...pz], 'Pera': ['Pera', V, 1.05, 'p', 180, ...pz],
    'Melón': ['Melón', V, 1.8, 'k'], 'Sandía': ['Sandía', V, 1.6, 'k'],
    // Carnes y pescados
    'Huachinango o pargo cocido': ['Filete de pescado blanco (huachinango o tilapia)', C, 1.25, 'k'], 'Res molida 90/10': ['Carne de res molida, 90 % magra', C, 1.3, 'k'],
    'Pechuga de pollo a la plancha': ['Pechuga de pollo sin hueso', C, 1.3, 'k'], 'Muslo de pollo sin piel': ['Muslo de pollo con hueso', C, 1.9, 'k'],
    'Muslo de pollo con piel': ['Muslo de pollo con hueso', C, 1.6, 'k'], 'Pavo fresco cocido': ['Pechuga de pavo fresca', C, 1.35, 'k'],
    'Pavo molido': ['Pavo molido', C, 1.3, 'k'], 'Tilapia a la plancha': ['Filete de tilapia', C, 1.25, 'k'], 'Salmón al horno': ['Filete de salmón', C, 1.25, 'k'],
    'Mero cocido': ['Filete de mero', C, 1.25, 'k'], 'Cazón (tiburón) crudo': ['Cazón', C, 1, 'k'], 'Pulpo cocido': ['Pulpo crudo', C, 2, 'k'],
    'Camarón cocido': ['Camarón crudo pelado', C, 1.25, 'k'], 'Lomo de cerdo magro (filete) asado': ['Filete o lomo de cerdo magro', C, 1.35, 'k'],
    'Pierna de cerdo magra asada': ['Pierna de cerdo magra', C, 1.35, 'k'], 'Paleta de cerdo asada': ['Paleta de cerdo', C, 1.5, 'k'],
    'Chuleta de cerdo asada': ['Chuleta de cerdo con hueso', C, 1.7, 'k'], 'Panceta de cerdo (castacán) cruda': ['Panceta de cerdo', C, 1, 'k'],
    'Carne de cerdo molida': ['Carne de cerdo molida', C, 1.3, 'k'], 'Patitas de cerdo': ['Patitas de cerdo', C, 2, 'k'],
    'Bistec de res magro': ['Bistec de res magro', C, 1.35, 'k'], 'Mondongo (panza de res)': ['Mondongo', C, 1.6, 'k'],
    'Longaniza de Valladolid': ['Longaniza de Valladolid', C, 1.1, 'k'], 'Jamón de cerdo': ['Jamón de cerdo', C, 1, 'k'], 'Tofu firme': ['Tofu firme', C, 1, 'k'],
    // Lácteos y huevo
    'Huevo entero': ['Huevo', L, 1, 'p', 50, ...pz], 'Huevo cocido': ['Huevo', L, 1, 'p', 50, ...pz], 'Huevo frito': ['Huevo', L, 50 / 46, 'p', 50, ...pz],
    'Claras': ['Huevo', L, 50 / 33, 'p', 50, ...pz], 'Queso panela': ['Queso panela', L, 1, 'k'], 'Queso fresco': ['Queso fresco', L, 1, 'k'],
    'Queso de bola (Edam)': ['Queso de bola (Edam)', L, 1, 'k'], 'Cottage bajo en sodio': ['Queso cottage bajo en sodio', L, 1, 'k'],
    'Yogur griego natural 0%': ['Yogur griego natural sin azúcar', L, 1, 'k'], 'Leche descremada': ['Leche descremada', L, .97, 'm'], 'Mantequilla': ['Mantequilla', L, 1, 'k'],
    'Requesón': ['Requesón bajo en sodio', L, 1, 'k'],
    // Tortillas y pan
    'Tortilla integral': ['Tortilla integral', T, 1, 'p', 45, ...pz],
    'Tortilla de maíz': ['Tortilla de maíz', T, 1, 'p', 25, ...pz], 'Pan integral': ['Pan integral', T, 1, 'p', 30, 'rebanada', 'rebanadas'],
    'Bolillo / pan francés': ['Pan francés o bolillo', T, 1, 'p', 70, ...pz], 'Tostada de maíz frita': ['Tostadas de maíz', T, 1, 'p', 12, ...pz],
    // Abarrotes
    'Frijol bayo o pinto cocido sin sal': ['Frijol bayo seco', A, .42, 'k', 240], 'Ibes (frijol blanco) cocidos sin sal': ['Ibes o frijol blanco, secos', A, .42, 'k', 240],
    'Amaranto cocido': ['Amaranto en grano', A, .35, 'k'], 'Semilla de girasol sin sal': ['Semillas de girasol sin sal', A, 1, 'k'], 'Cacahuates tostados sin sal': ['Cacahuates sin sal', A, 1, 'k'],
    'Tahini': ['Tahini sin sal', A, 1, 'k'], 'Chile ancho seco': ['Chile ancho seco', A, 1.2, 'p', 17, ...pz], 'Polvo para hornear': ['Polvo para hornear', D, 1, 'k'],
    'Atún en agua sin sal añadida': ['Atún en agua, bajo en sodio', A, 1, 'p', 100, 'lata', 'latas'], 'Sardinas en agua sin sal añadida': ['Sardinas en agua', A, 1, 'p', 85, 'lata', 'latas'],
    'Frijol negro cocido sin sal': ['Frijol negro seco', A, .42, 'k', 240], 'Espelón cocido sin sal': ['Espelón seco', A, .42, 'k'], 'Lentejas cocidas sin sal': ['Lentejas secas', A, .42, 'k'],
    'Garbanzos cocidos sin sal': ['Garbanzo seco', A, .45, 'k', 240], 'Frijol refrito de lata': ['Frijol refrito de lata', A, 1, 'k'],
    'Edamame': ['Edamame congelado, sin vaina', A, 1.05, 'k'], 'Chícharos cocidos': ['Chícharo congelado', A, 1.05, 'k'],
    'Avena en hojuelas seca': ['Avena en hojuelas', A, 1, 'k'], 'Arroz integral cocido': ['Arroz integral', A, .4, 'k'], 'Arroz blanco cocido': ['Arroz blanco', A, .36, 'k'],
    'Quinoa cocida': ['Quinoa', A, .36, 'k'], 'Pasta integral cocida': ['Pasta integral', A, .45, 'k'], 'Harina de maíz nixtamalizada': ['Harina de maíz para tortillas', A, 1, 'k'],
    'Harina de trigo': ['Harina de trigo', A, 1, 'k'], 'Galletas saladas': ['Galletas saladas', A, 1, 'k'], 'Palomitas naturales': ['Maíz palomero', A, 1.05, 'k'], 'Totopos salados': ['Totopos', A, 1, 'k'],
    'Almendras sin sal': ['Almendras sin sal', A, 1, 'k'], 'Nueces sin sal': ['Nueces sin sal', A, 1, 'k'], 'Chía seca': ['Chía', A, 1, 'k'], 'Linaza molida': ['Linaza molida', A, 1, 'k'],
    'Pepitas sin sal': ['Pepitas sin sal', A, 1, 'k'], 'Pepita molida': ['Pepita molida', A, 1, 'k'], 'Ajonjolí': ['Ajonjolí', A, 1, 'k'], 'Pasas': ['Pasas', A, 1, 'k'],
    'Crema de cacahuate': ['Crema de cacahuate sin azúcar', A, 1, 'k'], 'Caldo de pollo casero': ['Caldo de pollo sin sal', A, 1, 'm'],
    'Gelatina preparada con azúcar': ['Gelatina en polvo con azúcar, para 1 litro', A, 1, 'p', 1000, 'sobre', 'sobres'], 'Gelatina sin azúcar': ['Gelatina en polvo sin azúcar, para 1 litro', A, 1, 'p', 1000, 'sobre', 'sobres'],
    // Despensa: suele haber en casa
    'Aceite de oliva': ['Aceite de oliva', D, 1.09, 'm'], 'Aceite de canola': ['Aceite de canola', D, 1.09, 'm'], 'Aceite de soya': ['Aceite de soya', D, 1.09, 'm'],
    'Manteca de cerdo': ['Manteca de cerdo', D, 1, 'k'], 'Aceitunas verdes': ['Aceitunas verdes', D, 1, 'k'], 'Alcaparras': ['Alcaparras', D, 1, 'k'],
    'Sal de mesa': ['Sal', D, 1, 'k'], 'Consomé de pollo en polvo': ['Consomé de pollo en polvo', D, 1, 'k'], 'Salsa de soya': ['Salsa de soya', D, .85, 'm'], 'Mostaza': ['Mostaza', D, 1, 'k'],
    'Recado rojo en pasta': ['Recado rojo', D, 1, 'k'], 'Vinagre blanco': ['Vinagre blanco', D, 1, 'm'], 'Comino': ['Comino', D, 1, 'k'], 'Canela molida': ['Canela molida', D, 1, 'k'], 'Azúcar': ['Azúcar', D, 1, 'k']
  };
})();

// Cosas que los pasos mencionan y no llevan cantidad
const AL_GUSTO = [[/chile(?!s? (en polvo|poblano|ancho))/i, 'Chile verde fresco', PASILLOS[0]], [/chipotle/i, 'Chile chipotle', PASILLOS[4]], [/chile en polvo/i, 'Chile en polvo puro, sin sal', PASILLOS[5]],
  [/pimienta/i, 'Pimienta', PASILLOS[5]], [/aluminio|hoja de plátano/i, 'Papel aluminio u hoja de plátano', PASILLOS[5]],
  [/lim[oó]n/i, 'Limón (o naranja agria)', PASILLOS[0]], [/\bajo\b(?! en polvo)/i, 'Ajo', PASILLOS[0]], [/ajo en polvo/i, 'Ajo en polvo, sin sal', PASILLOS[5]], [/cilantro/i, 'Cilantro', PASILLOS[0]],
  [/epazote/i, 'Epazote', PASILLOS[0]], [/albahaca/i, 'Albahaca', PASILLOS[0]], [/perejil/i, 'Perejil', PASILLOS[0]], [/hierbabuena|menta/i, 'Hierbabuena o menta', PASILLOS[0]], [/jengibre/i, 'Jengibre', PASILLOS[0]],
  [/comino/i, 'Comino', PASILLOS[5]], [/canela/i, 'Canela molida', PASILLOS[5]], [/orégano/i, 'Orégano', PASILLOS[5]], [/p[aá]prika/i, 'Páprika', PASILLOS[5]], [/curry/i, 'Curry sin sal', PASILLOS[5]], [/laurel/i, 'Laurel', PASILLOS[5]],
  [/romero/i, 'Romero', PASILLOS[5]], [/tomillo/i, 'Tomillo', PASILLOS[5]], [/eneldo/i, 'Eneldo', PASILLOS[5]], [/vainilla/i, 'Vainilla sin azúcar', PASILLOS[5]], [/nuez moscada/i, 'Nuez moscada', PASILLOS[5]]];

// Redondea hacia arriba, para que no falte
function textoCompra(g, modo, u, sing, plur) {
  if (modo === 'p') {
    const n = Math.max(1, Math.ceil(redondear(g / u, 4) - .05));
    return { n, txt: `${n} ${n === 1 ? sing : plur}` };
  }
  const paso = g <= 50 ? 5 : g <= 1000 ? 50 : 100, x = Math.max(5, Math.ceil(redondear(g / paso, 4)) * paso), l = modo === 'm';
  return { n: x, txt: x >= 1000 ? `${(x / 1000).toLocaleString('es-MX', { maximumFractionDigits: 1 })} ${l ? (x === 1000 ? 'litro' : 'litros') : 'kg'}` : `${x} ${l ? 'ml' : 'g'}` };
}

// comidas: lista de recetas (repetidas si se comen varias veces). Devuelve [{pasillo, cosas:[{n, g, cant, txt}]}]
function listaCompra(comidas, personas) {
  const m = new Map();
  for (const r of comidas) for (const [ing, g] of r.i) {
    if (!(g > 0)) continue;
    const [n, pas, f, modo, u, s, p] = Object.hasOwn(COMPRA, ing) ? COMPRA[ing] : [ing, 'Otros', 1, 'k'];
    const x = m.get(n) || { n, pas, g: 0, modo, u, s, p }; x.g += g * f * personas; x.f = f; m.set(n, x);
  }
  const cosas = [...m.values()].map(x => { const t = textoCompra(x.g, x.modo, x.u, x.s, x.p); if (x.modo === 'k' && x.u) { const c = Math.max(1, Math.ceil(redondear(x.g / x.f / x.u, 4) - .1)); t.txt += ` o ${c} ${c === 1 ? 'lata' : 'latas'}`; } if (x.modo === 'p' && x.g >= 1000 && (x.pas === PASILLOS[0] || x.n === 'Tortilla de maíz')) t.txt += `, unos ${(Math.ceil(x.g / 100) / 10).toLocaleString('es-MX')} kg`; return { n: x.n, pas: x.pas, g: x.g, cant: t.n, txt: t.txt }; });
  const pasos = comidas.map(r => (r.h || []).join(' ')).join(' ');
  for (const [re, n, pas] of AL_GUSTO) if (re.test(pasos) && !m.has(n)) cosas.push({ n, pas, g: 0, cant: 0, txt: 'al gusto' });
  return PASILLOS.map(pasillo => ({ pasillo, cosas: cosas.filter(c => c.pas === pasillo).sort((a, b) => a.n.localeCompare(b.n, 'es')) })).filter(p => p.cosas.length);
}
