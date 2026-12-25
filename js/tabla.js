/* ---------- Favoritos (se guardan en este navegador) ---------- */
let FAVS = new Set();
try { FAVS = new Set(JSON.parse(localStorage.getItem('favs') || '[]')); } catch {}
const starBtn = tk => { const on = FAVS.has(tk); return `<button type="button" class="star${on ? ' on' : ''}" data-fav="${esc(tk)}" aria-pressed="${on}" aria-label="${on ? 'Quitar de' : 'Agregar a'} Mis bonos: ${esc(tk)}" title="${on ? 'Quitar de' : 'Agregar a'} Mis bonos">★</button>`; };
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fav]'); if (!f) return;
  const tk = f.dataset.fav; FAVS.has(tk) ? FAVS.delete(tk) : FAVS.add(tk);
  try { localStorage.setItem('favs', JSON.stringify([...FAVS])); } catch {}
  document.querySelectorAll('[data-fav]').forEach(b => { if (b.dataset.fav === tk) b.outerHTML = starBtn(tk); });
  if (quotes && SECTIONS.find(x => x.id === tab)?.fav) render();   // en Mis bonos la fila tiene que desaparecer
  else if (quotes) document.querySelectorAll('#tabs a[href="#favoritos"] span').forEach(sp => sp.textContent = FAVS.size);
});

/* ---------- Columnas por sección ---------- */
function columns(sec) {
  const c = [['tk','Bono','l'],['name','Nombre','l'],['mat','Vto.'],['days','Días'],['price','Precio'],['chg','Var.'],['vt','Valor téc.'],['parity','Paridad'],['tir',sec.tir],['md','Dur. mod.']];
  if (sec.g === 'LETRAS') c.push(['tna','TNA'],['tem','TEM']);
  if (['TAMAR','DUAL','OTROS'].includes(sec.g)) c.push(['leg','Pata','l']);
  if (['HD','CER','OTROS','TAMAR'].includes(sec.g)) c.push(['rate','Cupón']);
  c.push(['nextDate','Próx. pago'],['nextAmt','Monto'],['vol','Vol. $']);
  return c;
}
function cell(r, k, sec) {
  switch (k) {
    case 'tk': return `<td class="tk l">${starBtn(r.tk)}<button type="button" class="lnk" data-tk="${esc(r.tk)}">${esc(r.tk)}</button>${r.b.ok === false ? ` <span class="warn" title="${esc(r.b.notes || 'Condiciones incompletas')}">⚠</span>` : ''}</td>`;
    case 'name': return `<td class="nm l" title="${esc(r.issuer)} · ${esc(r.sym || '')}">${esc(r.name)}</td>`;
    case 'mat': return `<td>${fdate(r.mat)}</td>`;
    case 'days': return `<td>${r.days ?? '—'}</td>`;
    case 'price': return `<td>${nf(r.price)}</td>`;
    case 'chg': return `<td class="${r.chg>0?'up':r.chg<0?'down':''}">${r.chg==null?'—':(r.chg>0?'+':'')+pct(r.chg)}</td>`;
    case 'vt': return `<td>${nf(r.vt)}</td>`;
    case 'parity': return `<td>${pct(r.parity,1)}</td>`;
    case 'tir': return `<td class="tir">${pct(r.tir)}</td>`;
    case 'md': return `<td>${nf(r.md)}</td>`;
    case 'tna': case 'tem': return `<td>${pct(r[k])}</td>`;
    case 'leg': return `<td class="l">${r.leg ? `<span class="tag">${r.leg}</span>` : ''}</td>`;
    case 'rate': return `<td>${r.rate == null || r.b.kind === 'cap_fixed' ? '—' : nf(r.rate,3)+'%'}</td>`;
    case 'nextDate': return `<td>${fdate(r.nextDate)}</td>`;
    case 'nextAmt': return `<td>${nf(r.nextAmt,3)}</td>`;
    case 'vol': return `<td>${nf(r.vol,0)}</td>`;
  }
}

