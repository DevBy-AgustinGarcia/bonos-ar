# Panel de bonos argentinos

Página estática, sin build ni dependencias: HTML y JS plano, Node solo para tests y tareas, Python solo con biblioteca estándar. El repo es público y cada push a `main` publica el sitio. Qué hace cada archivo está en [README.md](README.md).

## Si vas a tocar...

| Qué | Leé antes | Tené en cuenta |
|---|---|---|
| Valuación (`engine.js`) | El `case` de ese `kind` y su bloque en `tests/engine.test.js` | Lo usan la página, `snapshot.js` y `export.js` |
| Análisis (`analysis.js`) | `tests/analysis.test.js` | Recibe las filas ya valuadas; no lee archivos ni pantalla |
| Condiciones de un bono (`catalog.json`) | Otro bono del mismo `kind` | Dato supuesto: `"ok": false` y el motivo en `notes` |
| Cálculo de filas | `computeRows` en `engine.js` y su bloque en `tests/engine.test.js` | Lo usan la página, `snapshot.js` y `export.js`; estos dos saltean las filas sin precio |
| Página (`index.html` y `js/`) | Solo el archivo de `js/` de esa pestaña (lista en el README) | Son scripts comunes que comparten variables globales: el orden de carga en `index.html` importa. Un archivo nuevo en `js/` se suma ahí; uno fuera de `js/`, también al paso "Armar el sitio" del workflow |
| Datos (`update.py`) | El docstring y quién lee ese JSON | Si una fuente cae, queda el archivo anterior |
| Campos de `data/latest.*` o `data/history/` | `renderData` en `js/datos-abiertos.js` | Son datos abiertos que lee gente de afuera: agregá campos al final, sin renombrar ni sacar |

## Comandos

- Tests: `node --test tests/*.test.js`
- Página local: `python server.py` (puerto 8020, también en `.claude/launch.json`). Guarda sus datos en `.local/data/`.
- Rehacer la foto de valuación: `node tests/catalogo.test.js --rehacer`, solo cuando el cambio de números es a propósito. Mostrá qué bonos cambiaron y por qué.

## Convenciones

- Código, comentarios y commits en español. Los comentarios cuentan el porqué o la regla financiera.
- `engine.js` y `analysis.js` son funciones puras que corren en navegador y en Node. La lectura de archivos y la pantalla quedan afuera.
- TIR, paridad y variaciones viajan en decimales (0,15 = 15 %); las tasas del catálogo y de los índices, en porcentaje.
- Los valores esperados de un test salen de una cuenta hecha aparte o de una fuente, no de copiar lo que devuelve el código. El reloj se fija con `conHora`.
- Un test con `skip` documenta un bug conocido y tiene al lado uno "HOY" con el comportamiento actual. Al arreglarlo, sacá el `skip` y borrá el "HOY".

## Forma de trabajo

1. Si el cambio toca más de un archivo o altera números, mostrá primero un plan corto con criterios comprobables y esperá el OK. Lo demás, hacelo directo.
2. Buscá un precedente en el repo y seguilo. Hacé el cambio más chico que cumple el pedido; lo que veas de paso, nombralo en una línea.
3. Al diagnosticar, separá evidencia (lo que reprodujiste) de hipótesis.
4. Antes de darlo por hecho, usá el skill [verificar](.claude/skills/verificar/SKILL.md).
5. Informá primero el resultado: qué cambió, qué falló y qué quedó sin probar.

## Límites

- **Push y ejecución manual del workflow:** los dos publican. Mostrá el diff y pedí el OK cada vez.
- **`data/`:** lo escribe la tarea programada. Dejalo fuera de tus commits, y hacé `git pull --rebase` antes del push porque `main` avanza sola varias veces por día.
- **Secretos y datos personales:** fuera del repo.
- **Costo:** todo corre en servicios gratuitos. Proponé antes de sumar un servicio, una dependencia o un paso de build.
- **Datos:** se muestran como referencia, sin recomendar inversiones.
