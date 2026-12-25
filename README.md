# Panel de bonos argentinos

Precio, valor técnico, paridad, TIR y duration de los bonos y letras que cotizan en BYMA, separados por tipo: CER, TAMAR, duales, dollar linked, hard dólar, letras/tasa fija y otros. Se actualiza solo cada 15 minutos.

## Cómo usarlo

```bash
python server.py
```

Abrir http://localhost:8020. No necesita instalar nada (sólo Python 3).

## Archivos

- `update.py`: baja cotizaciones (data912) e índices del BCRA (CER, TAMAR, BADLAR, A3500) y la curva del Tesoro de EE.UU. a `data/`. El BCRA no permite pedidos desde el navegador, por eso se guardan como archivo.
- `analysis.js`: pestañas Análisis (inflación, devaluación y TAMAR implícitas, spread ley AR/NY, riesgo país), Escenarios (cambios de tasa, CER con inflación esperada del REM) y Comparar (Lecap vs plazo fijo, money market y caución).
- `snapshot.js`: guarda una foto de precio y TIR de cada bono en `data/history/AAAA-MM.csv`.
- `server.py`: servidor local que corre `update.py` cada 15 minutos (datos en `.local/data/`).
- `.github/workflows/actualizar.yml`: en GitHub corre lo mismo cada 15 min en horario de mercado y publica en Pages.
- `engine.js`: cálculo de flujos, valor técnico y TIR por tipo de instrumento.
- `catalog.json`: condiciones de emisión de cada instrumento, armadas a partir de las fichas técnicas de BYMA. Los que tienen `"ok": false` tienen algún dato supuesto (ver `notes`).
- `index.html`: la estructura y los estilos de la página. Su código está en `js/`:
  - `estado.js`: secciones, estado compartido, riesgo país publicado y formato de números y fechas.
  - `datos.js`: descarga de cotizaciones e índices.
  - `ayuda.js`: glosario y globos de ayuda.
  - `tabla.js`: favoritos, columnas, `render` (dibuja la pestaña activa) y gráfico principal.
  - `analisis.js`, `escenarios.js`, `comparar.js`: pantalla de esas pestañas (los cálculos están en `analysis.js`).
  - `calendario.js`: exportar CSV y calendario de pagos.
  - `ficha.js`: ficha de cada bono e historial.
  - `datos-abiertos.js`: pestaña Datos.
  - `filtros.js`: filtros y link compartible.
  - `inicio.js`: eventos generales y primera carga.

## Supuestos

- Liquidación T+1 hábil, sin feriados.
- CER con rezago de 10 días hábiles.
- TAMAR/BADLAR futuras = la última publicada (TIR proyectada).
- Duales CER/TAMAR: CER futuro = último publicado, así que la TIR es un piso.
- Instrumentos nuevos que aparezcan en data912 no se muestran hasta agregarlos al catálogo.

## Trabajar en local

`server.py` guarda sus datos en `.local/data/` (ignorado por git) y los sirve en lugar de `data/`, así no chocan con los que sube la tarea programada de GitHub.

## Datos abiertos y links compartibles

- `export.js` arma `data/latest.json` y `data/latest.csv` (todos los bonos de hoy) en cada actualización; la pestaña **Datos** del panel explica cada archivo y los campos.
- La URL guarda pestaña, filtros, orden y bono abierto (`#hd?scope=nac&sort=tir&dir=-1&bono=AL30`); el botón **Copiar link** la copia.
- **Mis bonos** (★) se guarda en el navegador de cada persona, no en el link.
