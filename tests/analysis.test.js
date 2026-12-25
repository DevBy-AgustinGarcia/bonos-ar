'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const E = require('../engine.js');
const A = require('../analysis.js');
const { cerca, conHora } = require('./util.js');

// Fila mínima como las que arma la página: r.b es la entrada del catálogo.
const fila = (tk, b, r = {}) => ({ tk, b: { group: 'LETRAS', curr: 'ARS', issuer: 'Nación', ...b }, mat: '2027-01-01', md: 1, tir: 0.3, price: 100, days: 365, ...r });
const PLANA = [[0.1, 0.32], [5, 0.32]];  // tasa fija de 32% a cualquier plazo

describe('interp', () => {
  const C = [[1, 10], [3, 30]];
  for (const [x, esperado, caso] of [
    [2, 20, 'entre dos puntos interpola'],
    [3, 30, 'en el último punto devuelve su valor'],
    [0.5, 10, 'antes del primero es plana'],
    [3.3, 30, 'hasta 10% más allá del último es plana'],
    [3.31, null, 'más allá del 10% no hay dato'],
    [null, null, 'sin plazo no hay dato'],
  ]) test(caso, () => assert.equal(A.interp(C, x), esperado));
  test('curva vacía no da dato', () => assert.equal(A.interp([], 1), null));
});

describe('fixedCurve', () => {
  test('ordena por duration', () =>
    assert.deepEqual(A.fixedCurve([fila('B', {}, { md: 2, tir: 0.4 }), fila('A', {}, { md: 1, tir: 0.3 })]), [[1, 0.3, 'A'], [2, 0.4, 'B']]));
  for (const [caso, f] of [
    ['otro grupo', fila('X', { group: 'CER' })],
    ['otra moneda', fila('X', { curr: 'USD' })],
    ['sin TIR', fila('X', {}, { tir: null })],
    ['TIR negativa', fila('X', {}, { tir: -0.1 })],
    ['TIR de 300% o más', fila('X', {}, { tir: 3 })],
    ['sin duration', fila('X', {}, { md: 0 })],
  ]) test(`descarta: ${caso}`, () => assert.deepEqual(A.fixedCurve([f]), []));
});

describe('tasas implícitas', () => {
  test('inflación: (1 + fija) / (1 + real) − 1', () => {
    const [r] = A.inflation([fila('TX', { group: 'CER' }, { tir: 0.1 })], PLANA);
    cerca(r.be, 0.2); cerca(r.monthly, 0.0153094705);  // 1,2^(1/12) − 1
  });
  test('inflación: ignora los CER que no son de Nación', () =>
    assert.deepEqual(A.inflation([fila('PBA', { group: 'CER', issuer: 'PBA' })], PLANA), []));
  test('inflación: fuera de la curva fija queda en null', () => {
    const [r] = A.inflation([fila('TX', { group: 'CER' }, { md: 9 })], PLANA);
    assert.equal(r.be, null); assert.equal(r.monthly, null);
  });
  test('devaluación y dólar de equilibrio a un año', () => {
    const [r] = A.devaluation([fila('DL', { group: 'DL' }, { tir: 0.1 })], PLANA, 1000);
    cerca(r.dev, 0.2); cerca(r.fx, 1200);
  });

  const INDICES = { cer: [['2025-01-01', 100]], tamar: [['2025-01-01', 30]], badlar: [['2025-01-01', 25]], a3500: [['2025-01-01', 1000]] };
  const ctx = conHora('2026-07-01T15:00:00Z', () => E.makeContext(INDICES, E.D('2026-07-01')));
  const T = { kind: 'cap_tamar', group: 'TAMAR', curr: 'ARS', issuer: 'Nación', issue: '2026-01-01', mat: '2027-01-01', spread: 0 };
  const tamar = (b, precio) => { const v = E.value(b, precio, ctx); return { tk: 'T', b, price: precio, mat: b.mat, tir: v.tir, md: v.md }; };
  test('TAMAR de equilibrio: revaluado a esa tasa, el bono rinde la fija', () => {
    const r = tamar(T, 110), [o] = A.tamarBreakeven([r], PLANA, ctx, E);
    cerca(E.value(T, 110, { ...ctx, tamarNow: o.be }).tir, 0.32, 1e-6); assert.equal(o.now, 30);
  });
  test('TAMAR de equilibrio: null si ninguna tasa entre 0 y 150 alcanza', () =>
    assert.equal(A.tamarBreakeven([tamar(T, 110)], [[0.1, 50], [5, 50]], ctx, E)[0].be, null));
  test('TAMAR de equilibrio: un bono BADLAR se compara con la BADLAR', () => {
    const b = { ...T, kind: 'float', index: 'BADLAR', dc: 'ACT/365', pay: ['2027-01-01'], amort: [['2027-01-01', 100]] };
    const [o] = A.tamarBreakeven([tamar(b, 100)], PLANA, ctx, E);
    assert.equal(o.now, 25); assert.equal(o.index, 'BADLAR');
  });
});

