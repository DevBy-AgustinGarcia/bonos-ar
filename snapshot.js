/* Guarda una foto de precio, TIR, duration y paridad de cada bono en data/history/AAAA-MM.csv.
   Lo corre la tarea programada después de update.py; alimenta los gráficos de evolución y las rotaciones.
   Uso:  node snapshot.js */
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('./engine.js');

const dir = __dirname;
const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const catalog = read('catalog.json'), indices = read('data/indices.json');
const quotes = Object.fromEntries(read('data/quotes.json').map(q => [q.symbol, q]));

const now = new Date(Date.now() - 3 * 3600e3); // hora AR
const stamp = now.toISOString().slice(0, 16).replace('T', ' ');
const r = (v, d) => v == null || !isFinite(v) ? '' : +v.toFixed(d);

const lines = [];
for (const f of E.computeRows(catalog, quotes, indices).rows) {
  if (!(f.price > 0)) continue;
  lines.push([stamp, f.tk, r(f.price, 4), r(f.tir, 6), r(f.md, 4), r(f.parity, 6), f.vol].join(','));
}

const histDir = path.join(dir, 'data', 'history');
fs.mkdirSync(histDir, { recursive: true });
const file = path.join(histDir, stamp.slice(0, 7) + '.csv');
if (!fs.existsSync(file)) fs.writeFileSync(file, 'fecha,tk,precio,tir,md,paridad,vol\n');
fs.appendFileSync(file, lines.join('\n') + '\n');
console.log(`${lines.length} bonos -> ${path.relative(dir, file)}`);
