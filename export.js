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

const { rows, settle } = E.computeRows(catalog, quotes, indices);
const r = (v, d) => v == null || !isFinite(v) ? null : +v.toFixed(d);

const bonos = [];
for (const f of rows) {
  if (!(f.price > 0)) continue;
  bonos.push({
    ticker: f.tk, nombre: f.name, emisor: f.issuer, grupo: f.b.group,
    moneda_precio: f.unit, especie: f.sym || null,
    precio: r(f.price, 4), variacion_dia: r(f.chg, 6),
    valor_tecnico: r(f.vt, 4), paridad: r(f.parity, 6),
    tir: r(f.tir, 6), tir_tipo: f.tirKind || null,
    duration_mod: r(f.md, 4), dias_al_vto: f.days ?? null, vencimiento: f.mat || null,
    tna: r(f.tna, 6), tem: r(f.tem, 6), pata: f.leg || null,
    cupon_pct: r(f.rate, 4),
    proximo_pago: f.nextDate ? E.iso(f.nextDate) : null, proximo_monto: r(f.nextAmt, 4),
    volumen: f.vol,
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