describe('hard dólar', () => {
  const hd = (tk, tir, r = {}) => fila(tk, { group: 'HD', curr: 'USD' }, { tir, vol: 100, ...r });
  test('spread de ley en puntos básicos', () => {
    const [p, ...resto] = A.lawSpread([hd('AL30', 0.12), hd('GD30', 0.10)]);
    cerca(p.bps, 200, 1e-6); assert.equal(resto.length, 0);
  });
  test('spread de ley: sin el par no hay fila', () => assert.deepEqual(A.lawSpread([hd('AL30', 0.12)]), []));

  const UST = { date: '2026-12-24', curve: [[0.5, 4], [10, 4]] };  // 4% semestral = 4,04% efectiva
  test('riesgo país: spread contra el Tesoro en efectiva anual', () => {
    const r = A.countryRisk([hd('GD30', 0.1404)], UST);
    cerca(r.embi, 1000, 1e-6); assert.equal(r.date, '2026-12-24');
  });
  test('riesgo país: solo promedian los Globales', () =>
    cerca(A.countryRisk([hd('GD30', 0.1404), hd('AL30', 0.2404)], UST).embi, 1000, 1e-6));
  test('riesgo país: un Global con 5% del volumen máximo cuenta', () =>
    cerca(A.countryRisk([hd('GD30', 0.1404), hd('GD35', 0.1604, { vol: 5 })], UST).embi, 1100, 1e-6));
  test('riesgo país: un Global con menos del 5% no cuenta', () =>
    cerca(A.countryRisk([hd('GD30', 0.1404), hd('GD35', 0.1604, { vol: 4 })], UST).embi, 1000, 1e-6));
  test('riesgo país: sin curva del Tesoro no hay dato', () => assert.deepEqual(A.countryRisk([hd('GD30', 0.1)], null), { rows: [], embi: null }));
  test('riesgo país: sin Globales no hay promedio', () => assert.equal(A.countryRisk([hd('AL30', 0.1)], UST).embi, null));
});

describe('escenarios', () => {
  const settle = E.D('2026-01-01'), flujo = [{ date: E.D('2027-01-01'), amt: 110 }];
  test('yieldOf encuentra la TIR', () => cerca(A.yieldOf(flujo, 100, settle, E), 0.10));
  test('yieldOf sin flujo o sin precio da null', () => {
    assert.equal(A.yieldOf([], 100, settle, E), null); assert.equal(A.yieldOf(flujo, 0, settle, E), null);
  });
  test('rateShock: subir la tasa baja el precio', () => {
    const [r] = A.rateShock([fila('L', {}, { flows: flujo, tir: 0.10, md: 0.9 })], 'LETRAS', 1000, settle, E);
    cerca(r.px, 110 / 1.2); cerca(r.chg, 110 / 1.2 / 100 - 1); cerca(r.approx, -0.09);
  });
  test('rateShock: con 0 puntos el precio no cambia', () =>
    cerca(A.rateShock([fila('L', {}, { flows: flujo, tir: 0.10 })], 'LETRAS', 0, settle, E)[0].px, 100));

  const cer = fila('TX', { group: 'CER' }, { flows: flujo, tir: 0.10 }), CER = [['2025-12-01', 90], ['2025-12-18', 100]];
  test('cerScenario: sin inflación la TIR en pesos es la real', () => {
    const [r] = A.cerScenario([cer], PLANA, CER, settle, 0, E);
    cerca(r.tirNom, 0.10); cerca(r.diff, -2200, 1e-4); cerca(r.total, 110);
  });
  test('cerScenario: la inflación supuesta sube el pago', () =>
    // rezago de 10 hábiles: del 18/12/2025 al 18/12/2026, 365 días = 12 meses al 2%
    cerca(A.cerScenario([cer], PLANA, CER, settle, 0.02, E)[0].total, 110 * Math.pow(1.02, 12), 1e-6));
});

