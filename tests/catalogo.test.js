/* Dos controles sobre catalog.json:
   1. Coherencia de las condiciones de emisión.
   2. Foto: la valuación de todo el catálogo con datos fijos no cambia.
   Si un cambio de valuación es a propósito, se rehace la foto y se revisa su diff:
     node tests/catalogo.test.js --rehacer */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const E = require('../engine.js');
const { conHora } = require('./util.js');

const leer = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));
const FOTO = path.join(__dirname, 'fixtures', 'valuacion.json');
const catalogo = leer('../catalog.json');

function valuar() {
  const { ahora, indices, quotes } = leer('fixtures/mercado.json');
  const n = v => v == null ? null : Number.isFinite(v) ? +v.toPrecision(10) : String(v);
  return conHora(ahora, () => {
    const settle = E.settlementDate(), ctx = E.makeContext(indices, settle), out = {};
    for (const b of catalogo) {
      const { sym, price } = E.priceFor(b, quotes), v = E.value(b, price, ctx);
      out[b.tk] = { sym: sym ?? null, precio: n(price), tir: n(v.tir), md: n(v.md), vt: n(v.vt), tna: n(v.tna), tem: n(v.tem), tasa: n(v.rate),
                    pata: v.leg ?? null, tipo: v.tirKind ?? null, vencido: !!v.matured, pagos: v.flows?.length ?? 0,
                    total: n(v.flows?.reduce((s, f) => s + f.amt, 0)), proximo: v.next ? [E.iso(v.next.date), n(v.next.amt)] : null };
    }
    return out;
  });
}

if (process.argv.includes('--rehacer')) {
  const filas = Object.entries(valuar()).map(([tk, v]) => `${JSON.stringify(tk)}:${JSON.stringify(v)}`);
  fs.writeFileSync(FOTO, `{\n${filas.join(',\n')}\n}\n`);
  console.log(`${filas.length} bonos -> ${path.relative(process.cwd(), FOTO)}`);
} else {
  const { test, describe } = require('node:test');
  const KINDS = ['fixed', 'float', 'cap_fixed', 'zero_cer', 'zero_dl', 'cap_tamar', 'dual_fixed_tamar', 'dual_cer_tamar', 'dual_tamar_dl', 'none'];
  // Junta los tickers que no cumplen, así la falla nombra a todos.
  const malos = cumple => catalogo.filter(b => !cumple(b)).map(b => b.tk);
  const ordenadas = f => f.every((d, i) => !i || f[i - 1] < d);

  describe('coherencia del catálogo', () => {
    test('los tickers no se repiten', () => assert.equal(new Set(catalogo.map(b => b.tk)).size, catalogo.length));
    test('kind conocido por el motor', () => assert.deepEqual(malos(b => KINDS.includes(b.kind)), []));
    test('emisión anterior al vencimiento', () => assert.deepEqual(malos(b => !b.mat || !b.issue || b.issue < b.mat), []));
    test('las amortizaciones suman 100', () =>
      assert.deepEqual(malos(b => !b.amort || Math.abs(b.amort.reduce((s, [, p]) => s + p, 0) - 100) < 1e-4), []));
    test('la última amortización es al vencimiento', () => assert.deepEqual(malos(b => !b.amort || b.amort.at(-1)[0] === b.mat), []));
    test('fechas de pago, amortización y tasas en orden y sin repetir', () =>
      assert.deepEqual(malos(b => [b.pay || [], (b.amort || []).map(a => a[0]), (b.steps || []).map(s => s[0])].every(ordenadas)), []));
  });

  test('la valuación del catálogo coincide con la foto', () => {
    const real = valuar(), foto = leer('fixtures/valuacion.json');
    const dif = [...new Set([...Object.keys(foto), ...Object.keys(real)])].filter(tk => JSON.stringify(real[tk]) !== JSON.stringify(foto[tk]));
    assert.deepEqual(dif.map(tk => ({ tk, antes: foto[tk], ahora: real[tk] })), []);
  });
}
