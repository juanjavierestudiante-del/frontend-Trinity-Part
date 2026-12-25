import { useId, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { PresentacionProductoPublica } from '../../types/catalogo.types';
import Button from '../ui/Button/Button';
import {
  calcularCantidadComercial,
  calcularMaximoComercial,
  calcularMinimoComercial,
  calcularSaltoComercial,
  clasificarPresentacion,
  convertirCantidadComercialAFisica,
} from '../../utils/presentacionVenta';
import { normalizarCantidad } from './seleccionProducto.utils';

interface Props {
  cantidad: number;
  minimo: number;
  salto: number;
  maximo: number;
  presentacion?: PresentacionProductoPublica;
  onChange: (cantidad: number) => void;
  disabled?: boolean;
}

export default function SelectorCantidad({
  cantidad,
  minimo,
  salto,
  maximo,
  presentacion,
  onChange,
  disabled = false,
}: Props) {
  const [edicion, setEdicion] = useState<string | null>(null);
  const inputId = useId();
  const ayudaId = useId();
  const presentacionVenta = presentacion ?? {
    unidadesReferencia: 1,
    salto,
    minimo,
  };
  const tipo = clasificarPresentacion(presentacionVenta);
  const esPack = tipo === 'PACK';
  const minimoComercial = calcularMinimoComercial(presentacionVenta);
  const saltoComercial = calcularSaltoComercial(presentacionVenta);
  const maximoComercial = esPack
    ? calcularMaximoComercial(maximo, presentacionVenta)
    : maximo;
  const cantidadComercial = calcularCantidadComercial(cantidad, presentacionVenta);
  const hayStockSuficiente = maximoComercial >= minimoComercial && maximoComercial > 0;
  const bloqueado = disabled || !hayStockSuficiente;
  const valorVisible = edicion ?? String(cantidadComercial);
  const etiquetaUnidad = esPack ? 'pack' : 'unidad';
  const etiquetaUnidades = esPack ? 'packs' : 'unidades';

  const aFisica = (cantidadComercialValor: number) =>
    convertirCantidadComercialAFisica(cantidadComercialValor, presentacionVenta);

  const cambiarTexto = (texto: string) => {
    if (!/^\d*$/.test(texto)) return;
    setEdicion(texto);
    const numero = Number(texto);
    if (
      texto !== '' &&
      numero >= minimoComercial &&
      numero <= maximoComercial &&
      numero % saltoComercial === 0
    ) {
      onChange(aFisica(numero));
    }
  };

  const confirmar = () => {
    if (edicion === null) return;
    const numero = Number(edicion);
    const cantidadComercialValida =
      edicion === '' || !Number.isFinite(numero)
        ? cantidadComercial
        : normalizarCantidad(
            numero,
            minimoComercial,
            saltoComercial,
            maximoComercial,
          );
    const cantidadFisica = aFisica(cantidadComercialValida);
    if (cantidadFisica !== cantidad) onChange(cantidadFisica);
    setEdicion(null);
  };

  const ajustar = (direccion: number) => {
    const numeroEditado = Number(edicion);
    const base =
      edicion !== null && edicion !== '' && Number.isFinite(numeroEditado)
        ? numeroEditado
        : cantidadComercial;
    setEdicion(null);
    const siguienteComercial = normalizarCantidad(
      base + direccion * saltoComercial,
      minimoComercial,
      saltoComercial,
      maximoComercial,
    );
    onChange(aFisica(siguienteComercial));
  };

  return (
    <div>
      <label htmlFor={inputId} className="block text-sm font-bold text-ink">
        <span className="md:hidden">Cantidad</span>
        <span className="hidden md:inline">{esPack ? 'Cantidad (paquetes)' : 'Cantidad (unidades físicas)'}</span>
      </label>
      <div className="mt-2 inline-flex max-w-full items-center rounded-md border border-glass/50 bg-glass/35 p-1 shadow-sm">
        <Button
          variant="ghost"
          size="icon"
          className="min-h-11 min-w-11 text-primary-dark hover:bg-primary-light sm:min-h-10 sm:min-w-10"
          onClick={() => ajustar(-1)}
          disabled={bloqueado || cantidadComercial <= minimoComercial}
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
          aria-label={esPack ? 'Cantidad en paquetes' : 'Cantidad en unidades físicas'}
          aria-describedby={ayudaId}
          value={valorVisible}
          onFocus={(event) => {
            setEdicion(String(cantidadComercial));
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
          disabled={bloqueado || cantidadComercial >= maximoComercial}
          aria-label="Aumentar cantidad"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
      <p id={ayudaId} className="mt-1 text-xs text-muted-strong">
        {hayStockSuficiente
          ? esPack
            ? `Mínimo ${minimoComercial} ${minimoComercial === 1 ? etiquetaUnidad : etiquetaUnidades} · Paso ${saltoComercial} ${saltoComercial === 1 ? etiquetaUnidad : etiquetaUnidades} · Máximo ${maximoComercial} ${maximoComercial === 1 ? etiquetaUnidad : etiquetaUnidades}`
            : `Mínimo ${minimoComercial} · Paso ${saltoComercial} · Máximo ${maximoComercial}`
          : 'No hay stock suficiente para el mínimo de esta presentación.'}
      </p>
    </div>
  );
}
