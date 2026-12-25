/* ---------- Pestaña Comparar ---------- */
const CMP = { monto: 1000000, days: 90 };
function renderCompare(rows, ctx, settle) {
  const el = document.getElementById('cmp');
  const rem = remInfo(), piM = ESC.pi ?? rem?.monthly ?? 2;
  const cer = A.cerScenario(rows, A.fixedCurve(rows), idx.cer, settle, piM / 100, E);
  const list = A.compare({ rows, tasas, idx, days: CMP.days, cer });
  const fin = o => CMP.monto * Math.pow(1 + o.tea, CMP.days / 365);
  const maxT = Math.max(...list.map(o => o.tea), 0.01);
  const bars = list.map(o => `<div class="bar"><span class="bl">${esc(o.name)}</span><span class="bt"><i style="width:${(o.tea / maxT * 100).toFixed(1)}%;background:${o.id === 'lecap' ? 'var(--accent)' : 'var(--s2)'}"></i></span><b class="mono">${pct(o.tea)}</b></div>`).join('');
  const banks = (tasas?.plazoFijo || []).map(b => ({ ...b, ...A.bankRate(b, CMP.days) })).sort((a, b) => b.tea - a.tea);
  const funds = [...(tasas?.mm || [])].sort((a, b) => b.tea - a.tea);
  el.innerHTML = `<section class="panel">
    <div class="phead"><h2>Comparar inversiones en pesos</h2>
      <div class="filters">
        <label>Monto ($) <input type="number" id="cmpM" min="0" step="any" value="${CMP.monto}" style="width:140px"></label>
        <label>Plazo <select id="cmpD">${[30, 60, 90, 180, 270, 365].map(d => `<option value="${d}"${d === CMP.days ? ' selected' : ''}>${d} días</option>`).join('')}</select></label>
      </div></div>
    <p class="desc">Cuánto rinde cada alternativa al mismo plazo, todo pasado a tasa efectiva anual (TEA) para poder compararlo. Las tasas variables (money market, caución, plazo fijo renovado) suponen que la tasa de hoy se mantiene. No incluye impuestos ni comisiones.</p>
    <div class="bars">${bars}</div>
    ${tbl([['Alternativa', o => `<b>${esc(o.name)}</b><div class="sub">${esc(o.detail)}</div>`, 'l wrap'], ['TNA', o => pct(o.tna)], ['TEA', o => `<b>${pct(o.tea)}</b>`],
           [`Tenés a ${CMP.days} días`, o => '$ ' + nf(fin(o), 0)], ['Ganancia', o => '$ ' + nf(fin(o) - CMP.monto, 0)], ['Liquidez', o => esc(o.liq), 'l wrap'], ['Riesgo', o => esc(o.risk), 'l wrap']], list)}
    <details><summary>Plazo fijo: todos los bancos (${banks.length})</summary>
      ${tbl([['Entidad', b => esc(b.entidad), 'l'], ['Plazo usado', b => b.p + ' días'], ['TNA', b => pct(b.tna)], ['TEA', b => `<b>${pct(b.tea)}</b>`]], banks)}</details>
    <details><summary>Fondos money market (${funds.length} más grandes)</summary>
      ${tbl([['Fondo', f => esc(f.fondo), 'l'], ['Patrimonio', f => '$ ' + nf(f.patrimonio / 1e9, 0) + ' mil M'], ['Período', f => `${fdate(f.desde)} → ${fdate(f.hasta)}`], ['TNA', f => pct(f.tna)], ['TEA', f => `<b>${pct(f.tea)}</b>`]], funds)}</details>
    <p class="desc">Fuentes: Lecaps de data912; plazo fijo y fondos de ArgentinaDatos (BCRA y CAFCI); caución aproximada con la tasa de pases a 1 día entre terceros del BCRA. El rendimiento de los fondos se mide sobre los últimos días disponibles y se va estabilizando a medida que se acumula una semana de datos.</p>
  </section>`;
}
document.getElementById('cmp').addEventListener('change', e => {
  if (e.target.id === 'cmpM') CMP.monto = +e.target.value || 0;
  else if (e.target.id === 'cmpD') CMP.days = +e.target.value;
  else return;
  renderCompare(LAST.rows, LAST.ctx, LAST.settle);
});
