import { Trash2, Plus, Minus } from "lucide-react";
import Button from "../ui/Button/Button";
import { formatearBs } from "../../utils/dinero";

function ImagenProducto({ item, className }) {
  const url = item.producto.imagenPrincipal?.url;
  if (!url) return <div aria-hidden="true" className={`shrink-0 rounded-md bg-primary-light/35 ${className}`} />;
  return <img src={url} alt={item.producto.nombre} className={`shrink-0 rounded-md object-cover ${className}`} loading="lazy" />;
}

function ControlesCantidad({ item, onQuantityChange, pending, mobile = false }) {
  const { salto, minimo } = item.presentacion;
  const maximo = Math.floor(item.stockActual / salto) * salto;
  const stockInsuficienteMinimo = maximo < minimo;
  const noDisponible = !item.disponible;
  const puedeRestar = !noDisponible && !pending && item.cantidad > minimo;
  const puedeSumar =
    !noDisponible &&
    !pending &&
    !stockInsuficienteMinimo &&
    item.cantidad + salto <= maximo;
  const claseBoton = mobile
    ? "min-h-11 min-w-11 max-[374px]:min-h-10 max-[374px]:min-w-10 sm:min-h-9 sm:min-w-9"
    : "";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-start gap-1.5">
        <Button
          onClick={() => onQuantityChange(item, -1)}
          disabled={!puedeRestar}
          variant="ghost"
          size="icon-sm"
          className={claseBoton}
          aria-label={`Disminuir cantidad de ${item.producto.nombre}`}
          title="Disminuir cantidad"
        >
          <Minus size={16} aria-hidden="true" />
        </Button>
        <output
          aria-label={`Cantidad de ${item.producto.nombre}`}
          className="w-8 text-center font-semibold text-ink"
        >
          {item.cantidad}
        </output>
        <Button
          onClick={() => onQuantityChange(item, 1)}
          disabled={!puedeSumar}
          variant="ghost"
          size="icon-sm"
          className={claseBoton}
          aria-label={`Aumentar cantidad de ${item.producto.nombre}`}
          title={stockInsuficienteMinimo ? "Stock insuficiente para el mínimo" : "Aumentar cantidad"}
        >
          <Plus size={16} aria-hidden="true" />
        </Button>
      </div>
      {stockInsuficienteMinimo ? (
        <p className="text-xs font-semibold text-danger-strong">Stock insuficiente para el mínimo</p>
      ) : null}
    </div>
  );
}

function PrecioLinea({ item }) {
  const precio = item.precioComercial ?? item.precioUnitario;
  return precio === null || precio === undefined ? "—" : formatearBs(precio);
}

function TotalLinea({ item }) {
  return item.totalLinea === null ? "—" : formatearBs(item.totalLinea);
}

function DetalleProducto({ item }) {
  const detalle = [item.variante.color?.valor, item.presentacion.nombre]
    .filter(Boolean)
    .join(" · ");
  const mostrarStock = !item.disponible || !item.stockSuficiente;

  return (
    <>
      {detalle ? <p className="mt-0.5 text-xs text-muted-strong">{detalle}</p> : null}
      <p className="mt-1 text-xs text-muted-strong">
        <PrecioLinea item={item} /> por presentación
      </p>
      {item.motivo ? (
        <p className="mt-1 text-xs font-semibold text-danger-strong">{item.motivo}</p>
      ) : null}
      {mostrarStock ? (
        <p className="mt-1 text-xs text-muted-strong">Stock disponible: {item.stockActual}</p>
      ) : null}
    </>
  );
}

export default function CartItem({ item, onRemove, onQuantityChange, pending = false, mobile = false }) {
  if (mobile) {
    return (
      <article className="rounded-card border border-glass/50 bg-glass/35 p-3 shadow-sm backdrop-blur-lg">
        <div className="flex min-w-0 gap-3">
          <ImagenProducto item={item} className="h-20 w-20" />
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="line-clamp-2 break-words font-display text-base font-bold leading-tight text-ink">
                  {item.producto.nombre}
                </h2>
                <DetalleProducto item={item} />
              </div>
              <Button
                onClick={() => onRemove(item.idDetalle)}
                disabled={pending}
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 shrink-0 text-danger hover:bg-danger-surface"
                aria-label={`Eliminar ${item.producto.nombre}`}
                title="Eliminar artículo"
              >
                <Trash2 size={19} aria-hidden="true" />
              </Button>
            </div>
            <div className="mt-3 flex flex-col items-stretch gap-2 border-t border-primary/10 pt-2.5 min-[375px]:flex-row min-[375px]:items-center min-[375px]:justify-between min-[375px]:gap-3">
              <ControlesCantidad item={item} onQuantityChange={onQuantityChange} pending={pending} mobile />
              <div className="min-w-0 text-left min-[375px]:text-right">
                <p className="text-xs text-muted-strong">Subtotal</p>
                <p className="whitespace-nowrap font-display text-lg font-black text-primary-dark">
                  <TotalLinea item={item} />
                </p>
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <tr className="transition-colors border-b hover:bg-neutral-bg">
      <td className="px-6 py-4">
        <div className="flex items-center gap-4">
          <ImagenProducto item={item} className="h-16 w-16" />
          <div className="min-w-0">
            <h4 className="font-semibold text-ink">{item.producto.nombre}</h4>
            <DetalleProducto item={item} />
          </div>
        </div>
      </td>
      <td className="px-6 py-4 text-center">
        <ControlesCantidad item={item} onQuantityChange={onQuantityChange} pending={pending} />
      </td>
      <td className="px-6 py-4 font-bold text-right text-primary-dark">
        <TotalLinea item={item} />
      </td>
      <td className="px-6 py-4 text-center">
        <Button
          onClick={() => onRemove(item.idDetalle)}
          disabled={pending}
          variant="ghost"
          size="icon"
          className="text-danger"
          aria-label={`Eliminar ${item.producto.nombre}`}
          title="Eliminar artículo"
        >
          <Trash2 size={20} aria-hidden="true" />
        </Button>
      </td>
    </tr>
  );
}
