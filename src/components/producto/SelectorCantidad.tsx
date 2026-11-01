import { useId, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import Button from '../ui/Button/Button';
import { normalizarCantidad } from './seleccionProducto.utils';

interface Props {
  cantidad: number;
  minimo: number;
  salto: number;
  maximo: number;
  onChange: (cantidad: number) => void;
  disabled?: boolean;
}

export default function SelectorCantidad({
  cantidad,
  minimo,
  salto,
  maximo,
  onChange,
  disabled = false,
}: Props) {
  const [edicion, setEdicion] = useState<string | null>(null);
  const inputId = useId();
  const ayudaId = useId();
  const hayStockSuficiente = maximo >= minimo && maximo > 0;
  const bloqueado = disabled || !hayStockSuficiente;
  const valorVisible = edicion ?? String(cantidad);

  const cambiarTexto = (texto: string) => {
    if (!/^\d*$/.test(texto)) return;
    setEdicion(texto);
    const numero = Number(texto);
    if (
      texto !== '' &&
      numero >= minimo &&
      numero <= maximo &&
      numero % salto === 0
    ) {
      onChange(numero);
    }
  };

  const confirmar = () => {
    if (edicion === null) return;
    const numero = Number(edicion);
    const cantidadValida = edicion === '' || !Number.isFinite(numero)
      ? cantidad
      : normalizarCantidad(numero, minimo, salto, maximo);
    if (cantidadValida !== cantidad) onChange(cantidadValida);
    setEdicion(null);
  };

  const ajustar = (direccion: number) => {
    const numeroEditado = Number(edicion);
    const base = edicion !== null && edicion !== '' && Number.isFinite(numeroEditado)
      ? numeroEditado
      : cantidad;
    setEdicion(null);
    onChange(normalizarCantidad(base + direccion * salto, minimo, salto, maximo));
  };

  return (
    <div>
      <label htmlFor={inputId} className="block text-sm font-bold text-ink">
        Cantidad (unidades físicas)
      </label>
      <div className="mt-2 inline-flex max-w-full items-center rounded-md border border-white/50 bg-white/30 p-1 shadow-sm">
        <Button
          variant="ghost"
          size="icon"
          className="min-h-11 min-w-11 text-primary-dark hover:bg-primary-light sm:min-h-10 sm:min-w-10"
          onClick={() => ajustar(-1)}
          disabled={bloqueado || cantidad <= minimo}
          aria-label="Disminuir cantidad"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </Button>
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          aria-label="Cantidad en unidades físicas"
          aria-describedby={ayudaId}
          value={valorVisible}
          onFocus={(event) => {
            setEdicion(String(cantidad));
            event.target.select();
          }}
          onChange={(event) => cambiarTexto(event.target.value)}
          onBlur={confirmar}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
          disabled={bloqueado}
          className="h-11 w-20 min-w-0 rounded-md bg-transparent px-1 text-center text-base font-bold tabular-nums text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 sm:h-10"
        />
        <Button
          variant="ghost"
          size="icon"
          className="min-h-11 min-w-11 text-primary-dark hover:bg-primary-light sm:min-h-10 sm:min-w-10"
          onClick={() => ajustar(1)}
          disabled={bloqueado || cantidad >= maximo}
          aria-label="Aumentar cantidad"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
      <p id={ayudaId} className="mt-1 text-xs text-muted">
        {hayStockSuficiente
          ? `Mínimo ${minimo} · Paso ${salto} · Máximo ${maximo}`
          : 'No hay stock suficiente para el mínimo de esta presentación.'}
      </p>
    </div>
  );
}
