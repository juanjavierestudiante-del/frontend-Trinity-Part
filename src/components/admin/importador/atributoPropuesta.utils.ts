import type {
  AtributoCatalogoOpcion,
  CrearAtributoPropuestaBody,
} from '../../../types/importador.types';

export type SeleccionAtributoValidation =
  | { ok: true; body: CrearAtributoPropuestaBody }
  | { ok: false; error: string };

export function validarSeleccionAtributo(
  attributes: AtributoCatalogoOpcion[],
  idAtributo: string,
  idValor: string,
  reason: string,
): SeleccionAtributoValidation {
  const attributeId = Number(idAtributo);
  const valueId = Number(idValor);
  if (!Number.isInteger(attributeId) || attributeId < 1) {
    return { ok: false, error: 'Selecciona un atributo del catálogo.' };
  }
  const attribute = attributes.find((item) => item.idAtributo === attributeId);
  if (!attribute) {
    return { ok: false, error: 'El atributo seleccionado no está disponible en el catálogo.' };
  }
  if (!Number.isInteger(valueId) || valueId < 1) {
    return { ok: false, error: 'Selecciona un valor del catálogo.' };
  }
  const value = attribute.values.find((item) => item.idValor === valueId);
  if (!value) {
    return {
      ok: false,
      error: `El valor seleccionado no pertenece al atributo "${attribute.name}".`,
    };
  }
  const trimmedReason = reason.trim();
  if (trimmedReason.length > 1000) {
    return { ok: false, error: 'La justificación supera 1000 caracteres.' };
  }
  return {
    ok: true,
    body: {
      idAtributo: attributeId,
      idValor: valueId,
      ...(trimmedReason ? { reason: trimmedReason } : {}),
    },
  };
}
