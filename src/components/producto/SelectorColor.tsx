import type { VarianteProductoPublica } from '../../types/catalogo.types';

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

const colorDeVariante = (visualValue: string | null | undefined): string | null => {
  const valor = visualValue?.trim() ?? '';
  return HEX.test(valor) ? valor : null;
};

const brillo = (hex: string): number => {
  const base = hex.slice(1);
  const digitos = base.length === 3 ? base.split('').map((c) => c + c).join('') : base;
  const r = parseInt(digitos.slice(0, 2), 16);
  const g = parseInt(digitos.slice(2, 4), 16);
  const b = parseInt(digitos.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

interface Props {
  variantes: VarianteProductoPublica[];
  seleccionada: VarianteProductoPublica | null;
  onSeleccionar: (variante: VarianteProductoPublica) => void;
  minimoRequerido?: number;
  enFila?: boolean;
}

export default function SelectorColor({
  variantes,
  seleccionada,
  onSeleccionar,
  minimoRequerido = 1,
  enFila = false,
}: Props) {
  if (variantes.length === 0) return null;

  if (variantes.length === 1 && !variantes[0].valor) {
    return (
      <fieldset>
        <legend className="text-sm font-bold text-ink">Color</legend>
        <p className="mt-2 text-sm text-muted-strong">Presentación única</p>
      </fieldset>
    );
  }

  return (
    <fieldset className={enFila ? 'min-w-0' : undefined}>
      <legend className="text-sm font-bold text-ink">Color</legend>
      <div
        role="radiogroup"
        aria-label="Color"
        className={
          enFila
            ? 'w-0 min-w-full -mx-3 flex flex-nowrap gap-2 overflow-x-auto px-3 py-1 sm:-mx-4 sm:px-4'
            : 'mt-2 flex flex-wrap gap-2'
        }
      >
        {variantes.map((variante) => {
          const activa = variante.idVariante === seleccionada?.idVariante;
          const sinStock = variante.stockActual < Math.max(1, minimoRequerido);
          const estado = variante.stockActual === 0
            ? 'Agotado'
            : sinStock
              ? 'Stock insuficiente'
              : null;
          const nombre = variante.valor?.valor ?? 'Presentación única';

          if (enFila) {
            const color = colorDeVariante(variante.valor?.visualValue);
            const agotado = variante.stockActual === 0;
            const claro = color === null || brillo(color) > 0.8;

            return (
              <button
                key={variante.idVariante}
                type="button"
                role="radio"
                aria-checked={activa}
                aria-label={`${nombre}${estado ? ` (${estado})` : ''}`}
                onClick={() => onSeleccionar(variante)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span
                  aria-hidden="true"
                  style={color ? { backgroundColor: color } : undefined}
                  className={`relative block h-7 w-7 overflow-hidden rounded-full border-2 transition ${
                    color ? '' : 'bg-glass/60'
                  } ${
                    activa
                      ? 'border-primary ring-2 ring-primary ring-offset-2'
                      : claro
                        ? 'border-neutral-border'
                        : 'border-transparent'
                  } ${agotado ? 'opacity-50' : ''}`}
                >
                  {agotado ? (
                    <span className="absolute left-1/2 top-1/2 h-px w-[140%] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-ink/70" />
                  ) : null}
                </span>
              </button>
            );
          }

          return (
            <button
              key={variante.idVariante}
              type="button"
              role="radio"
              aria-checked={activa}
              aria-label={`${nombre}${estado ? ` (${estado})` : ''}`}
              onClick={() => onSeleccionar(variante)}
              className={`inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                enFila ? 'shrink-0 ' : ''
              }${
                activa
                  ? 'border-primary bg-primary text-white shadow-brand'
                  : 'border-glass/60 bg-glass/45 text-ink hover:border-primary/40 hover:bg-glass/70'
              }`}
            >
              {variante.valor?.visualValue ? (
                <span
                  aria-hidden="true"
                  className={`h-5 w-5 shrink-0 rounded-full border ${
                    activa ? 'border-glass/80' : 'border-black/15'
                  }`}
                  style={{ backgroundColor: variante.valor.visualValue }}
                />
              ) : null}
              <span className="min-w-0 break-words text-left">{nombre}</span>
              {estado ? (
                <span className={`text-xs font-bold ${activa ? 'text-white' : 'text-danger-strong'}`}>
                  {estado}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
