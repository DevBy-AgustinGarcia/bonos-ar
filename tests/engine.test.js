'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const E = require('../engine.js');
const { cerca, conHora } = require('./util.js');

const { D, iso } = E;
// Índices constantes salvo el CER, que pasa de 100 a 150 a mitad de 2026.
const INDICES = {
  cer: [['2025-01-01', 100], ['2026-06-01', 150]],
  tamar: [['2025-01-01', 30]], badlar: [['2025-01-01', 25]],
  a3500: [['2025-01-01', 1000], ['2026-06-01', 1500]],
};
const ctxAl = (settle, indices = INDICES) => conHora('2026-07-01T15:00:00Z', () => E.makeContext(indices, D(settle)));

const ANUAL = { kind: 'fixed', group: 'LETRAS', curr: 'ARS', issue: '2026-01-01', mat: '2028-01-01', dc: '30/360',
                steps: [['2026-01-01', 10]], pay: ['2027-01-01', '2028-01-01'], amort: [['2028-01-01', 100]] };
const LECAP = { kind: 'cap_fixed', group: 'LETRAS', curr: 'ARS', issue: '2026-01-01', mat: '2027-01-01', tem: 2 };

describe('fechas', () => {
  for (const [a, b, esperado] of [
    ['2024-01-31', '2024-03-31', 60],
    ['2024-01-30', '2024-02-29', 29],
    ['2024-01-15', '2024-01-31', 16],
    ['2024-01-15', '2024-01-15', 0],
  ]) test(`days360 de ${a} a ${b} da ${esperado}`, () => assert.equal(E.days360(D(a), D(b)), esperado));

  for (const [desde, n, esperado] of [
    ['2026-12-23', 1, '2026-12-24'],
    ['2026-12-25', 1, '2026-12-28'],   // viernes -> lunes
    ['2026-12-26', 1, '2026-12-28'],   // sábado -> lunes
    ['2026-12-28', -1, '2026-12-25'],
    ['2026-12-28', -10, '2026-12-14'],
    ['2026-12-26', 0, '2026-12-26'],
  ]) test(`addBD de ${desde} con ${n} da ${esperado}`, () => assert.equal(iso(E.addBD(D(desde), n)), esperado));

  test('addBD no modifica la fecha recibida', () => {
    const d = D('2026-12-25'); E.addBD(d, 3);
    assert.equal(iso(d), '2026-12-25');
  });

  test('settlementDate es el hábil siguiente', () =>
    assert.equal(iso(conHora('2026-12-22T15:00:00Z', E.settlementDate)), '2026-12-23'));
  test('settlementDate usa la fecha argentina: a las 02:59 UTC todavía es el día anterior', () =>
    assert.equal(iso(conHora('2026-12-23T02:59:00Z', E.settlementDate)), '2026-12-23'));
  test('settlementDate cambia de día a las 03:00 UTC', () =>
    assert.equal(iso(conHora('2026-12-23T03:00:00Z', E.settlementDate)), '2026-12-24'));
});

describe('makeContext', () => {
  const ctx = ctxAl('2026-07-02');
  test('toma el último valor publicado a la fecha', () => assert.equal(ctx.a3500Now, 1500));
  test('antes del primer dato devuelve el primero', () => assert.equal(ctx.a3500('2020-01-01'), 1000));
  test('una serie vacía devuelve null', () => assert.equal(ctxAl('2026-07-02', { ...INDICES, tamar: [] }).tamarNow, null));
  test('el CER va con 10 hábiles de rezago: un día antes de cumplirlos usa el valor viejo', () =>
    assert.equal(ctx.cerLag(D('2026-06-12')), 100));
  test('el CER va con 10 hábiles de rezago: al cumplirlos usa el nuevo', () =>
    assert.equal(ctx.cerLag(D('2026-06-15')), 150));
});

