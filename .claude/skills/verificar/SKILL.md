---
name: verificar
description: Verifica con evidencia un cambio en el panel de bonos (tests, foto de valuación, datos publicados, pantalla). Usar antes de dar un cambio por hecho o de proponer un commit, y cuando pidan probar o verificar algo.
---

# Verificar

Cada criterio termina en **cumple**, con evidencia que se pueda mirar (salida de un comando, valor leído de la página), en **no cumple** o en **no verificado**, con lo que falta. Releer el código y ver que "parece bien" es no verificado.

Los comandos corren desde la raíz del repo.

## 1. Criterios

Tomá los del plan aprobado. Si no hubo plan, escribí uno por cada cosa que se pidió y uno por lo que tiene que seguir igual.

Termina con la lista escrita.

## 2. Tests

```
node --test tests/*.test.js
```

Un comportamiento nuevo o corregido necesita un test que falle sin el cambio. Los únicos `skip` son los de bugs conocidos que ya estaban.

Termina con 0 fallas.

## 3. Foto del catálogo

La foto es parte de los tests. Si falla:

- **El cambio de números no era buscado:** es una regresión, se corrige el código.
- **Era buscado:** recalculá al menos un bono afectado por fuera del motor. Recién ahí corré `node tests/catalogo.test.js --rehacer` y revisá `git diff tests/fixtures/valuacion.json`.
- **Bono nuevo sin CER en los datos fijos:** sumá las fechas que falten a `tests/fixtures/mercado.json`.

Termina cuando cada bono que cambió en la foto tiene su explicación.

## 4. Datos publicados

Si cambió `engine.js`, `export.js`, `snapshot.js` o `catalog.json`:

```
node .claude/skills/verificar/datos.js
```

Compara, con los datos de hoy, lo que se publicaba y lo que se va a publicar. Si el cambio ya está commiteado, pasale el commit anterior.

Si cambió `update.py`, bajá todo a una carpeta ignorada por git y compará claves y cantidades contra `data/`:

```
mkdir -p .local/verificar && cp data/*.json .local/verificar/
python -c "import update, pathlib; update.DATA = pathlib.Path('.local/verificar'); update.main(force=True)"
```

Una fuente que da `ERROR` deja su parte en no verificado.

Termina cuando cada diferencia está explicada por un criterio.

## 5. Pantalla

Solo si cambió algo que se ve: `index.html`, `js/`, `analysis.js` o un valor que la página muestra.

1. Levantá `panel-bonos` de `.claude/launch.json`. Después de editar, recargá con `location.reload()`: cambiar solo el hash deja el código viejo.
2. Recorré las pestañas afectadas y leé el valor o el texto con JS o con el texto de la página. Sacá una captura solo si el criterio es visual, y ahí mirá también el ancho de celular.
3. Revisá que la consola no tenga errores.

Termina cuando cada criterio visible tiene el valor leído.

## 6. Informe

Un renglón por criterio con su resultado y su evidencia. Después, lo que falló y lo que quedó sin probar. Con algo en "no cumple", el cambio no está listo para commit.
