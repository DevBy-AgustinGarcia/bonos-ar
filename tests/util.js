'use strict';
const assert = require('node:assert/strict');

/* Compara decimales con tolerancia absoluta. */
function cerca(real, esperado, tol = 1e-8) {
  assert.ok(typeof real === 'number' && Math.abs(real - esperado) <= tol, `esperado ${esperado} ± ${tol}, llegó ${real}`);
}

/* Corre fn con el reloj clavado en un instante UTC: el motor lee la fecha de hoy con Date.now(). */
function conHora(instante, fn) {
  const real = Date.now;
  Date.now = () => new Date(instante).getTime();
  try { return fn(); } finally { Date.now = real; }
}

module.exports = { cerca, conHora };
