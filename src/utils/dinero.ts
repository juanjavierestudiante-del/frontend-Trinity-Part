import Decimal from 'decimal.js';
import { clasificarPresentacion, type PresentacionVenta } from './presentacionVenta';

export const calcularTotalLinea = (
  precioComercial: Decimal.Value | null | undefined,
  cantidad: number,
  presentacion?: PresentacionVenta | null,
): string | null => {
  if (
    precioComercial == null ||
    !Number.isFinite(cantidad) ||
    cantidad <= 0
  ) {
    return null;
  }
  const precio = new Decimal(precioComercial);
  const bruto =
    presentacion && clasificarPresentacion(presentacion) === 'PACK'
      ? new Decimal(cantidad)
          .div(presentacion.unidadesReferencia)
          .times(precio)
      : new Decimal(cantidad).times(precio);
  return bruto.toDecimalPlaces(1, Decimal.ROUND_CEIL).toFixed(2);
};

export const formatearBs = (valor: Decimal.Value): string =>
  `Bs. ${new Decimal(valor).toFixed(2)}`;
