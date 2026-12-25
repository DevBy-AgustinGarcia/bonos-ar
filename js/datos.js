/* ---------- Datos ---------- */
async function getJSON(u) { const r = await fetch(u, {cache:'no-store'}); const j = await r.json(); if (!r.ok || j.error) throw new Error(j.error || 'HTTP ' + r.status); return j; }
// Cotizaciones: directo de data912 (permite pedidos del navegador); si falla, la última copia que guardó la tarea programada.
async function getQuotes() {
  try { return (await Promise.all(['arg_bonds','arg_notes'].map(e => getJSON('https://data912.com/live/' + e)))).flat(); }
  catch { return getJSON('data/quotes.json'); }
}
async function load() {
  setStatus('load', 'Actualizando…');
  try {
    if (location.protocol === 'file:') throw new Error('abrí el panel desde un servidor (python server.py y http://localhost:8020)');
    const [c, q, i, u, t] = await Promise.all([CAT.length ? CAT : getJSON('catalog.json'), getQuotes(), getJSON('data/indices.json'),
                                            getJSON('data/ust.json').catch(() => null), getJSON('data/tasas.json').catch(() => null)]);
    CAT = c; ust = u; tasas = t; quotes = Object.fromEntries(q.map(x => [x.symbol, x])); idx = i; lastOk = new Date();
    document.getElementById('err').textContent = '';
    render();
    openPendingBono();
  } catch (e) {
    setStatus('err', 'Sin datos nuevos');
    document.getElementById('err').textContent = `No se pudieron leer los datos: ${e.message}. Se reintenta en el próximo ciclo.`;
    if (quotes) render(true);
  }
}
function setStatus(kind, text) { document.getElementById('dot').className = 'dot ' + kind; document.getElementById('stat').textContent = text; }

/* ---------- Cálculo de todas las filas ---------- */
const computeAll = () => E.computeRows(CAT, quotes, idx, document.getElementById('esp').value);
