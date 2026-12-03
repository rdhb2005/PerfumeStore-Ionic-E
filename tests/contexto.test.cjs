const assert = require('node:assert/strict');
const { test } = require('node:test');
const { evaluarContexto, distanciaMetros } = require(process.argv[2]);
const ahora = Date.parse('2026-12-01T12:00:00Z');
const zona = { latitud: 24, longitud: -104 };
const punto = (cambio = {}) => ({ ...zona, precision: 12, fecha: new Date(ahora).toISOString(), ...cambio });
const evaluar = (conexion, centro = zona, posicion = punto()) => evaluarContexto(conexion, centro, posicion, ahora);

test('Regla 1: dentro de la zona y API disponible', () => {
  const r = evaluar(true); assert.equal(r.regla, 1); assert.equal(r.permiteVenta, true); assert.equal(r.permiteBorrador, true);
});
test('Regla 2: fuera de la zona con API disponible', () => {
  const r = evaluar(true, zona, punto({latitud: 24.003})); assert.equal(r.regla, 2); assert.equal(r.permiteVenta, false); assert.ok(r.distancia > 200); assert.equal(r.permiteBorrador, true);
});
test('Regla 3: sin API, dentro o fuera de zona', () => {
  for (const p of [punto(), punto({latitud: 24.003}), null]) {
    const r = evaluar(false, zona, p); assert.equal(r.regla, 3); assert.equal(r.permiteVenta, false); assert.equal(r.permiteBorrador, true);
  }
});
test('Sin zona configurada no autoriza ventas', () => { assert.equal(evaluar(true, null).permiteVenta, false); });
test('Sin ubicación no autoriza ventas', () => { assert.equal(evaluar(true, zona, null).zona, 'sin-ubicacion'); assert.equal(evaluar(true, zona, null).permiteVenta, false); });
test('Lectura antigua no autoriza ventas', () => { assert.equal(evaluar(true, zona, punto({fecha: new Date(ahora - 61000).toISOString()})).permiteVenta, false); });
test('GPS impreciso no autoriza ventas', () => { assert.equal(evaluar(true, zona, punto({precision: 51})).zona, 'imprecisa'); assert.equal(evaluar(true, zona, punto({precision: 51})).permiteVenta, false); });
test('Coordenadas inválidas no autorizan ventas', () => { assert.equal(evaluar(true, zona, punto({latitud: 100})).permiteVenta, false); });
test('Distancia Haversine de 0 y de ~111 m', () => { assert.equal(distanciaMetros(zona, zona), 0); assert.ok(Math.abs(distanciaMetros(zona, { ...zona, latitud: 24.001 }) - 111.2) < 0.5); });
test('El límite de 200 m clasifica puntos a 199 y 201 m', () => {
  const latitud = m => zona.latitud + m / 6371000 * 180 / Math.PI;
  assert.equal(evaluar(true, zona, punto({latitud: latitud(199)})).regla, 1);
  assert.equal(evaluar(true, zona, punto({latitud: latitud(201)})).regla, 2);
});
