const E = window.BondEngine, A = window.BondAnalysis;
const SECTIONS = [
  { id:'favoritos', fav:true, title:'Mis bonos', tir:'TIR', desc:'Los bonos que marcaste con ★. Se guardan en este navegador; la TIR de cada uno se lee en su propia sección.' },
  { id:'cer',    g:'CER',    title:'Ajustables por CER',  tir:'TIR real',      desc:'Capital ajustado por inflación (CER). La TIR es el rendimiento por encima de la inflación.' },
  { id:'tamar',  g:'TAMAR',  title:'Tasa TAMAR',          tir:'TEA proy.',     desc:'Pagan la tasa TAMAR de bancos privados (más un margen). La TIR supone que la TAMAR de hoy se mantiene.' },
  { id:'duales', g:'DUAL',   title:'Duales',              tir:'TEA proy.',     desc:'Pagan el máximo entre dos patas (tasa fija, TAMAR, CER o dólar). "Pata" indica cuál va ganando con los valores de hoy.' },
  { id:'dl',     g:'DL',     title:'Dollar linked',       tir:'TIR US$',       desc:'Capital en dólares que se paga en pesos al tipo de cambio oficial A3500. La TIR es en dólares.' },
  { id:'hd',     g:'HD',     title:'Hard dólar',          tir:'TIR US$',       desc:'Pagan en dólares billete. Soberanos, BOPREAL, provincias y CABA. Precio en la especie D (MEP) o C (cable).' },
  { id:'letras', g:'LETRAS', title:'Letras y tasa fija',  tir:'TEA',           desc:'Lecaps, Boncaps y bonos a tasa fija en pesos. TNA y TEM sobre el pago final.' },
  { id:'otros',  g:'OTROS',  title:'Otros',               tir:'TIR',           desc:'BADLAR, cupones PBI y otros instrumentos.' },
  { id:'analisis', title:'Análisis', view:'an' },
  { id:'escenarios', title:'Escenarios', view:'esc' },
  { id:'comparar', title:'Comparar', view:'cmp' },
  { id:'calendario', title:'Calendario', view:'cal' },
  { id:'datos', title:'Datos', view:'dat' },
];
let LAST = {}; // última vista calculada: filas, contexto y tabla visible (para CSV, ficha y calendario)
let rpOficial = null;
// Riesgo país publicado: Ámbito (intradiario) y, si falla, ArgentinaDatos (cierre diario)
async function loadRP() {
  try {
    const j = await (await fetch('https://mercados.ambito.com/riesgopais/variacion')).json(), [d, m, y] = j.fecha.split('-');
    rpOficial = { valor: +String(j.ultimo).replace(/\./g, '').replace(',', '.'), fecha: `${y}-${m}-${d}`, var: j.variacion, vivo: true };
  } catch {
    try { const j = await (await fetch('https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais/ultimo')).json(); if (j?.valor) rpOficial = j; } catch {}
  }
  if (rpOficial && LAST?.rows) render();
}
loadRP();
setInterval(loadRP, 5 * 60e3);
let CAT = [], quotes = null, idx = null, ust = null, tasas = null, lastOk = null, sortKey = 'md', sortDir = 1;
let tab = (location.hash || '').slice(1);
try { if (!SECTIONS.some(s => s.id === tab)) tab = localStorage.getItem('tab') || 'hd'; } catch { tab = tab || 'hd'; }

/* ---------- Formato ---------- */
const nf = (v, d=2) => v == null || !isFinite(v) ? '—' : v.toLocaleString('es-AR',{minimumFractionDigits:d,maximumFractionDigits:d});
const pct = (v, d=2) => v == null || !isFinite(v) ? '—' : nf(v*100, d) + '%';
const fdate = d => d ? E.D(typeof d === 'string' ? d : E.iso(d)).toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit',year:'2-digit',timeZone:'UTC'}) : '—';
const px = E.px;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const settlementDate = E.settlementDate;
