import { expect, test } from 'playwright/test';
import {
  calcularCantidadComercial,
  calcularMaximoComercial,
  calcularMinimoComercial,
  calcularPrecioComercial,
  calcularSaltoComercial,
  calcularUnidadesSueltas,
  clasificarPresentacion,
  convertirCantidadComercialAFisica,
  obtenerEtiquetaUnidadVenta,
  obtenerPrecioUnitarioEquivalente,
  validarCoherenciaPresentacion,
} from '../../src/utils/presentacionVenta';
import { calcularTotalLinea } from '../../src/utils/dinero';

const pack100 = { unidadesReferencia: 100, salto: 100, minimo: 100 };
const pack50 = { unidadesReferencia: 50, salto: 50, minimo: 50 };
const unidad = { unidadesReferencia: 1, salto: 1, minimo: 1 };
const tramo6 = { unidadesReferencia: 1, salto: 1, minimo: 6 };
const tramo60 = { unidadesReferencia: 1, salto: 1, minimo: 60 };
const incoherente = { unidadesReferencia: 100, salto: 10, minimo: 20 };

test('clasifica pack x100 y calcula su precio comercial', () => {
  expect(clasificarPresentacion(pack100)).toBe('PACK');
  expect(calcularPrecioComercial('0.18', pack100).toFixed(2)).toBe('18.00');
  expect(calcularMinimoComercial(pack100)).toBe(1);
  expect(calcularSaltoComercial(pack100)).toBe(1);
  expect(obtenerEtiquetaUnidadVenta(pack100)).toBe('paquete');
});

test('clasifica pack x50 y calcula su precio comercial', () => {
  expect(clasificarPresentacion(pack50)).toBe('PACK');
  expect(calcularPrecioComercial('0.68', pack50).toFixed(2)).toBe('34.00');
});

test('unidad conserva el precio unitario', () => {
  expect(clasificarPresentacion(unidad)).toBe('UNIT');
  expect(calcularPrecioComercial('5', unidad).toFixed(2)).toBe('5.00');
  expect(obtenerEtiquetaUnidadVenta(unidad)).toBe('unidad');
});

test('tramo desde 6 es TIER y conserva el precio unitario', () => {
  expect(clasificarPresentacion(tramo6)).toBe('TIER');
  expect(calcularPrecioComercial('7.92', tramo6).toFixed(2)).toBe('7.92');
  expect(calcularMinimoComercial(tramo6)).toBe(6);
  expect(calcularSaltoComercial(tramo6)).toBe(1);
});

test('tramo desde 60 es TIER y conserva el precio unitario', () => {
  expect(clasificarPresentacion(tramo60)).toBe('TIER');
  expect(calcularPrecioComercial('6.83', tramo60).toFixed(2)).toBe('6.83');
  expect(calcularMinimoComercial(tramo60)).toBe(60);
});

test('convierte cantidad comercial de packs a unidades físicas', () => {
  expect(convertirCantidadComercialAFisica(2, pack100)).toBe(200);
  expect(convertirCantidadComercialAFisica(3, pack50)).toBe(150);
  expect(convertirCantidadComercialAFisica(7, tramo6)).toBe(7);
});

test('convierte cantidad física a cantidad comercial', () => {
  expect(calcularCantidadComercial(200, pack100)).toBe(2);
  expect(calcularCantidadComercial(150, pack50)).toBe(3);
  expect(calcularCantidadComercial(9, unidad)).toBe(9);
});

test('stock físico insuficiente produce cero packs completos', () => {
  expect(calcularMaximoComercial(20, pack50)).toBe(0);
  expect(calcularUnidadesSueltas(20, pack50)).toBe(20);
  expect(calcularMaximoComercial(120, pack50)).toBe(2);
  expect(calcularUnidadesSueltas(120, pack50)).toBe(20);
});

test('una presentación incoherente nunca se clasifica como PACK', () => {
  const resultado = validarCoherenciaPresentacion(incoherente);
  expect(resultado.tipo).not.toBe('PACK');
  expect(resultado.coherente).toBe(false);
  expect(resultado.problemas.length).toBeGreaterThan(0);
  expect(clasificarPresentacion(incoherente)).not.toBe('PACK');
});

test('conversión de precio comercial exacta a cuatro decimales', () => {
  const pack100Result = obtenerPrecioUnitarioEquivalente('68', 100);
  expect(pack100Result).toEqual({ ok: true, precioUnitario: '0.6800' });

  const pack50Result = obtenerPrecioUnitarioEquivalente('34', 50);
  expect(pack50Result).toEqual({ ok: true, precioUnitario: '0.6800' });
});

test('precio comercial no representable calcula una referencia redondeada sin rechazar', () => {
  const pack12 = { unidadesReferencia: 12, salto: 12, minimo: 12 };
  const pack3 = { unidadesReferencia: 3, salto: 3, minimo: 3 };

  expect(obtenerPrecioUnitarioEquivalente('8', 12)).toEqual({
    ok: true,
    precioUnitario: '0.6667',
  });
  expect(obtenerPrecioUnitarioEquivalente('10', 3)).toEqual({
    ok: true,
    precioUnitario: '3.3333',
  });
  expect(obtenerPrecioUnitarioEquivalente('25', 50)).toEqual({
    ok: true,
    precioUnitario: '0.5000',
  });
  expect(obtenerPrecioUnitarioEquivalente('37', 100)).toEqual({
    ok: true,
    precioUnitario: '0.3700',
  });
  expect(calcularTotalLinea('8', 12, pack12)).toBe('8.00');
  expect(calcularTotalLinea('8', 24, pack12)).toBe('16.00');
  expect(calcularTotalLinea('8', 36, pack12)).toBe('24.00');
  expect(calcularTotalLinea('10', 3, pack3)).toBe('10.00');
});