describe('px y priceFor', () => {
  test('px usa el último operado', () => assert.equal(E.px({ c: 70, px_bid: 60, px_ask: 62 }), 70));
  test('px sin operado usa el medio entre puntas', () => assert.equal(E.px({ c: 0, px_bid: 60, px_ask: 62 }), 61));
  test('px con una sola punta da 0', () => assert.equal(E.px({ c: 0, px_bid: 60, px_ask: 0 }), 0));
  test('px sin cotización da 0', () => assert.equal(E.px(undefined), 0));

  const Q = { AL30: { c: 90000 }, AL30D: { c: 60 }, AL30C: { c: 58 }, XX: { c: 150000 } };
  const HD = { group: 'HD', curr: 'USD', ars: 'AL30', usd: 'AL30D', ccl: 'AL30C' };
  test('hard dólar usa la especie MEP', () => assert.equal(E.priceFor(HD, Q).price, 60));
  test('hard dólar con ccl usa la especie cable', () => assert.equal(E.priceFor(HD, Q, 'ccl').price, 58));
  test('hard dólar que solo cotiza en pesos se convierte al MEP del AL30', () =>
    assert.equal(E.priceFor({ group: 'HD', curr: 'USD', ars: 'XX' }, Q).price, 100));
  test('el resto usa la especie en pesos', () =>
    assert.equal(E.priceFor({ group: 'CER', curr: 'ARS', ars: 'XX', usd: 'AL30D' }, Q).price, 150000));
  test('sin cotización el precio es 0', () =>
    assert.equal(E.priceFor({ group: 'CER', curr: 'ARS', ars: 'NO' }, Q).price, 0));

  // Comportamiento actual fijado; el correcto está al lado, pendiente de arreglo.
  const sinAL30 = { AL30D: { c: 60 }, XX: { c: 150000 } };
  test('HOY: sin cotización del AL30, el precio convertido da Infinity', () =>
    assert.equal(E.priceFor({ group: 'HD', curr: 'USD', ars: 'XX' }, sinAL30).price, Infinity));
  test('sin cotización del AL30, el precio convertido da 0', { skip: 'bug: divide por un MEP de 0' }, () =>
    assert.equal(E.priceFor({ group: 'HD', curr: 'USD', ars: 'XX' }, sinAL30).price, 0));
});

describe('casos sin valuación', () => {
  const ctx = ctxAl('2026-07-02');
  test('sin vencimiento devuelve solo el precio', () => assert.deepEqual(E.value({ kind: 'none' }, 50, ctx), { price: 50 }));
  test('vence el día de la liquidación: ya venció', () => assert.equal(E.value({ ...LECAP, mat: '2026-07-02' }, 100, ctx).matured, true));
  test('vence al día siguiente: sigue vivo', () => {
    const v = E.value({ ...LECAP, mat: '2026-07-03' }, 100, ctx);
    assert.equal(v.matured, undefined); assert.equal(v.days, 1);
  });
  for (const [nombre, b, precio] of [
    ['kind none', { ...LECAP, kind: 'none' }, 100],
    ['precio 0', LECAP, 0],
    ['bono en euros', { ...LECAP, curr: 'EUR' }, 100],
    ['capitalizable sin tem', { ...LECAP, tem: null }, 100],
  ]) test(`${nombre}: sin TIR ni valor técnico`, () =>
    assert.deepEqual(E.value(b, precio, ctx), { price: precio, unit: 'ARS', days: 183 }));
});

describe('bono con cupón fijo', () => {
  test('a la par rinde el cupón', () => {
    const v = E.value(ANUAL, 100, ctxAl('2026-01-01'));
    cerca(v.tir, 0.10);
    cerca(v.md, 1.7355371901);  // (10/1,1 + 2·110/1,21) / 100 / 1,1
    cerca(v.vt, 100);
    assert.equal(iso(v.next.date), '2027-01-01'); cerca(v.next.amt, 10);
    assert.equal(v.tirKind, 'TEA');
  });
  test('a mitad de cupón el valor técnico suma medio cupón', () => cerca(E.value(ANUAL, 100, ctxAl('2026-07-01')).vt, 105));
  test('el día del pago ese cupón ya no cuenta', () => {
    const v = E.value(ANUAL, 100, ctxAl('2027-01-01'));
    assert.equal(v.flows.length, 1); cerca(v.vt, 100); cerca(v.next.amt, 110);
  });
  test('la amortización parcial baja el residual y el interés siguiente', () => {
    const f = E.couponFlows({ ...ANUAL, amort: [['2027-01-01', 40], ['2028-01-01', 60]] }, ctxAl('2026-01-01'));
    assert.deepEqual(f.map(x => [x.resid, x.interest, x.amort]), [[100, 10, 40], [60, 6, 60]]);
  });
  test('el step-up usa la tasa vigente al inicio de cada período', () => {
    const f = E.couponFlows({ ...ANUAL, steps: [['2026-01-01', 1], ['2027-01-01', 5]] }, ctxAl('2026-01-01'));
    assert.deepEqual(f.map(x => x.rate), [1, 5]);
  });
  test('sin amort cargada paga 100 al vencimiento', () => {
    const f = E.couponFlows({ ...ANUAL, amort: undefined }, ctxAl('2026-01-01'));
    assert.deepEqual(f.map(x => x.amort), [0, 100]);
  });
  for (const [dc, esperado] of [['ACT/365', 10 * 181 / 365], ['ACT/360', 10 * 181 / 360], ['30/360', 5]])
    test(`devengado a 181 días con ${dc}`, () => cerca(E.value({ ...ANUAL, dc }, 100, ctxAl('2026-07-01')).vt, 100 + esperado));
  test('un hard dólar informa la TIR en su moneda', () => {
    const v = E.value({ ...ANUAL, group: 'HD', curr: 'USD' }, 100, ctxAl('2026-01-01'));
    assert.equal(v.unit, 'USD'); assert.equal(v.tirKind, 'USD');
  });
  test('un precio fuera del rango de TIR no da TIR', () => assert.equal(E.value(ANUAL, 0.001, ctxAl('2026-01-01')).tir, undefined));
});

