/* ---------- Filtros (se guardan por navegador y valen para todas las pestañas) ---------- */
const F0 = { scope:'all', issuer:'', y0:'', y1:'', q:'', tir:false };
let F = { ...F0 }, ALLYEARS = [];
try { F = { ...F0, ...JSON.parse(localStorage.getItem('filters') || '{}') }; } catch {}
const saveF = () => { try { localStorage.setItem('filters', JSON.stringify(F)); } catch {} };
const issuerName = s => s === '?' ? 'Sin dato' : s;
const year = r => r.mat ? +r.mat.slice(0, 4) : null;

// Rellena los desplegables con lo que existe en la sección y descarta selecciones que ya no aplican.
function syncFilterUI(inSec) {
  const scoped = inSec.filter(r => F.scope === 'all' || (F.scope === 'nac') === r.sov);
  const issuers = [...new Set(scoped.map(r => r.issuer))].sort((a,b) => a.localeCompare(b, 'es'));
  if (!issuers.includes(F.issuer)) F.issuer = '';
  const years = ALLYEARS; // todos los años del panel, así el rango no se pierde al cambiar de pestaña
  const opts = (list, sel, all, lab = x => x) => `<option value="">${all}</option>` +
    list.map(v => `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(lab(v))}</option>`).join('');
  document.getElementById('fIssuer').innerHTML = opts(issuers, F.issuer, 'Todos', issuerName);
  document.getElementById('fY0').innerHTML = opts(years, F.y0, 'cualquier año');
  document.getElementById('fY1').innerHTML = opts(years, F.y1, 'cualquier año');
  document.querySelectorAll('#fScope button').forEach(b => b.classList.toggle('on', b.dataset.v === F.scope));
  document.getElementById('fQ').value = F.q;
  document.getElementById('fTir').checked = F.tir;
}
function applyFilters(inSec) {
  syncFilterUI(inSec);
  const q = F.q.trim().toLowerCase();
  return inSec.filter(r =>
    (F.scope === 'all' || (F.scope === 'nac') === r.sov) &&
    (!F.issuer || r.issuer === F.issuer) &&
    (!F.y0 || year(r) >= +F.y0) && (!F.y1 || year(r) <= +F.y1) &&
    (!q || `${r.tk} ${r.sym || ''} ${r.name} ${r.issuer}`.toLowerCase().includes(q)) &&
    (!F.tir || r.tir != null));
}
const setF = patch => { F = { ...F, ...patch }; saveF(); quotes && render(); };
document.getElementById('fScope').addEventListener('click', e => { const v = e.target.closest('button')?.dataset.v; if (v) setF({ scope: v }); });
document.getElementById('fIssuer').addEventListener('change', e => setF({ issuer: e.target.value }));
document.getElementById('fY0').addEventListener('change', e => setF({ y0: e.target.value }));
document.getElementById('fY1').addEventListener('change', e => setF({ y1: e.target.value }));
document.getElementById('fTir').addEventListener('change', e => setF({ tir: e.target.checked }));
let qT; document.getElementById('fQ').addEventListener('input', e => { clearTimeout(qT); qT = setTimeout(() => setF({ q: e.target.value }), 200); });
document.getElementById('fClear').addEventListener('click', () => setF({ ...F0 }));

/* ---------- Link compartible: la URL guarda pestaña, filtros, orden y bono abierto ---------- */
// Formato: #cer?scope=nac&y1=2028&sort=tir&dir=-1&bono=AL30   (lo que no figura vuelve a su valor por defecto)
let PENDING_BONO = null;
function applyHash() {
  const [t, qs = ''] = location.hash.slice(1).split('?'), p = new URLSearchParams(qs), dlg = document.getElementById('ficha');
  if (SECTIONS.some(x => x.id === t)) tab = t;
  if (qs) {   // un link compartido trae el estado completo
    F = { ...F0, scope: ['nac', 'sub'].includes(p.get('scope')) ? p.get('scope') : 'all', issuer: p.get('issuer') || '', y0: p.get('y0') || '', y1: p.get('y1') || '', q: p.get('q') || '', tir: p.get('tir') === '1' };
    sortKey = p.get('sort') || 'md'; sortDir = p.get('dir') === '-1' ? -1 : 1;
    document.getElementById('onlyVol').checked = p.get('vol') === '1';
    document.getElementById('esp').value = p.get('esp') === 'ccl' ? 'ccl' : 'usd';
    if (!p.has('bono') && dlg.open) dlg.close();
  }
  PENDING_BONO = p.get('bono');
}
function openPendingBono() {
  if (!PENDING_BONO) return;
  const t = PENDING_BONO; PENDING_BONO = null;
  if (LAST?.rows?.some(r => r.tk === t)) openFicha(t);
}
function syncURL() {
  const sec = SECTIONS.find(x => x.id === tab), p = new URLSearchParams(), esp = document.getElementById('esp').value;
  if (!sec.view) {
    for (const k of ['scope', 'issuer', 'y0', 'y1', 'q']) if (F[k] && F[k] !== F0[k]) p.set(k, F[k]);
    if (F.tir) p.set('tir', '1');
    if (sortKey !== 'md') p.set('sort', sortKey);
    if (sortDir < 0) p.set('dir', '-1');
    if (document.getElementById('onlyVol').checked) p.set('vol', '1');
  }
  if (esp !== 'usd') p.set('esp', esp);
  const dlg = document.getElementById('ficha');
  if (FICHA && dlg.open) p.set('bono', FICHA.tk);
  const h = '#' + tab + (p.size ? '?' + p : '');
  if (h !== location.hash) history.replaceState(null, '', h);
}
document.getElementById('ficha').addEventListener('close', syncURL);
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-share],[data-copy]'); if (!b) return;
  const text = b.dataset.copy || location.href;
  b.dataset.o ??= b.textContent;
  try { await navigator.clipboard.writeText(text); b.textContent = 'Link copiado ✓'; setTimeout(() => b.textContent = b.dataset.o, 1600); }
  catch { prompt('Copiá este link:', text); }
});
