import { Check, CircleAlert, ShoppingCart } from 'lucide-react';
import Button from '../ui/Button/Button';
import { formatearBs } from '../../utils/dinero';

interface Props {
  total: string | null;
  etiqueta: string;
  motivo: string;
  deshabilitado: boolean;
  estadoCompra?: 'idle' | 'agregado' | 'error';
  requiereOpcion: boolean;
  onComprar: () => void;
  onElegirOpciones: () => void;
}

export default function BarraCompraMovil({
  total,
  etiqueta,
  motivo,
  deshabilitado,
  estadoCompra = 'idle',
  requiereOpcion,
  onComprar,
  onElegirOpciones,
}: Props) {
  const IconoCompra =
    estadoCompra === 'agregado' ? Check : estadoCompra === 'error' ? CircleAlert : ShoppingCart;
  const varianteCompra =
    estadoCompra === 'agregado' ? 'success' : estadoCompra === 'error' ? 'danger' : 'primary';

  return (
    <aside
      aria-label="Compra rápida"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-glass/60 bg-gradient-to-r from-primary-light/95 via-glass/95 to-gradient-rose/15 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-mobile-bar backdrop-blur-xl md:hidden"
    >
      <div className="mx-auto flex max-w-lg items-center gap-3">
        <div className="min-w-0 flex-1" aria-live="polite">
          {total != null ? (
            <>
              <p className="truncate font-display text-xl font-black text-primary-dark">
                {formatearBs(total)}
              </p>
              <p className="text-xs text-muted-strong">Total</p>
            </>
          ) : (
            <p className="text-sm font-semibold text-ink">{motivo || 'Elige opciones'}</p>
          )}
          {motivo && total != null ? (
            <p className="text-xs font-semibold text-danger-strong">{motivo}</p>
          ) : null}
        </div>
        <Button
          size="md"
          variant={varianteCompra}
          disabled={deshabilitado}
          onClick={requiereOpcion ? onElegirOpciones : onComprar}
          icon={IconoCompra}
          className="!h-11 max-w-40 shrink-0 overflow-hidden px-3 text-xs text-ellipsis sm:text-sm"
          title={etiqueta}
        >
          {etiqueta}
        </Button>
      </div>
    </aside>
  );
}
