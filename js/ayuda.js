/* ---------- Glosario (al pasar el mouse, enfocar o tocar) ---------- */
const TIRTXT = 'Tasa interna de retorno: el rendimiento anual si comprás hoy al precio de mercado y llegás al vencimiento cobrando todos los pagos.';
const GLOSS = {
  'Bono': 'Ticker con el que cotiza en BYMA. Tocalo para ver la ficha completa.',
  'Var.': 'Variación del precio en el día.',
  'Días': 'Días que faltan hasta el vencimiento.', 'Días al vto.': 'Días que faltan hasta el vencimiento.',
  'Precio': 'Precio de mercado por cada 100 de valor nominal. Incluye los intereses corridos.',
  'Valor téc.': 'Valor técnico: capital que falta pagar más los intereses ya devengados (con el ajuste por CER o dólar si corresponde). Es lo que valdría el bono "a la par" hoy.',
  'Valor técnico': 'Capital que falta pagar más los intereses ya devengados (con el ajuste por CER o dólar si corresponde). Es lo que valdría el bono "a la par" hoy.',
  'Paridad': 'Precio ÷ valor técnico. Por debajo de 100% el bono cotiza con descuento; por encima, con premio.',
  'TIR': TIRTXT,
  'TIR real': 'Rendimiento por encima de la inflación: el capital se ajusta por CER, así que una TIR real de 8% significa inflación + 8% anual.',
  'TIR US$': 'Rendimiento anual medido en dólares.',
  'TEA': 'Tasa efectiva anual: lo que rinde en un año reinvirtiendo los intereses. Sirve para comparar plazos distintos.',
  'TEA proy.': 'Tasa efectiva anual proyectada, suponiendo que la tasa variable de hoy (TAMAR, BADLAR u otra) se mantiene hasta el vencimiento.',
  'TNA': 'Tasa nominal anual: no reinvierte los intereses, por eso es menor que la TEA.',
  'TEM': 'Tasa efectiva mensual.',
  'Dur. mod.': 'Duration modificada: cuánto cambia el precio, en %, si la tasa se mueve 1 punto. Con 2 años de duration, 1 punto más de tasa baja el precio cerca de 2%. Sirve también como plazo promedio.',
  'Duration mod.': 'Cuánto cambia el precio, en %, si la tasa se mueve 1 punto. Con 2 años de duration, 1 punto más de tasa baja el precio cerca de 2%.',
  'Pata': 'En los duales, cuál de las dos tasas paga más con los valores de hoy.',
  'Cupón': 'Tasa de interés anual que paga el bono sobre el capital.',
  'Próx. pago': 'Fecha del próximo cobro de renta o amortización.',
  'Monto': 'Lo que se cobra en el próximo pago por cada 100 de valor nominal.',
  'Vol. $': 'Monto operado hoy. Si es 0, el precio puede estar desactualizado y la TIR no es confiable.',
  'Especie': 'Código con el que cotiza: la terminada en D es el precio en dólares MEP y la C en dólares cable.',
  'Base de cálculo': 'Convención para contar los días de intereses: 30/360 usa meses de 30 días; Act/365 usa los días reales.',
  'MEP (AL30)': 'Dólar MEP: sale de comprar AL30 en pesos y venderlo en dólares.',
  'CCL (GD30)': 'Contado con liquidación: igual que el MEP pero con GD30 en su versión cable, de modo que los dólares quedan afuera.',
  'A3500': 'Tipo de cambio mayorista oficial que publica el BCRA (Comunicación A 3500). Es el que usan los bonos dollar linked.',
  'TAMAR priv. TNA': 'Tasa de los depósitos a plazo fijo grandes de bancos privados. Es la referencia de los bonos TAMAR.',
  'BADLAR priv. TNA': 'Tasa de los depósitos a plazo fijo de más de un millón de pesos en bancos privados.',
  'CER (liquidación)': 'Coeficiente de Estabilización de Referencia: índice de inflación que ajusta el capital de los bonos CER, al día de liquidación.',
  'Riesgo país': 'Sobretasa que paga la deuda argentina en dólares sobre los bonos del Tesoro de EE.UU., en puntos básicos (100 pb = 1%).',
  'Riesgo país est.': 'Estimación propia: sobretasa promedio de los Globales sobre el Tesoro de EE.UU., en puntos básicos (100 pb = 1%).',
};
const g = l => GLOSS[l] ? `<span class="gl" data-g="${esc(l)}">${l}</span>` : l;
const tipEl = document.getElementById('tip');
function showTip(el) {
  const t = GLOSS[el.dataset.g]; if (!t) return hideTip();
  tipEl.textContent = t;
  try { tipEl.showPopover(); } catch { return; }
  const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  tipEl.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
  tipEl.style.top = (r.bottom + h + 12 < innerHeight ? r.bottom + 6 : Math.max(8, r.top - h - 6)) + 'px';
}
function hideTip() { try { tipEl.hidePopover(); } catch {} }
const tipTarget = e => e.target.closest?.('[data-g]') || e.target.querySelector?.(':scope > [data-g]');
document.addEventListener('mouseover', e => { const el = tipTarget(e); el ? showTip(el) : hideTip(); });
document.addEventListener('focusin', e => { const el = tipTarget(e); el ? showTip(el) : hideTip(); });
document.addEventListener('focusout', hideTip);
document.addEventListener('click', e => { const el = e.target.closest('[data-g]'); el ? showTip(el) : hideTip(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); });
window.addEventListener('scroll', hideTip, true);