function render(stale) {
  const { rows, ctx, settle } = computeAll();
  if (!stale) setStatus('ok', `Actualizado ${lastOk.toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'})} · liquida ${fdate(settle)}`);

  // Indicadores de mercado
  const mep = px(quotes.AL30) / px(quotes.AL30D), ccl = px(quotes.GD30) / px(quotes.GD30C);
  const last = a => a[a.length-1];
  document.getElementById('kpis').innerHTML = [
    ['MEP (AL30)', '$ ' + nf(mep)], ['CCL (GD30)', '$ ' + nf(ccl)], ['A3500', '$ ' + nf(ctx.a3500Now)],
    ['TAMAR priv. TNA', nf(ctx.tamarNow) + '%'], ['BADLAR priv. TNA', nf(ctx.badlarNow) + '%'],
    ['CER (liquidación)', nf(ctx.cerLag(settle), 4)],
    rpOficial ? ['Riesgo país', nf(rpOficial.valor, 0) + ' pb', rpOficial.vivo ? `${rpOficial.var} · Ámbito` : `Cierre ${fdate(rpOficial.fecha)}`]
              : ['Riesgo país est.', nf(A.countryRisk(rows, ust).embi, 0) + ' pb', 'Estimado'],
  ].map(([l,v,n]) => `<div class="kpi"><div class="l">${g(l)}</div><div class="v">${v}</div>${n ? `<div class="sub">${n}</div>` : ''}</div>`).join('');

  // Pestañas con cantidad de instrumentos
  const tabCount = s => s.fav ? FAVS.size : s.g ? rows.filter(r => r.b.group === s.g).length : null;
  const tabLink = s => `<a href="#${s.id}" class="${s.id===tab?'on':''}"${s.id===tab?' aria-current="page"':''}>${s.fav ? '★ ' : ''}${s.title}${tabCount(s) != null ? `<span>${tabCount(s)}</span>` : ''}</a>`;
  document.getElementById('tabs').innerHTML = `<div class="tg" aria-label="Bonos por tipo">${SECTIONS.filter(s => s.g || s.fav).map(tabLink).join('')}</div>` +
    `<div class="tg" aria-label="Herramientas">${SECTIONS.filter(s => !s.g && !s.fav).map(tabLink).join('')}</div>`;

  const sec = SECTIONS.find(s => s.id === tab);
  const view = sec.view || 'bv';
  LAST = { rows, ctx, settle, sec };
  document.querySelectorAll('.bv').forEach(el => el.hidden = view !== 'bv');
  document.getElementById('an').hidden = view !== 'an';
  document.getElementById('cal').hidden = view !== 'cal';
  document.getElementById('esc').hidden = view !== 'esc';
  document.getElementById('cmp').hidden = view !== 'cmp';
  document.getElementById('dat').hidden = view !== 'dat';
  document.querySelector('.hero').hidden = view !== 'bv' || !!sec.fav;
  document.getElementById('espWrap').hidden = !(sec.g === 'HD' || sec.fav || (view !== 'bv' && view !== 'dat'));
  syncURL(); hideTip();
  if (view === 'dat') return renderData();
  if (view === 'an') return renderAnalysis(rows, ctx);
  if (view === 'cal') return renderCalendar(rows);
  if (view === 'esc') return renderScenarios(rows, ctx, settle);
  if (view === 'cmp') return renderCompare(rows, ctx, settle);
  document.getElementById('ptitle').textContent = `${sec.title}: ${sec.tir} según la duration`;
  document.getElementById('pdesc').textContent = sec.desc;
  const onlyVol = document.getElementById('onlyVol').checked;
  const inSec = sec.fav ? rows.filter(r => FAVS.has(r.tk)) : rows.filter(r => r.b.group === sec.g);
  ALLYEARS = [...new Set(rows.map(year).filter(Boolean))].sort((a,b) => a-b);
  const data = applyFilters(inSec).filter(r => !onlyVol || r.vol > 0);
  document.getElementById('fCount').textContent = `${data.length} de ${inSec.length}`;

  const cols = columns(sec);
  if (!cols.some(c => c[0] === sortKey)) sortKey = 'md';
  document.getElementById('thead').innerHTML = cols.map(([k,l,cls]) =>
    `<th tabindex="0" data-k="${k}" class="${cls||''} ${k===sortKey?'sorted':''}">${g(l)}${k===sortKey?(sortDir>0?' ▲':' ▼'):''}</th>`).join('');
  const val = r => { const v = r[sortKey]; return v instanceof Date ? +v : v; };
  const sorted = [...data].sort((a,b) => { const x = val(a), y = val(b);
    if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
    return (x > y ? 1 : x < y ? -1 : 0) * sortDir; });
  LAST.sorted = sorted;
  document.getElementById('tbody').innerHTML = sorted.map(r =>
    `<tr class="${r.tir == null ? 'dim' : ''}">${cols.map(([k]) => cell(r, k, sec)).join('')}</tr>`).join('')
    || `<tr><td class="l" colspan="${cols.length}">${sec.fav && !inSec.length ? 'Todavía no marcaste ningún bono. Tocá la ★ al lado de un ticker en cualquier sección y va a aparecer acá.' : 'No hay instrumentos que cumplan los filtros en esta sección.'}</td></tr>`;

  if (!sec.fav) drawChart(data.filter(r => r.tir != null && r.md != null && r.md > 0));
}

