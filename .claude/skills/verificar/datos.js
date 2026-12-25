/* Compara lo que publican export.js y snapshot.js con el código del último commit y con el de la carpeta,
   sobre los mismos data/ de hoy. Trabaja en una carpeta temporal: no toca data/.
   Uso:  node .claude/skills/verificar/datos.js [commit]   (sin commit, compara contra HEAD) */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const raiz = path.join(__dirname, '..', '..', '..');
const base = process.argv[2] || 'HEAD';
const ARCHIVOS = ['engine.js', 'export.js', 'snapshot.js', 'catalog.json'];

function publicar(contenido) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bonos-'));
  try {
    for (const f of ARCHIVOS) fs.writeFileSync(path.join(dir, f), contenido(f));
    fs.mkdirSync(path.join(dir, 'data'));
    for (const f of ['quotes.json', 'indices.json']) fs.copyFileSync(path.join(raiz, 'data', f), path.join(dir, 'data', f));
    for (const f of ['export.js', 'snapshot.js']) execFileSync(process.execPath, [f], { cwd: dir });
    const { bonos } = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'latest.json'), 'utf8'));
    const hist = path.join(dir, 'data', 'history');
    const [cab, ...filas] = fs.readFileSync(path.join(hist, fs.readdirSync(hist)[0]), 'utf8').trim().split('\n').map(l => l.split(','));
    // La primera columna es la hora de la corrida: se deja afuera de la comparación.
    const foto = filas.map(f => Object.fromEntries(cab.slice(1).map((c, i) => [c, f[i + 1]])));
    return { 'latest.json': new Map(bonos.map(b => [b.ticker, b])), 'history': new Map(foto.map(f => [f.tk, f])) };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

const antes = publicar(f => execFileSync('git', ['show', `${base}:${f}`], { cwd: raiz, maxBuffer: 1e8 }));
const ahora = publicar(f => fs.readFileSync(path.join(raiz, f)));

for (const archivo of Object.keys(ahora)) {
  const a = antes[archivo], b = ahora[archivo], cambios = [];
  for (const tk of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(tk), y = b.get(tk);
    if (!x || !y) { cambios.push(`${tk}: ${x ? 'ya no sale' : 'nuevo'}`); continue; }
    const campos = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(c => x[c] !== y[c]);
    if (campos.length) cambios.push(`${tk}: ${campos.map(c => `${c} ${x[c]} -> ${y[c]}`).join(', ')}`);
  }
  console.log(`${archivo}: ${a.size} bonos antes, ${b.size} ahora, ${cambios.length} con cambios`);
  for (const c of cambios) console.log('  ' + c);
}
const sinTir = [...ahora['latest.json'].values()].filter(b => b.tir == null).map(b => b.ticker);
console.log(`sin TIR ahora (${sinTir.length}): ${sinTir.join(' ') || 'ninguno'}`);
