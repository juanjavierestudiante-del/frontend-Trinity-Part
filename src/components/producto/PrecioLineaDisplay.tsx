import type {
  PrecioPresentacionPublica,
  PresentacionProductoPublica,
} from '../../types/catalogo.types';
import { calcularTotalLinea, formatearBs } from '../../utils/dinero';
import { estaDisponible } from './seleccionProducto.utils';

interface Props {
  precio: PrecioPresentacionPublica | null;
  presentacion: PresentacionProductoPublica | null;
  cantidad: number;
  compacto?: boolean;
}

export default function PrecioLineaDisplay({
  precio,
  presentacion,
  cantidad,
  compacto = false,
}: Props) {
  if (!precio) {
    return <p className="text-sm font-semibold text-muted">Calculando precio…</p>;
  }

  if (!estaDisponible(precio) || !precio.precioUnitario) {
    return (
      <p className="text-sm font-semibold text-red-700" role="status">
        No disponible para este color
      </p>
    );
  }

  const total = calcularTotalLinea(precio.precioUnitario, cantidad);
  const referencia = precio.precioReferencia;
  const mostrarReferencia =
    referencia != null &&
    presentacion != null &&
    Number(referencia) !== Number(precio.precioUnitario);

  if (compacto) {
    return (
      <section aria-label="Precio del producto" aria-live="polite" className="space-y-1">
        <p className="font-display text-3xl font-black leading-none text-primary-dark">
          {formatearBs(precio.precioUnitario)}
        </p>
        <p className="text-xs font-medium text-muted">por unidad</p>
        {mostrarReferencia && referencia != null && presentacion ? (
          <p className="text-sm font-semibold text-ink">
            {formatearBs(referencia)} por {presentacion.nombre}
          </p>
        ) : null}
        {total != null ? (
          <p className="text-sm text-ink">
            {cantidad} unidades · <strong>Total {formatearBs(total)}</strong>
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
            {formatearBs(precio.precioUnitario)}
          </p>
          <span className="pb-0.5 text-sm font-medium text-muted">por unidad</span>
        </div>
        {mostrarReferencia && referencia != null && presentacion ? (
          <p className="text-sm font-semibold text-ink">
            {formatearBs(referencia)} por {presentacion.nombre}
            {presentacion.unidadesReferencia > 1
              ? ` (${presentacion.unidadesReferencia} unidades)`
              : ''}
          </p>
        ) : null}
      </div>
      {total != null ? (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-white/45 pt-2 text-sm text-ink">
          <span>
            {cantidad} unidades × {formatearBs(precio.precioUnitario)}
          </span>
          <strong>Total: {formatearBs(total)}</strong>
        </div>
      ) : null}
    </section>
  );
}