function drawChart(pts) {
  const el = document.getElementById('chart');
  if (pts.length < 2) { el.innerHTML = '<p class="desc">No hay suficientes bonos con TIR para dibujar la curva.</p>'; return; }
  const W = 1200, H = 340, m = {l:52,r:24,t:14,b:34};
  const xs = pts.map(p=>p.md), ys = pts.map(p=>p.tir*100);
  const x1 = Math.max(...xs) * 1.05;
  // Recorta el eje Y a percentiles para que un outlier (bono sin liquidez) no aplaste la curva
  const sy_ = [...ys].sort((a,b)=>a-b), q = p => sy_[Math.min(sy_.length-1, Math.max(0, Math.round(p*(sy_.length-1))))];
  let y0 = q(0.03), y1 = q(0.97); const pad = Math.max(1, (y1-y0)*0.12); y0 = Math.floor(y0 - pad); y1 = Math.ceil(y1 + pad);
  const sx = v => m.l + v/x1*(W-m.l-m.r), sy = v => H-m.b - (Math.min(Math.max(v,y0),y1)-y0)/(y1-y0)*(H-m.t-m.b);
  const nice = r => { const s = r/6, p = Math.pow(10, Math.floor(Math.log10(s))); return [1,2,2.5,5,10].map(k=>k*p).find(k=>k>=s); };
  let g = '';
  const ys_ = nice(y1-y0); for (let v = Math.ceil(y0/ys_)*ys_; v <= y1; v += ys_) g += `<line x1="${m.l}" x2="${W-m.r}" y1="${sy(v)}" y2="${sy(v)}" stroke="var(--line)"/><text x="${m.l-8}" y="${sy(v)+4}" text-anchor="end">${+v.toFixed(2)}%</text>`;
  const xs_ = nice(x1); for (let v = 0; v <= x1; v += xs_) g += `<text x="${sx(v)}" y="${H-m.b+18}" text-anchor="middle">${+v.toFixed(2)}</text>`;
  g += `<text x="${W-m.r}" y="${H-4}" text-anchor="end">duration modificada (años)</text>`;
  for (const sov of [true, false]) {
    const s = pts.filter(p => p.sov === sov).sort((a,b)=>a.md-b.md), col = sov ? 'var(--s1)' : 'var(--s2)';
    if (s.length > 1) g += `<polyline fill="none" stroke="${col}" stroke-width="1.2" stroke-opacity=".35" points="${s.map(p=>`${sx(p.md)},${sy(p.tir*100)}`).join(' ')}"/>`;
    g += s.map(p => `<circle cx="${sx(p.md)}" cy="${sy(p.tir*100)}" r="4" fill="${col}"><title>${esc(p.tk)} · ${esc(p.name)}: ${pct(p.tir)} · MD ${nf(p.md)}</title></circle>`).join('');
  }
  // Etiquetas sin superponerse: primero Nación y los más operados; se prueba cada posición alrededor del punto
  const dots = pts.map(p => [sx(p.md), sy(p.tir*100)]), boxes = [];
  const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const order = [...pts].sort((a, b) => (b.sov - a.sov) || ((b.vol || 0) - (a.vol || 0)));
  const POS = [[6,-6,'start'],[6,14,'start'],[-6,-6,'end'],[-6,14,'end'],[0,-11,'middle'],[0,22,'middle'],[8,4,'start'],[-8,4,'end'],[6,-20,'start'],[6,28,'start'],[-6,-20,'end'],[-6,28,'end']];
  for (const p of order) {
    const x = sx(p.md), y = sy(p.tir*100), w = p.tk.length * 7.6, h = 12;
    for (const [dx, dy, a] of POS) {
      const l = a === 'start' ? x + dx : a === 'end' ? x + dx - w : x - w / 2, b = [l, y + dy - h + 2, l + w, y + dy + 2];
      if (b[0] < m.l || b[2] > W || b[1] < 0 || b[3] > H - m.b) continue;
      if (boxes.some(o => hit(o, b)) || dots.some(([cx, cy]) => hit([cx-4, cy-4, cx+4, cy+4], b))) continue;
      boxes.push(b);
      g += `<text x="${x+dx}" y="${y+dy}" text-anchor="${a}" style="fill:${p.sov ? 'var(--s1)' : 'var(--s2)'}">${esc(p.tk)}</text>`;
      break;
    }
  }
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Curva de rendimientos">${g}</svg>`;
}
