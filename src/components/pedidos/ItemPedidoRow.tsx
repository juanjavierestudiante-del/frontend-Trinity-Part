import type { PedidoDetalleAdmin } from '../../services/admin/pedido.api';
import { getNombreDetallePedido } from '../../utils/pedidos';

interface ItemPedidoRowProps {
  detalle: PedidoDetalleAdmin & {
    totalLinea?: string | number;
    presentacionNombre?: string | null;
  };
  mutedClassName?: string;
}

export default function ItemPedidoRow({ detalle, mutedClassName = 'text-muted' }: ItemPedidoRowProps) {
  const sku = detalle.skuSnapshot ?? detalle.variante?.sku;
  const precio = Number(detalle.precioComercial ?? detalle.precioUnitario) || 0;
  const unidadesReferencia = detalle.unidadesReferencia ?? 1;
  const cantidadComercial =
    unidadesReferencia > 1
      ? detalle.cantidad / unidadesReferencia
      : detalle.cantidad;
  const totalLinea =
    detalle.totalLinea != null && detalle.totalLinea !== ''
      ? Number(detalle.totalLinea)
      : precio * cantidadComercial;

  return (
    <div className="flex flex-col">
      <p className="text-base font-medium">{getNombreDetallePedido(detalle)}</p>
      {(sku || detalle.presentacionNombre) ? (
        <p className={`mt-0.5 text-[11px] font-normal ${mutedClassName}`}>
          {[detalle.presentacionNombre, sku].filter(Boolean).join(' · ')}
        </p>
      ) : null}
      <p className="mt-1.5 text-sm">
        {cantidadComercial} × Bs. {precio.toFixed(2)}
      </p>
      <p className="mt-1 font-semibold">Subtotal: Bs. {totalLinea.toFixed(2)}</p>
    </div>
  );
}