describe('comparar', () => {
  const banco = (entidad, tna30, tasas = []) => ({ entidad, tna30, tasas });
  const mm = (fondo, tea, dias = 7) => ({ fondo, tea, tna: tea, dias });
  const ids = o => A.compare({ rows: [], tasas: null, idx: null, days: 90, cer: null, ...o }).map(x => x.id);

  test('bankRate usa el plazo publicado más largo que no supere al pedido', () => {
    const r = A.bankRate(banco('X', 0.3, [[30, 0.30], [60, 0.31], [180, 0.35]]), 90);
    assert.equal(r.p, 60); assert.equal(r.tna, 0.31); cerca(r.tea, Math.pow(1 + 0.31 * 60 / 365, 365 / 60) - 1);
  });
  test('bankRate con el plazo exacto lo usa', () => assert.equal(A.bankRate(banco('X', 0.3, [[90, 0.33]]), 90).tna, 0.33));
  test('bankRate sin plazo que sirva usa la tasa a 30 días', () => {
    const r = A.bankRate(banco('X', 0.3, [[180, 0.35]]), 90);
    assert.equal(r.p, 30); assert.equal(r.tna, 0.3);
  });

  test('sin datos no hay alternativas', () => assert.deepEqual(ids({}), []));
  test('ordena de mayor a menor TEA', () => {
    const r = A.compare({ rows: [fila('S1', { kind: 'cap_fixed' }, { tir: 0.5, days: 90 })], idx: { pases1d: [['2026-12-24', 20]] },
                          tasas: { plazoFijo: [banco('Banco De La Nacion Argentina', 0.3), banco('Otro', 0.4)] }, days: 90 });
    assert.deepEqual(r.map(x => x.id), ['lecap', 'pf-best', 'pf-med', 'pf-bna', 'caucion']);
  });
  test('la mediana de una cantidad par es el promedio de las dos del medio', () => {
    const r = A.compare({ rows: [], tasas: { plazoFijo: [banco('A', 0.2), banco('B', 0.4)] }, days: 30 }).find(x => x.id === 'pf-med');
    cerca(r.tna, 0.3);
  });
  test('el mejor money market se muestra con 5 días de historia', () =>
    assert.deepEqual(ids({ tasas: { mm: [mm('A', 0.3, 5)] } }).sort(), ['mm-best', 'mm-med']));
  test('el mejor money market se oculta con 4 días', () => assert.deepEqual(ids({ tasas: { mm: [mm('A', 0.3, 4)] } }), ['mm-med']));
  test('CER fuera del plazo de la curva no aparece', () =>
    assert.deepEqual(ids({ cer: [{ md: 0.1, tirNom: 0.3 }], days: 365 }), []));

  // Comportamiento actual fijado; el correcto está al lado, pendiente de arreglo.
  test('HOY: si ningún fondo tiene TEA válida, compare tira un error', () =>
    assert.throws(() => ids({ tasas: { mm: [mm('A', 0)] } }), TypeError));
  test('si ningún fondo tiene TEA válida, no aparece money market', { skip: 'bug: reduce sobre una lista vacía' }, () =>
    assert.deepEqual(ids({ tasas: { mm: [mm('A', 0)] } }), []));
});
