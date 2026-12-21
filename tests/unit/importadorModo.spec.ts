import { expect, test } from 'playwright/test';
import {
  MODOS_TRABAJO,
  etiquetaModoTrabajo,
  validarCreacionBorrador,
} from '../../src/components/admin/importador/modoTrabajo.utils';

test('expone los tres modos de creación del importador', () => {
  expect(MODOS_TRABAJO.map((item) => item.value)).toEqual([
    'new',
    'reference',
    'existing-copy',
  ]);
  expect(etiquetaModoTrabajo('new')).toBe('Producto nuevo');
  expect(etiquetaModoTrabajo('reference')).toContain('referencia');
  expect(etiquetaModoTrabajo('existing-copy')).toContain('Copia editable');
  expect(etiquetaModoTrabajo(undefined)).toBe('Producto nuevo');
});

test('construye el body de producto nuevo sin productId', () => {
  const result = validarCreacionBorrador({
    mode: 'new',
    name: '  Vasos 200 ml  ',
    initialMessage: '  Crea un producto nuevo  ',
    productId: 42,
  });
  expect(result).toEqual({
    ok: true,
    body: {
      name: 'Vasos 200 ml',
      initialMessage: 'Crea un producto nuevo',
      mode: 'new',
    },
  });
});

test('exige producto activo para reference y existing-copy y lo envía en el body', () => {
  expect(
    validarCreacionBorrador({
      mode: 'reference',
      name: 'Inspirado',
      initialMessage: '',
      productId: null,
    }),
  ).toEqual({
    ok: false,
    error: 'Selecciona un producto activo para usar como referencia.',
  });
  expect(
    validarCreacionBorrador({
      mode: 'existing-copy',
      name: 'Copia',
      initialMessage: 'Cambia la descripción',
      productId: 42,
    }),
  ).toEqual({
    ok: true,
    body: {
      name: 'Copia',
      initialMessage: 'Cambia la descripción',
      mode: 'existing-copy',
      productId: 42,
    },
  });
});

test('rechaza nombre vacío y mensaje inicial demasiado largo', () => {
  expect(
    validarCreacionBorrador({ mode: 'new', name: '  ', initialMessage: '' }),
  ).toEqual({ ok: false, error: 'El nombre provisional es obligatorio.' });
  expect(
    validarCreacionBorrador({
      mode: 'new',
      name: 'Producto',
      initialMessage: 'x'.repeat(5001),
    }),
  ).toEqual({
    ok: false,
    error: 'El mensaje inicial no puede superar 5000 caracteres.',
  });
});
