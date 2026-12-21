import type {
  ListaPrecioProductoPublica,
  PresentacionProductoPublica,
} from '../../types/catalogo.types';
import { formatearBs } from '../../utils/dinero';
import {
  calcularMinimoComercial,
  calcularPrecioComercial,
  calcularSaltoComercial,
  clasificarPresentacion,
} from '../../utils/presentacionVenta';
import {
  estaDisponible,
  obtenerPrecioPresentacion,
  ordenarPresentaciones,
} from './seleccionProducto.utils';

interface Props {
  presentaciones: PresentacionProductoPublica[];
  seleccionada: PresentacionProductoPublica | null;
  lista: ListaPrecioProductoPublica | null;
  onSeleccionar: (presentacion: PresentacionProductoPublica) => void;
  compacta?: boolean;
}

const etiquetaUnidad = (tipo: 'PACK' | 'TIER' | 'UNIT', cantidad: number) => {
  const unidad = tipo === 'PACK' ? 'pack' : 'unidad';
  return `${cantidad} ${unidad}${cantidad === 1 ? '' : 's'}`;
};

export default function SelectorPresentacion({
  presentaciones,
  seleccionada,
  lista,
  onSeleccionar,
  compacta = false,
}: Props) {
  if (presentaciones.length === 0) return null;

  return (
    <fieldset>
      <legend className="text-sm font-bold text-ink">Presentación</legend>
      <div
        role="radiogroup"
        aria-label="Presentación"
        className={
          compacta
            ? 'mt-2 grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2'
            : 'mt-2 grid gap-2'
        }
      >
        {ordenarPresentaciones(presentaciones).map((presentacion) => {
          const precio = obtenerPrecioPresentacion(lista, presentacion.idPresentacion);
          const disponible = estaDisponible(precio);
          const activa = presentacion.idPresentacion === seleccionada?.idPresentacion;
          const tipo = clasificarPresentacion(presentacion);
          const precioComercial =
            precio?.precioComercial != null
              ? precio.precioComercial
              : precio?.precioUnitario != null
                ? calcularPrecioComercial(precio.precioUnitario, presentacion)
                : null;
          const minimoComercial = calcularMinimoComercial(presentacion);
          const saltoComercial = calcularSaltoComercial(presentacion);

          return (
            <button
              key={presentacion.idPresentacion}
              type="button"
              role="radio"
              aria-checked={activa}
              onClick={() => onSeleccionar(presentacion)}
              disabled={!disponible}
              className={`min-h-11 rounded-xl border text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                compacta ? 'px-2 py-2' : 'px-3 py-2.5'
              } ${
                activa
                  ? 'border-primary bg-primary-light/55 shadow-sm'
                  : 'border-glass/60 bg-glass/35 hover:border-primary/40 hover:bg-glass/60'
              }`}
            >
              {compacta ? (
                <span className="block">
                  <span className="block truncate text-sm font-bold leading-tight text-ink">
                    {presentacion.nombre}
                  </span>
                  {disponible && precioComercial != null ? (
                    <span className="block text-sm font-black text-primary-dark">
                      {formatearBs(precioComercial)}
                    </span>
                  ) : (
                    <span className="block text-xs font-semibold text-danger-strong">No disponible</span>
                  )}
                </span>
              ) : (
              <>
              <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="font-bold text-ink">{presentacion.nombre}</span>
                {disponible && precioComercial != null ? (
                  <span className="text-sm font-black text-primary-dark">
                    {formatearBs(precioComercial)}
                    {tipo === 'PACK' ? ` por ${presentacion.nombre}` : ' por unidad'}
                  </span>
                ) : null}
              </span>
              <span className="mt-0.5 block text-xs text-muted-strong">
                {tipo === 'PACK' && (
                  <>
                    {presentacion.unidadesReferencia} unidades por paquete
                    {' · '}
                    Mínimo {etiquetaUnidad(tipo, minimoComercial)}
                    {' · '}
                    Paso {etiquetaUnidad(tipo, saltoComercial)}
                  </>
                )}
                {tipo === 'TIER' && (
                  <>
                    Desde {presentacion.minimo} unidades
                    {' · '}
                    Mínimo {presentacion.minimo} · Paso {presentacion.salto}
                  </>
                )}
                {tipo === 'UNIT' && (
                  <>
                    Mínimo {presentacion.minimo} · Paso {presentacion.salto}
                  </>
                )}
              </span>
              {!disponible ? (
                <span className="mt-1 block text-xs font-semibold text-danger-strong">
                  No disponible para este color
                </span>
              ) : null}
              </>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
