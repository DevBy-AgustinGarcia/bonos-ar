/* ---------- Exportar CSV (separador ; y coma decimal, para abrir directo en Excel en español) ---------- */
function downloadCSV(name, header, lines) {
  const cellOf = v => v == null || (typeof v === 'number' && !isFinite(v)) ? '' :
    v instanceof Date ? E.iso(v) : typeof v === 'number' ? String(+v.toFixed(6)).replace('.', ',') :
    /[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
  const text = '﻿' + [header, ...lines].map(l => l.map(cellOf).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const CSV_COLS = [['tk','Bono'],['name','Nombre'],['issuer','Emisor'],['sym','Especie'],['mat','Vencimiento'],['days','Días'],['price','Precio'],['chg','Var. %',v=>v*100],
  ['vt','Valor técnico'],['parity','Paridad %',v=>v*100],['tir','TIR %',v=>v*100],['md','Duration mod.'],['tna','TNA %',v=>v*100],['tem','TEM %',v=>v*100],
  ['leg','Pata'],['rate','Cupón %'],['nextDate','Próximo pago'],['nextAmt','Monto próximo pago'],['vol','Volumen']];
function exportTable() {
  if (!LAST.sorted) return;
  const f = (r, [k,, fn]) => r[k] == null ? null : fn ? fn(r[k]) : r[k];
  downloadCSV(`bonos-${LAST.sec.id}-${E.iso(new Date())}.csv`, CSV_COLS.map(c => c[1]), LAST.sorted.map(r => CSV_COLS.map(c => f(r, c))));
}

/* ---------- Calendario de pagos ---------- */
const groupTitle = g => SECTIONS.find(s => s.g === g)?.title || g;
function calendarRows(rows, horizon, group) {
  const until = Date.now() + horizon * 864e5, out = [];
  for (const r of rows) {
    if (!r.flows || (group && r.b.group !== group)) continue;
    for (const f of r.flows) if (+f.date <= until)
      out.push({ date: f.date, tk: r.tk, name: r.name, issuer: r.issuer, group: r.b.group, unit: r.unit, interest: f.interest, amort: f.amort, amt: f.amt, projected: r.projected || r.b.cer || r.b.kind === 'float' });
  }
  return out.sort((a, b) => a.date - b.date || a.tk.localeCompare(b.tk));
}
function renderCalendar(rows) {
  const el = document.getElementById('cal');
  const H = +(document.getElementById('calH')?.value || 90), G = document.getElementById('calG')?.value || '';
  const list = calendarRows(rows, H, G);
  LAST.cal = list;
  const groups = [...new Set(rows.map(r => r.b.group))];
  const byMonth = {};
  for (const p of list) (byMonth[E.iso(p.date).slice(0, 7)] ||= []).push(p);
  const monthName = k => E.D(k + '-01').toLocaleDateString('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const unitLbl = u => u === 'ARS' ? '$' : 'US$';
  el.innerHTML = `<section class="panel">
    <div class="phead"><h2>Calendario de pagos</h2>
      <div class="filters">
        <label>Próximos <select id="calH">${[30,90,180,365].map(d => `<option value="${d}"${d===H?' selected':''}>${d} días</option>`).join('')}</select></label>
        <label>Tipo <select id="calG"><option value="">Todos</option>${groups.map(g => `<option value="${g}"${g===G?' selected':''}>${esc(groupTitle(g))}</option>`).join('')}</select></label>
        <button type="button" id="calCsv">Exportar CSV</button>
      </div></div>
    <p class="desc">Pagos de renta y amortización por cada 100 de valor nominal original, en la moneda en que cotiza el bono. Los CER se muestran con el coeficiente de hoy y los de tasa variable con la tasa de hoy (*: proyectado). Tocá un bono para ver su ficha.</p>
    ${Object.keys(byMonth).map(k => `<h3 class="month">${monthName(k)} <span>${byMonth[k].length} pagos</span></h3>
      <div class="scroll"><table class="cal"><thead><tr><th class="l">Fecha</th><th class="l">Bono</th><th class="l">Tipo</th><th class="l">Emisor</th><th>Renta</th><th>Amortización</th><th>Total</th></tr></thead><tbody>
      ${byMonth[k].map(p => `<tr><td class="l">${fdate(p.date)}</td><td class="tk l"><button type="button" class="lnk" data-tk="${esc(p.tk)}">${esc(p.tk)}</button></td>
        <td class="l">${esc(groupTitle(p.group))}</td><td class="l nm">${esc(p.issuer)}</td>
        <td>${nf(p.interest, 3)}</td><td>${nf(p.amort, 3)}</td><td><b>${unitLbl(p.unit)} ${nf(p.amt, 3)}</b>${p.projected ? '*' : ''}</td></tr>`).join('')}
      </tbody></table></div>`).join('') || '<p class="desc">No hay pagos en ese plazo.</p>'}
  </section>`;
}