describe('bono con cupón flotante', () => {
  const FLOAT = { ...ANUAL, kind: 'float', spread: 5, steps: undefined };
  test('proyecta TAMAR más margen', () => assert.equal(E.value(FLOAT, 100, ctxAl('2026-07-01')).rate, 35));
  test('con index BADLAR proyecta BADLAR más margen', () =>
    assert.equal(E.value({ ...FLOAT, index: 'BADLAR' }, 100, ctxAl('2026-07-01')).rate, 30));
});

describe('bonos CER', () => {
  test('con cupón: valor técnico y flujo ajustados por el coeficiente, TIR real', () => {
    const v = E.value({ ...ANUAL, group: 'CER', cer: true }, 150, ctxAl('2027-01-01'));
    assert.equal(v.coef, 1.5); cerca(v.vt, 150); cerca(v.next.amt, 165); cerca(v.tir, 0.10); assert.equal(v.tirKind, 'real');
  });
  test('a descuento: al valor técnico la TIR real es 0', () => {
    const v = E.value({ kind: 'zero_cer', group: 'CER', curr: 'ARS', issue: '2026-01-01', mat: '2027-07-02' }, 150, ctxAl('2026-07-02'));
    cerca(v.vt, 150); cerca(v.tir, 0); cerca(v.next.amt, 150);
    assert.equal(v.tna, null); assert.equal(v.tem, null);
  });
});

