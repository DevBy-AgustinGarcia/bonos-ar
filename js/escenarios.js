/* ---------- Pestaña Escenarios ---------- */
const ESC = { g: 'HD', bps: 100, pi: null }; // pi: inflación mensual en %, null = la del REM
const remInfo = () => { const a = idx?.rem12; if (!a?.length) return null; const [d, v] = a[a.length - 1]; return { d, annual: v, monthly: (Math.pow(1 + v / 100, 1 / 12) - 1) * 100 }; };
function renderScenarios(rows, ctx, settle) {
  const el = document.getElementById('esc');
  const rem = remInfo(), piM = ESC.pi ?? rem?.monthly ?? 2;
  const lastInf = idx?.inflacion?.length ? idx.inflacion[idx.inflacion.length - 1] : null;
  const shock = A.rateShock(rows, ESC.g, ESC.bps, settle, E);
  const fixed = A.fixedCurve(rows);
  const cer = A.cerScenario(rows, fixed, idx.cer, settle, piM / 100, E);
  const sign = v => (v > 0 ? '+' : '') + nf(v, 0);
  const groups = SECTIONS.filter(s => s.g);
  const verdict = r => r.diff == null ? '—' : r.diff > 0 ? `<span class="up">CER ${sign(r.diff)} pb</span>` : `<span class="down">Fija ${sign(-r.diff)} pb</span>`;
  el.innerHTML = `
  <section class="panel">
    <div class="phead"><h2>Si cambian las tasas</h2>
      <div class="filters">
        <label>Sección <select id="escG">${groups.map(s => `<option value="${s.g}"${s.g === ESC.g ? ' selected' : ''}>${esc(s.title)}</option>`).join('')}</select></label>
        <label>Movimiento de TIR <input type="range" id="escB" min="-500" max="500" step="25" value="${ESC.bps}"> <b class="mono">${sign(ESC.bps)} pb</b></label>
      </div></div>
    <p class="desc">Cuánto cambia el precio de cada bono si su TIR sube o baja esa cantidad de puntos básicos (100 pb = 1 punto). Cuanto más larga la duration, más se mueve el precio. La aproximación por duration es −duration × cambio de tasa.</p>
    ${miniChart([{ pts: shock.map(r => [r.md, r.chg * 100, r.tk]), color: ESC.bps > 0 ? 'var(--down)' : 'var(--up)' }], v => nf(v, 1) + '%')}
    ${tbl([['Bono', r => `<button type="button" class="lnk" data-tk="${esc(r.tk)}">${esc(r.tk)}</button>`, 'l'], ['Vto.', r => fdate(r.mat)], ['Dur.', r => nf(r.md)],
           ['TIR hoy', r => pct(r.tir)], ['TIR nueva', r => pct(r.tir + ESC.bps / 1e4)], ['Precio hoy', r => nf(r.price)], ['Precio nuevo', r => nf(r.px)],
           ['Variación', r => `<b class="${r.chg >= 0 ? 'up' : 'down'}">${r.chg >= 0 ? '+' : ''}${pct(r.chg)}</b>`], ['Aprox. duration', r => pct(r.approx)]], shock)}
  </section>
  <section class="panel">
    <div class="phead"><h2>CER con inflación esperada</h2>
      <div class="filters">
        <label>Inflación mensual (%) <input type="number" id="escPi" step="0.05" min="-5" max="30" value="${+piM.toFixed(2)}" style="width:90px"></label>
        ${rem ? `<button type="button" id="escRem">Usar REM</button>` : ''}
      </div></div>
    <p class="desc">Proyecta el CER con esa inflación desde el último dato publicado y calcula cuánto rinde cada bono CER en pesos, para compararlo con la tasa fija al mismo plazo.
      ${rem ? `El REM del BCRA (${fdate(rem.d)}) espera ${nf(rem.annual, 1)}% para los próximos 12 meses: ${nf(rem.monthly)}% mensual.` : ''}
      ${lastInf ? ` Último dato del INDEC: ${nf(lastInf[1], 1)}% (${E.D(lastInf[0]).toLocaleDateString('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' })}).` : ''}
      Con esta inflación: ${pct(Math.pow(1 + piM / 100, 12) - 1, 1)} anual.</p>
    ${miniChart([{ pts: fixed.map(f => [f[0], f[1] * 100, f[2]]), color: 'var(--s2)', line: true },
                 { pts: cer.map(r => [r.md, r.tirNom == null ? null : r.tirNom * 100, r.tk]), color: 'var(--s1)', line: true }], v => nf(v, 1) + '%')}
    <div class="legend"><span><i style="background:var(--s1)"></i>CER en pesos (con la inflación supuesta)</span><span><i style="background:var(--s2)"></i>Tasa fija</span></div>
    ${tbl([['Bono', r => `<button type="button" class="lnk" data-tk="${esc(r.tk)}">${esc(r.tk)}</button>`, 'l'], ['Vto.', r => fdate(r.mat)], ['Dur.', r => nf(r.md)],
           ['TIR real', r => pct(r.tir)], ['TIR en pesos', r => `<b>${pct(r.tirNom)}</b>`], ['Tasa fija', r => pct(r.iFix)], ['Gana', verdict]],
          cer.map(r => ({ ...r, dim: r.iFix == null })))}
  </section>`;
}
document.getElementById('esc').addEventListener('input', e => {
  // Mientras se arrastra sólo cambia la etiqueta; al soltar se recalcula (redibujar en cada paso cortaría el arrastre).
  if (e.target.id === 'escB') e.target.nextElementSibling.textContent = (+e.target.value > 0 ? '+' : '') + e.target.value + ' pb';
});
document.getElementById('esc').addEventListener('change', e => {
  if (e.target.id === 'escG') ESC.g = e.target.value;
  else if (e.target.id === 'escB') ESC.bps = +e.target.value;
  else if (e.target.id === 'escPi') { const v = parseFloat(e.target.value); ESC.pi = isFinite(v) ? v : null; }
  else return;
  renderScenarios(LAST.rows, LAST.ctx, LAST.settle);
});
document.getElementById('esc').addEventListener('click', e => { if (e.target.id === 'escRem') { ESC.pi = null; renderScenarios(LAST.rows, LAST.ctx, LAST.settle); } });

// Sensibilidad en la ficha: precio del bono con la TIR movida ±50 a ±300 pb.
function sensTable(r) {
  if (!r.flows || r.tir == null) return '';
  const rows = [-300, -200, -100, -50, 0, 50, 100, 200, 300].map(b => { const p = E.priceAtYield(r.flows, r.tir + b / 1e4, LAST.settle); return { b, tir: r.tir + b / 1e4, p, chg: p / r.price - 1 }; });
  return `<h3>Si cambia la TIR</h3>${tbl([['Movimiento', x => x.b === 0 ? 'hoy' : (x.b > 0 ? '+' : '') + x.b + ' pb', 'l'], ['TIR', x => pct(x.tir)], ['Precio', x => nf(x.p)],
    ['Variación', x => x.b === 0 ? '—' : `<span class="${x.chg >= 0 ? 'up' : 'down'}">${x.chg >= 0 ? '+' : ''}${pct(x.chg)}</span>`]], rows)}`;
}
