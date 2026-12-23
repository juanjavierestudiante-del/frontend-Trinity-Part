import { Link } from 'react-router-dom';
import { Image as ImageIcon } from 'lucide-react';
import type { ProductoPublicoListado } from '../../types/catalogo.types';
import Card from '../ui/Card/Card';
import { cloudinaryUrl } from '../../utils/cloudinary';

interface Props {
  producto: ProductoPublicoListado;
}

export default function ProductoCard({ producto }: Props) {
  const imagen = (producto.imagenes ?? []).find((i) => i.principal) ?? producto.imagenes?.[0];

  return (
    <Card variant="interactive" padding="none" className="group overflow-hidden">
      {producto.destacado && (
        <span className="absolute top-3 left-3 z-10 px-2.5 py-1 text-xs font-bold rounded-md backdrop-blur-sm bg-secondary-strong text-white">
          Destacado
        </span>
      )}

      <Link to={`/productos/${producto.slug}`} className="block overflow-hidden">
        <div className="aspect-[4/5] overflow-hidden">
          {imagen ? (
            <img
              src={cloudinaryUrl(imagen.url, 'w_500,q_auto,f_auto')}
              alt={producto.nombre}
              loading="lazy"
              decoding="async"
              className="object-cover w-full h-full transition-transform duration-300 group-hover:scale-[1.035]"
            />
          ) : (
            <div className="w-full h-full bg-primary-light/35 flex items-center justify-center text-5xl text-muted-strong" role="img" aria-label={producto.nombre}>
              <ImageIcon className="w-16 h-16" aria-hidden="true" />
              <span className="sr-only">{producto.nombre}</span>
            </div>
          )}
        </div>
      </Link>

      <div className="min-w-0 p-3 sm:p-4">
        <Link to={`/productos/${producto.slug}`} className="block">
          <h3 className="min-w-0 text-sm font-extrabold sm:text-base text-ink font-display leading-tight line-clamp-2">
            {producto.nombre}
          </h3>
          {producto.descripcionCorta && (
            <p className="mt-1 text-xs sm:mt-1.5 sm:text-sm text-muted-strong leading-5 line-clamp-2">
              {producto.descripcionCorta}
            </p>
          )}
        </Link>

        <div className="mt-3">
          {(producto.precioComercialDesde ?? producto.precioUnitarioDesde) != null && (
            <p className="text-base font-black sm:text-lg tracking-tight text-primary-dark font-display">
              Desde Bs. {producto.precioComercialDesde ?? producto.precioUnitarioDesde}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
