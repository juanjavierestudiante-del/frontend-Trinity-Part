import Decimal from 'decimal.js';
import type {
  PrecioPresentacionPublica,
  PresentacionProductoPublica,
} from '../../types/catalogo.types';
import { calcularTotalLinea, formatearBs } from '../../utils/dinero';
import {
  calcularCantidadComercial,
  calcularPrecioComercial,
  clasificarPresentacion,
  obtenerEtiquetaUnidadVenta,
} from '../../utils/presentacionVenta';
import { estaDisponible } from './seleccionProducto.utils';

interface Props {
  precio: PrecioPresentacionPublica | null;
  presentacion: PresentacionProductoPublica | null;
  cantidad: number;
  compacto?: boolean;
}

const pluralizar = (etiqueta: 'paquete' | 'unidad', cantidad: number) => {
  if (etiqueta === 'unidad') return cantidad === 1 ? 'unidad' : 'unidades';
  return cantidad === 1 ? 'paquete' : 'paquetes';
};

export default function PrecioLineaDisplay({
  precio,
  presentacion,
  cantidad,
  compacto = false,
}: Props) {
  if (!precio) {
    return <p className="text-sm font-semibold text-muted-strong">Calculando precio…</p>;
  }

  if (!estaDisponible(precio) || !precio.precioUnitario) {
    return (
      <p className="text-sm font-semibold text-danger-strong" role="status">
        No disponible para este color
      </p>
    );
  }

  const tipo = presentacion ? clasificarPresentacion(presentacion) : 'UNIT';
  const precioComercial =
    precio.precioComercial != null
      ? new Decimal(precio.precioComercial)
      : presentacion
        ? calcularPrecioComercial(precio.precioUnitario, presentacion)
        : new Decimal(precio.precioUnitario);
  const cantidadComercial = presentacion
    ? calcularCantidadComercial(cantidad, presentacion)
    : cantidad;
  const etiqueta = presentacion
    ? obtenerEtiquetaUnidadVenta(presentacion)
    : 'unidad';
  const unidadComercial = pluralizar(etiqueta, cantidadComercial);
  const total = calcularTotalLinea(precioComercial, cantidad, presentacion);
  const totalMinimo =
    tipo === 'TIER' && presentacion
      ? calcularTotalLinea(precioComercial, presentacion.minimo, presentacion)
      : null;

  if (compacto) {
    return (
      <section aria-label="Precio del producto" aria-live="polite" className="space-y-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <p className="font-display text-2xl font-black leading-none text-primary-dark md:text-3xl">
            {formatearBs(precioComercial)}
          </p>
          <p className="text-xs font-medium text-muted-strong">
            {tipo === 'PACK' && presentacion
              ? `por ${presentacion.nombre}`
              : 'por unidad'}
          </p>
        </div>
        {tipo === 'PACK' && (
          <p className="text-sm font-semibold text-ink">
            {formatearBs(precio.precioUnitario)} por unidad
          </p>
        )}
        {tipo === 'TIER' && presentacion && (
          <p className="text-sm font-semibold text-ink">
            Desde {presentacion.minimo} unidades
            {totalMinimo != null ? ` · Total mínimo ${formatearBs(totalMinimo)}` : ''}
          </p>
        )}
        {total != null ? (
          <p className="text-xs text-muted-strong md:text-sm md:text-ink">
            {cantidadComercial} {unidadComercial} · <strong className="text-ink">Total {formatearBs(total)}</strong>
          </p>
        ) : null}
      </section>
    );
  }

  return (
    <section aria-label="Precio del producto" className="space-y-2">
      <div aria-live="polite" className="space-y-1">
        <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
          <p className="font-display text-3xl font-black leading-none text-primary-dark sm:text-5xl">
            {formatearBs(precioComercial)}
          </p>
          <span className="pb-0.5 text-sm font-medium text-muted-strong">
            {tipo === 'PACK' && presentacion
              ? `por ${presentacion.nombre}`
              : 'por unidad'}
          </span>
        </div>
        {tipo === 'PACK' && (
          <p className="text-sm font-semibold text-ink">
            {formatearBs(precio.precioUnitario)} por unidad
          </p>
        )}
        {tipo === 'TIER' && presentacion && (
          <p className="text-sm font-semibold text-ink">
            Desde {presentacion.minimo} unidades
            {totalMinimo != null ? ` · Total mínimo ${formatearBs(totalMinimo)}` : ''}
          </p>
        )}
      </div>
      {total != null ? (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-glass/50 pt-2 text-sm text-ink">
          <span>
            {cantidadComercial} {unidadComercial} × {formatearBs(precioComercial)}
          </span>
          <strong>Total: {formatearBs(total)}</strong>
        </div>
      ) : null}
    </section>
  );
}
