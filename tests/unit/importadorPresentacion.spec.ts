import { expect, test } from 'playwright/test';
import { validarPresentacionPropuesta } from '../../src/components/admin/importador/presentacionPropuesta.utils';

const base = {
  name: '10 unidades',
  reason: 'Pack confirmado',
  unitsReference: '10',
  minimum: '10',
  step: '10',
};

test('acepta una presentación coherente y devuelve números', () => {
  const result = validarPresentacionPropuesta(base);
  expect(result.ok).toBe(true);
  if (result.ok) {
    expect(result.body).toEqual({
      name: '10 unidades',
      reason: 'Pack confirmado',
      unitsReference: 10,
      minimum: 10,
      step: 10,
    });
  }
});

test('rechaza nombre vacío', () => {
  const result = validarPresentacionPropuesta({ ...base, name: '  ' });
  expect(result).toEqual({
    ok: false,
    error: 'El nombre de la presentación es obligatorio.',
  });
});

test('rechaza mínimo que no es múltiplo del salto', () => {
  const result = validarPresentacionPropuesta({ ...base, minimum: '7', step: '10' });
  expect(result).toEqual({
    ok: false,
    error: 'El mínimo debe ser múltiplo del salto.',
  });
});

test('rechaza cantidades no enteras o no positivas', () => {
  expect(validarPresentacionPropuesta({ ...base, unitsReference: '1.5' }).ok).toBe(false);
  expect(validarPresentacionPropuesta({ ...base, minimum: '0' }).ok).toBe(false);
  expect(validarPresentacionPropuesta({ ...base, step: 'x' }).ok).toBe(false);
});
