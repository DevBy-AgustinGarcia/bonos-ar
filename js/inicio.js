/* ---------- Eventos ---------- */
window.addEventListener('hashchange', () => { applyHash(); try { localStorage.setItem('tab', tab); } catch {} if (quotes) { render(); openPendingBono(); } });
document.getElementById('thead').addEventListener('click', e => { const k = e.target.closest('th')?.dataset.k; if (!k) return; sortDir = k === sortKey ? -sortDir : 1; sortKey = k; render(); });
document.getElementById('thead').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.click(); });
for (const id of ['esp','onlyVol']) document.getElementById(id).addEventListener('change', () => quotes && render());
document.getElementById('refresh').addEventListener('click', load);
applyHash();
load();
setInterval(load, 15 * 60 * 1000);
