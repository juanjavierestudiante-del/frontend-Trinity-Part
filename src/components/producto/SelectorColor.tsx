import type { VarianteProductoPublica } from '../../types/catalogo.types';

interface Props {
  variantes: VarianteProductoPublica[];
  seleccionada: VarianteProductoPublica | null;
  onSeleccionar: (variante: VarianteProductoPublica) => void;
  minimoRequerido?: number;
}

export default function SelectorColor({
  variantes,
  seleccionada,
  onSeleccionar,
  minimoRequerido = 1,
}: Props) {
  if (variantes.length === 0) return null;

  if (variantes.length === 1 && !variantes[0].valor) {
    return (
      <fieldset>
        <legend className="text-sm font-bold text-ink">Color</legend>
        <p className="mt-2 text-sm text-muted">Presentación única</p>
      </fieldset>
    );
  }

  return (
    <fieldset>
      <legend className="text-sm font-bold text-ink">Color</legend>
      <div role="radiogroup" aria-label="Color" className="mt-2 flex flex-wrap gap-2">
        {variantes.map((variante) => {
          const activa = variante.idVariante === seleccionada?.idVariante;
          const sinStock = variante.stockActual < Math.max(1, minimoRequerido);
          const estado = variante.stockActual === 0
            ? 'Agotado'
            : sinStock
              ? 'Stock insuficiente'
              : null;
          const nombre = variante.valor?.valor ?? 'Presentación única';

          return (
            <button
              key={variante.idVariante}
              type="button"
              role="radio"
              aria-checked={activa}
              aria-label={`${nombre}${estado ? ` (${estado})` : ''}`}
              onClick={() => onSeleccionar(variante)}
              className={`inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                activa
                  ? 'border-primary bg-primary text-white shadow-brand'
                  : 'border-white/60 bg-white/45 text-ink hover:border-primary/40 hover:bg-white/70'
              }`}
            >
              {variante.valor?.visualValue ? (
                <span
                  aria-hidden="true"
                  className={`h-5 w-5 shrink-0 rounded-full border ${
                    activa ? 'border-white/80' : 'border-black/15'
                  }`}
                  style={{ backgroundColor: variante.valor.visualValue }}
                />
              ) : null}
              <span className="min-w-0 break-words text-left">{nombre}</span>
              {estado ? (
                <span className={`text-xs font-bold ${activa ? 'text-white/80' : 'text-red-700'}`}>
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
