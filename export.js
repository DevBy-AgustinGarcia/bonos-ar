/* Publica la tabla de hoy como archivos abiertos: data/latest.json y data/latest.csv.
   Lo corre la tarea programada después de update.py (y en cada publicación).
   Uso:  node export.js */
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('./engine.js');

const dir = __dirname;
const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const catalog = read('catalog.json'), indices = read('data/indices.json');
const quotes = Object.fromEntries(read('data/quotes.json').map(q => [q.symbol, q]));

const settle = E.settlementDate(), ctx = E.makeContext(indices, settle);
const r = (v, d) => v == null || !isFinite(v) ? null : +v.toFixed(d);

const bonos = [];
for (const b of catalog) {
  const { sym, q, price } = E.priceFor(b, quotes, 'usd');
  if (!(price > 0)) continue;
  let v; try { v = E.value(b, price, ctx); } catch { continue; }
  if (v.matured || v.error) continue;
  bonos.push({
    ticker: b.tk, nombre: b.name, emisor: b.issuer, grupo: b.group,
    moneda_precio: v.unit, especie: sym || null,
    precio: r(price, 4), variacion_dia: q ? r(q.pct_change / 100, 6) : null,
    valor_tecnico: r(v.vt, 4), paridad: r(v.vt && price / v.vt, 6),
    tir: r(v.tir, 6), tir_tipo: v.tirKind || null,
    duration_mod: r(v.md, 4), dias_al_vto: v.days ?? null, vencimiento: b.mat || null,
    tna: r(v.tna, 6), tem: r(v.tem, 6), pata: v.leg || null,
    cupon_pct: r(v.rate, 4),
    proximo_pago: v.next?.date ? E.iso(v.next.date) : null, proximo_monto: r(v.next?.amt, 4),
    volumen: q ? q.v : 0,
  });
}

const out = {
  generado: new Date().toISOString(),
  liquidacion: E.iso(settle),
  nota: 'Precios y montos por 100 de valor nominal original. tir, paridad, tna, tem y variacion_dia en decimales (0.15 = 15%). Datos de referencia, sin garantia de exactitud ni recomendacion de inversion.',
  bonos,
};
fs.writeFileSync(path.join(dir, 'data', 'latest.json'), JSON.stringify(out));

const cols = Object.keys(bonos[0] || {});
const cell = v => v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
fs.writeFileSync(path.join(dir, 'data', 'latest.csv'), [cols.join(','), ...bonos.map(o => cols.map(c => cell(o[c])).join(','))].join('\n') + '\n');
console.log(`${bonos.length} bonos -> data/latest.json, data/latest.csv`);
