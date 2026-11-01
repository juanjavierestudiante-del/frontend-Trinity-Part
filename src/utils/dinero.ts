import Decimal from 'decimal.js';

export const calcularTotalLinea = (
  precioUnitario: string | number | null | undefined,
  cantidad: number
): string | null => {
  if (precioUnitario == null || !Number.isFinite(cantidad) || cantidad <= 0) return null;
  return new Decimal(precioUnitario)
    .times(cantidad)
    .toDecimalPlaces(1, Decimal.ROUND_CEIL)
    .toFixed(2);
};

export const formatearBs = (valor: string | number): string => `Bs. ${new Decimal(valor).toFixed(2)}`;
