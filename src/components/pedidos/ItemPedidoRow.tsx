import type { PedidoDetalleAdmin } from '../../services/admin/pedido.api';
import { getNombreDetallePedido } from '../../utils/pedidos';

interface ItemPedidoRowProps {
  detalle: PedidoDetalleAdmin & {
    totalLinea?: string | number;
    presentacionNombre?: string | null;
  };
}

export default function ItemPedidoRow({ detalle }: ItemPedidoRowProps) {
  const sku = detalle.skuSnapshot ?? detalle.variante?.sku;
  const precio = Number(detalle.precioUnitario) || 0;
  const totalLinea =
    detalle.totalLinea != null && detalle.totalLinea !== ''
      ? Number(detalle.totalLinea)
      : precio * Number(detalle.cantidad);

  return (
    <div className="flex flex-col">
      <p className="text-base font-medium">{getNombreDetallePedido(detalle)}</p>
      {(sku || detalle.presentacionNombre) ? (
        <p className="mt-0.5 text-[11px] font-normal text-gray-400">
          {[detalle.presentacionNombre, sku].filter(Boolean).join(' · ')}
        </p>
      ) : null}
      <p className="mt-1.5 text-sm">
        {detalle.cantidad} × Bs. {precio.toFixed(2)}
      </p>
      <p className="mt-1 font-semibold">Subtotal: Bs. {totalLinea.toFixed(2)}</p>
    </div>
  );
}
