import type { GaleriaImagenesResumen } from '../../../services/admin/galeriaImagenes.api';
import { porcentajeCobertura } from './galeriaImagenes.utils';

interface Props {
  resumen: GaleriaImagenesResumen | undefined;
}

function TarjetaCobertura({
  titulo,
  conImagen,
  sinImagen,
  total,
  textoConImagen,
  textoSinImagenSingular,
  textoSinImagenPlural,
  ariaLabel,
}: {
  titulo: string;
  conImagen: number;
  sinImagen: number;
  total: number;
  textoConImagen: string;
  textoSinImagenSingular: string;
  textoSinImagenPlural: string;
  ariaLabel: string;
}) {
  const porcentaje = porcentajeCobertura(conImagen, total);

  return (
    <article className="rounded-lg border border-gray-700 bg-gray-800/60 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{titulo}</p>
      <p className="mt-1 text-2xl font-bold text-gray-100">
        {conImagen}
        <span className="text-base font-normal text-gray-400"> / {total}</span>
        <span className="ml-2 text-sm font-normal text-gray-300">{textoConImagen}</span>
      </p>
      <div
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-700"
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={porcentaje}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            porcentaje === 100 ? 'bg-success' : 'bg-primary'
          }`}
          style={{ width: `${porcentaje}%` }}
        />
      </div>
      <p className={`mt-2 text-sm font-medium ${sinImagen > 0 ? 'text-warning' : 'text-success'}`}>
        {sinImagen} {sinImagen === 1 ? textoSinImagenSingular : textoSinImagenPlural}
      </p>
    </article>
  );
}

export default function ResumenGaleriaImagenes({ resumen }: Props) {
  const datos = resumen ?? {
    productosTotal: 0,
    productosConImagen: 0,
    productosSinImagen: 0,
    variantesTotal: 0,
    variantesConImagen: 0,
    variantesSinImagen: 0,
  };

  return (
    <section
      aria-label="Resumen de cobertura de imágenes"
      className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      <TarjetaCobertura
        titulo="Productos"
        conImagen={datos.productosConImagen}
        sinImagen={datos.productosSinImagen}
        total={datos.productosTotal}
        textoConImagen="con imagen de producto"
        textoSinImagenSingular="producto sin imagen"
        textoSinImagenPlural="productos sin imagen"
        ariaLabel="Cobertura de imagen de producto"
      />
      <TarjetaCobertura
        titulo="Variantes"
        conImagen={datos.variantesConImagen}
        sinImagen={datos.variantesSinImagen}
        total={datos.variantesTotal}
        textoConImagen="con imagen propia"
        textoSinImagenSingular="variante sin imagen propia"
        textoSinImagenPlural="variantes sin imagen propia"
        ariaLabel="Cobertura de imagen propia de variantes"
      />
    </section>
  );
}
