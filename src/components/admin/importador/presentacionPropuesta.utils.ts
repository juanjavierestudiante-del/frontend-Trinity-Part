export interface PresentacionPropuestaForm {
  name: string;
  reason: string;
  unitsReference: string;
  minimum: string;
  step: string;
}

export interface PresentacionPropuestaBody {
  name: string;
  reason: string;
  unitsReference: number;
  minimum: number;
  step: number;
}

export type PresentacionPropuestaValidation =
  | { ok: true; body: PresentacionPropuestaBody }
  | { ok: false; error: string };

export function validarPresentacionPropuesta(
  form: PresentacionPropuestaForm,
): PresentacionPropuestaValidation {
  const units = Number(form.unitsReference);
  const minimum = Number(form.minimum);
  const step = Number(form.step);
  if (!form.name.trim()) {
    return { ok: false, error: 'El nombre de la presentación es obligatorio.' };
  }
  if (!Number.isInteger(units) || units < 1) {
    return { ok: false, error: 'Las unidades de referencia deben ser un entero positivo.' };
  }
  if (!Number.isInteger(minimum) || minimum < 1) {
    return { ok: false, error: 'El mínimo debe ser un entero positivo.' };
  }
  if (!Number.isInteger(step) || step < 1) {
    return { ok: false, error: 'El salto debe ser un entero positivo.' };
  }
  if (minimum % step !== 0) {
    return { ok: false, error: 'El mínimo debe ser múltiplo del salto.' };
  }
  return {
    ok: true,
    body: {
      name: form.name.trim(),
      reason: form.reason,
      unitsReference: units,
      minimum,
      step,
    },
  };
}
