/* ---------- Pestaña Datos ---------- */
function renderData() {
  const base = location.hostname === 'localhost' || location.protocol === 'file:' ? 'https://devby-agustingarcia.github.io/bonos-ar/' : new URL('.', location.href).href;
  const d = new Date(), ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const files = [
    ['data/latest.json', 'Todos los bonos de hoy con precio, TIR, duration, paridad, próximo pago y volumen. El mejor punto de partida.'],
    ['data/latest.csv', 'Lo mismo en CSV (coma como separador y punto decimal), listo para Excel, Google Sheets o pandas.'],
    [`data/history/${ym}.csv`, 'Historial del mes: una foto de TIR, precio, duration, paridad y volumen de cada bono en cada actualización (otro archivo por mes).'],
    ['data/indices.json', 'Series del BCRA: CER, TAMAR, BADLAR, dólar A3500, inflación, REM, pases a 1 día y plazo fijo a 30 días.'],
    ['data/tasas.json', 'Plazo fijo por banco y fondos de dinero (money market), con su historial de cuota parte.'],
    ['data/ust.json', 'Curva de rendimientos del Tesoro de EE.UU., la base del riesgo país estimado.'],
    ['data/quotes.json', 'Última copia de las cotizaciones de data912. Para precios en vivo conviene pedirlos directo a data912.com.'],
    ['catalog.json', 'Condiciones de emisión de cada bono: cupones, amortizaciones, ajustes y fechas.'],
  ].map(([f, desc]) => ({ f, desc, url: base + f }));
  const fields = [
    ['ticker, nombre, emisor', 'Identificación del bono y quién lo emite.'],
    ['grupo', 'CER, TAMAR, DUAL, DL (dollar linked), HD (hard dólar), LETRAS u OTROS.'],
    ['moneda_precio', 'ARS o USD: la moneda en que está expresado el precio.'],
    ['precio, valor_tecnico', 'Por cada 100 de valor nominal original. El precio incluye los intereses corridos.'],
    ['paridad', 'Precio ÷ valor técnico, en decimales (0,85 = 85%).'],
    ['tir, tir_tipo', 'Rendimiento anual en decimales (0,15 = 15%). El tipo indica si es real (CER), en dólares o en pesos proyectada.'],
    ['duration_mod, dias_al_vto', 'Duration modificada en años y días hasta el vencimiento.'],
    ['variacion_dia, volumen', 'Variación diaria del precio en decimales y monto operado.'],
    ['tna, tem, pata', 'Sólo en letras y bonos con tasa fija (tna, tem) y en duales (pata ganadora).'],
    ['cupon_pct, proximo_pago, proximo_monto', 'Cupón anual en %, fecha y monto del próximo cobro.'],
    ['generado, liquidacion', 'Momento en que se armó el archivo y fecha de liquidación usada para los cálculos.'],
  ];
  document.getElementById('dat').innerHTML = `<section class="panel">
    <div class="phead"><h2>Datos abiertos</h2></div>
    <p class="desc">Todo lo que muestra esta página está disponible como archivos públicos, para usarlos en tu planilla, tu script o tu propio sitio. No hace falta registrarse ni pedir clave, y el servidor admite pedidos desde cualquier página web.</p>
    ${tbl([['Archivo', f => `<b>${esc(f.f)}</b><div class="sub">${esc(f.desc)}</div>`, 'l wrap'],
           ['Link', f => `<a href="${esc(f.url)}" target="_blank" rel="noopener">Abrir</a> · <button type="button" class="lnk" data-copy="${esc(f.url)}">Copiar link</button>`, 'l']], files)}
    <h3>Cómo usarlos</h3>
    <p class="desc">Google Sheets, en una celda (se refresca solo cada tanto):</p>
    <pre class="code">=IMPORTDATA("${esc(base)}data/latest.csv")</pre>
    <p class="desc">Python:</p>
    <pre class="code">import pandas as pd
df = pd.read_csv("${esc(base)}data/latest.csv")</pre>
    <p class="desc">JavaScript:</p>
    <pre class="code">const r = await fetch("${esc(base)}data/latest.json");
const { bonos } = await r.json();</pre>
    <h3>Campos de latest.json y latest.csv</h3>
    ${tbl([['Campo', f => `<b>${esc(f[0])}</b>`, 'l'], ['Qué es', f => esc(f[1]), 'l wrap']], fields)}
    <p class="desc">Los archivos se regeneran en cada actualización, varias veces por día hábil; cada uno indica cuándo se armó. Son datos de referencia, sin garantía de exactitud ni recomendación de inversión. Para operar, verificá siempre con tu broker.</p>
  </section>`;
}