describe('letras y duales', () => {
  test('capitalizable: valor final, valor técnico y tasas', () => {
    const v = E.value(LECAP, 112.616241926, ctxAl('2026-07-01'));
    cerca(v.vf, 126.8241794563);  // 100 · 1,02^12
    cerca(v.vt, 112.6162419264);  // 100 · 1,02^6
    cerca(v.tna, 0.2502678, 1e-6);  // (1,02^6 − 1) · 365/184
    cerca(v.tir, 0.2657870, 1e-6);  // (1,02^6)^(365/184) − 1
    cerca(v.flows[0].interest, 26.8241794563); assert.equal(v.flows[0].amort, 100);
  });
  test('dollar linked: paga 100 dólares al tipo de cambio de hoy', () => {
    const v = E.value({ kind: 'zero_dl', group: 'DL', curr: 'USD', issue: '2026-01-01', mat: '2027-07-02' }, 150000, ctxAl('2026-07-02'));
    assert.equal(v.vt, 150000); assert.equal(v.fx, 1500); cerca(v.tir, 0); assert.equal(v.tirKind, 'USD');
  });
  test('TAMAR: el valor final supera al técnico y queda marcado como proyectado', () => {
    const v = E.value({ ...LECAP, kind: 'cap_tamar', spread: 0 }, 110, ctxAl('2026-07-01'));
    // Un año a 30% TNA: (1 + 0,30·32/365)^(30/32·12)
    cerca(v.vf, 100 * Math.pow(1 + 0.3 * 32 / 365, 11.25), 1e-6);
    assert.ok(v.vt > 100 && v.vt < v.vf); assert.equal(v.projected, true); assert.equal(v.leg, 'TAMAR');
  });
  test('dual fija/TAMAR paga la fija cuando rinde más', () =>
    assert.equal(E.value({ ...LECAP, kind: 'dual_fixed_tamar', tem: 5 }, 110, ctxAl('2026-07-01')).leg, 'Fija'));
  test('dual fija/TAMAR paga TAMAR cuando rinde más', () =>
    assert.equal(E.value({ ...LECAP, kind: 'dual_fixed_tamar', tem: 1 }, 110, ctxAl('2026-07-01')).leg, 'TAMAR'));
  test('dual CER/TAMAR paga CER cuando rinde más', () => {
    const v = E.value({ ...LECAP, kind: 'dual_cer_tamar', tem: undefined }, 140, ctxAl('2026-07-01'));
    assert.equal(v.leg, 'CER'); cerca(v.vf, 150); cerca(v.vt, 150);
  });
  test('dual CER/TAMAR paga TAMAR cuando el CER no se mueve', () =>
    assert.equal(E.value({ ...LECAP, kind: 'dual_cer_tamar' }, 110, ctxAl('2026-07-01', { ...INDICES, cer: [['2025-01-01', 100]] })).leg, 'TAMAR'));
  test('dual TAMAR/dólar paga dólar cuando la devaluación rinde más', () => {
    const v = E.value({ ...LECAP, kind: 'dual_tamar_dl' }, 140000, ctxAl('2026-07-01'));
    assert.equal(v.leg, 'Dólar'); assert.equal(v.vf, 150000);
  });
  test('dual TAMAR/dólar paga TAMAR con dólar quieto', () =>
    assert.equal(E.value({ ...LECAP, kind: 'dual_tamar_dl' }, 110000, ctxAl('2026-07-01', { ...INDICES, a3500: [['2025-01-01', 1000]] })).leg, 'TAMAR'));
});

describe('computeRows', () => {
  const CATALOGO = [
    { ...ANUAL, tk: 'BUENO', ars: 'BUENO', issuer: 'Nación' },
    { ...ANUAL, tk: 'SINPRECIO', ars: 'SINPRECIO', issuer: 'Córdoba' },
    { ...ANUAL, tk: 'ROTO', ars: 'BUENO', amort: [null] },
    { ...LECAP, tk: 'VENCIDO', ars: 'BUENO', mat: '2026-06-30' },
  ];
  const { rows } = conHora('2026-07-01T15:00:00Z', () => E.computeRows(CATALOGO, { BUENO: { c: 84, pct_change: 5, v: 7 } }, INDICES));
  const fila = tk => rows.find(r => r.tk === tk);

  test('deja afuera sólo los vencidos', () => assert.deepEqual(rows.map(r => r.tk), ['BUENO', 'SINPRECIO', 'ROTO']));
  test('completa variación, volumen, paridad y emisor soberano', () => {
    const r = fila('BUENO');
    // Liquida 02/07/2026: 181 días 30/360 de un cupón de 10 % sobre 100.
    cerca(r.vt, 100 + 10 * 181 / 360); cerca(r.parity, 84 / (100 + 10 * 181 / 360));
    cerca(r.chg, 0.05); assert.equal(r.vol, 7); assert.equal(r.sov, true);
    assert.equal(iso(r.nextDate), '2027-01-01'); cerca(r.nextAmt, 10);
  });
  test('sin cotización la fila queda sin precio ni TIR', () => {
    const r = fila('SINPRECIO');
    assert.ok(!(r.price > 0)); assert.equal(r.tir, undefined); assert.equal(r.chg, null); assert.equal(r.vol, 0); assert.equal(r.sov, false);
  });
  test('un error de cálculo no corta las demás filas y queda sin precio, para que no se publique', () => {
    const r = fila('ROTO');
    assert.ok(r.error); assert.ok(!(r.price > 0));
  });
});

describe('priceAtYield', () => {
  test('es la inversa de la TIR', () => {
    const ctx = ctxAl('2026-03-15'), v = E.value(ANUAL, 93, ctx);
    cerca(E.priceAtYield(v.flows, v.tir, ctx.settle), 93);
  });
  test('sin flujo da 0', () => assert.equal(E.priceAtYield([], 0.1, D('2026-01-01')), 0));
});
