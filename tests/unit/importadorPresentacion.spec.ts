import { expect, test } from 'playwright/test';
import { validarPresentacionPropuesta } from '../../src/components/admin/importador/presentacionPropuesta.utils';
import { esErrorConflictoApi } from '../../src/utils/apiError';
import { validarSeleccionAtributo } from '../../src/components/admin/importador/atributoPropuesta.utils';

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

test('acepta orden positivo y presentación principal opcionales', () => {
  const result = validarPresentacionPropuesta({
    ...base,
    order: '2',
    principal: true,
  });
  expect(result.ok).toBe(true);
  if (result.ok) {
    expect(result.body.order).toBe(2);
    expect(result.body.principal).toBe(true);
  }
});

test('rechaza orden no entero o no positivo', () => {
  expect(validarPresentacionPropuesta({ ...base, order: '0' })).toEqual({
    ok: false,
    error: 'El orden debe ser un entero positivo.',
  });
  expect(validarPresentacionPropuesta({ ...base, order: '1.5' }).ok).toBe(false);
});

test('detecta errores HTTP 409 de conflicto', () => {
  expect(
    esErrorConflictoApi({ isAxiosError: true, response: { status: 409 } }),
  ).toBe(true);
  expect(
    esErrorConflictoApi({ isAxiosError: true, response: { status: 500 } }),
  ).toBe(false);
  expect(esErrorConflictoApi(new Error('normal'))).toBe(false);
});

const catalogoAtributos = [
  {
    idAtributo: 9,
    name: 'Material',
    type: 'TEXTO' as const,
    unit: null,
    values: [
      { idValor: 91, value: 'Látex' },
      { idValor: 92, value: 'Plástico' },
    ],
  },
];

test('valida y construye la selección de un atributo manual del catálogo', () => {
  expect(
    validarSeleccionAtributo(catalogoAtributos, '9', '91', '  Confirmado en bodega  '),
  ).toEqual({
    ok: true,
    body: { idAtributo: 9, idValor: 91, reason: 'Confirmado en bodega' },
  });
  expect(validarSeleccionAtributo(catalogoAtributos, '9', '91', '')).toEqual({
    ok: true,
    body: { idAtributo: 9, idValor: 91 },
  });
});

test('rechaza atributo, valor o justificación inválidos en la selección manual', () => {
  expect(validarSeleccionAtributo(catalogoAtributos, '', '91', '')).toEqual({
    ok: false,
    error: 'Selecciona un atributo del catálogo.',
  });
  expect(validarSeleccionAtributo(catalogoAtributos, '999', '91', '')).toEqual({
    ok: false,
    error: 'El atributo seleccionado no está disponible en el catálogo.',
  });
  expect(validarSeleccionAtributo(catalogoAtributos, '9', '', '').ok).toBe(false);
  expect(validarSeleccionAtributo(catalogoAtributos, '9', '92', 'x'.repeat(1001)).ok).toBe(
    false,
  );
});
