import { Link } from 'react-router-dom';
import { HiPhotograph, HiPlus } from 'react-icons/hi';
import type {
  GaleriaProductoItem,
  GaleriaVarianteItem,
} from '../../../services/admin/galeriaImagenes.api';
import type { EstadoProductoAdmin } from '../../../services/admin/producto.api';
import { cloudinaryUrl } from '../../../utils/cloudinary';
import Badge from '../../ui/Badge/Badge';
import Button from '../../ui/Button/Button';
import {
  contarVariantesConImagen,
  etiquetaCoberturaVariante,
  etiquetaVariante,
  obtenerCoberturaVariante,
  obtenerImagenPrincipal,
  type ObjetivoImagenGaleria,
} from './galeriaImagenes.utils';

const COLOR_ESTADO: Record<EstadoProductoAdmin, 'success' | 'warning' | 'danger' | 'gray'> = {
  Activo: 'success',
  Inactivo: 'warning',
  Borrador: 'gray',
  Descontinuado: 'danger',
};

const HEX = /^#(?:[\da-fA-F]{3}|[\da-fA-F]{6})$/;

interface Props {
  producto: GaleriaProductoItem;
  onPonerImagen: (objetivo: ObjetivoImagenGaleria) => void;
}

export default function TarjetaGaleriaProducto({ producto, onPonerImagen }: Props) {
  const imagenProducto = obtenerImagenPrincipal(producto.imagenes);
  const productoConImagen = producto.imagenes.length > 0;
  const variantesConImagen = contarVariantesConImagen(producto.variantes);

  const abrirProducto = () => {
    onPonerImagen({
      tipo: 'producto',
      idProducto: producto.idProducto,
      titulo: `Imágenes del producto: ${producto.nombre}`,
      imagenes: producto.imagenes,
    });
  };

  const abrirVariante = (variante: GaleriaVarianteItem) => {
    onPonerImagen({
      tipo: 'variante',
      idProducto: producto.idProducto,
      idVariante: variante.idVariante,
      titulo: `Imágenes de ${etiquetaVariante(variante)} · ${producto.nombre}`,
      imagenes: variante.imagenes,
    });
  };

  return (
    <article className="overflow-hidden rounded-lg border border-gray-700 bg-gray-800/60">
      <div className="flex flex-col gap-4 p-4 sm:flex-row">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-700 bg-gray-900">
          {imagenProducto ? (
            <img
              src={cloudinaryUrl(imagenProducto.url, 'w_240,h_240,c_fill,q_auto,f_auto')}
              alt={`Imagen del producto ${producto.nombre}`}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-gray-500">
              <HiPhotograph className="h-7 w-7" aria-hidden="true" />
              <span className="text-[10px] font-medium">Sin imagen</span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-gray-100">
                <Link
                  to={`/admin/productos/${producto.idProducto}/editar`}
                  className="rounded hover:text-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-gray-800"
                >
                  {producto.nombre}
                </Link>
              </h2>
              <p className="mt-0.5 truncate text-xs text-gray-400">
                {producto.categoria.nombre} · {producto.slug}
              </p>
            </div>
            <Badge variant={COLOR_ESTADO[producto.estado]} size="sm">
              {producto.estado}
            </Badge>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant={productoConImagen ? 'success' : 'warning'} size="sm">
              {productoConImagen
                ? `${producto.imagenes.length} ${producto.imagenes.length === 1 ? 'imagen' : 'imágenes'} de producto`
                : 'Producto sin imagen'}
            </Badge>
            {producto.variantes.length > 0 ? (
              <Badge
                variant={variantesConImagen === producto.variantes.length ? 'success' : 'warning'}
                size="sm"
              >
                Variantes: {variantesConImagen} de {producto.variantes.length} con imagen
              </Badge>
            ) : null}
          </div>

          <div className="mt-3">
            <Button
              size="sm"
              variant={productoConImagen ? 'gray' : 'primary'}
              icon={HiPlus}
              onClick={abrirProducto}
              aria-label={`Poner imagen al producto ${producto.nombre}`}
            >
              Poner imagen
            </Button>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-700 px-4 py-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400">
          Variantes ({producto.variantes.length})
        </h3>

        {producto.variantes.length === 0 ? (
          <p className="mt-2 text-xs text-gray-500">Sin variantes registradas.</p>
        ) : (
          <ul className="mt-1 divide-y divide-gray-700">
            {producto.variantes.map((variante) => {
              const cobertura = obtenerCoberturaVariante(variante, productoConImagen);
              const propia = obtenerImagenPrincipal(variante.imagenes);
              const mostrada =
                propia ?? (cobertura === 'heredada' ? imagenProducto : null);
              const label = etiquetaVariante(variante);

              return (
                <li
                  key={variante.idVariante}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-700 bg-gray-900">
                    {mostrada ? (
                      <img
                        src={cloudinaryUrl(mostrada.url, 'w_160,h_160,c_fill,q_auto,f_auto')}
                        alt={
                          propia
                            ? `Imagen de la variante ${label}`
                            : `Imagen del producto usada por la variante ${label}`
                        }
                        className={`h-full w-full object-cover ${propia ? '' : 'opacity-55'}`}
                        loading="lazy"
                      />
                    ) : (
                      <HiPhotograph className="h-5 w-5 text-gray-500" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-100">
                        {variante.visualValue && HEX.test(variante.visualValue) ? (
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full border border-gray-500"
                            style={{ backgroundColor: variante.visualValue }}
                            aria-hidden="true"
                          />
                        ) : null}
                        {label}
                      </span>
                      <span className="font-mono text-[11px] text-gray-400">{variante.sku}</span>
                      {variante.estado === 'Inactivo' ? (
                        <Badge variant="warning" size="sm">
                          Inactiva
                        </Badge>
                      ) : null}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          cobertura === 'con-imagen'
                            ? 'success'
                            : cobertura === 'heredada'
                              ? 'gray'
                              : 'warning'
                        }
                        size="sm"
                      >
                        {etiquetaCoberturaVariante(cobertura)}
                      </Badge>
                      {cobertura === 'con-imagen' ? (
                        <span className="text-[11px] text-gray-400">
                          {variante.imagenes.length}{' '}
                          {variante.imagenes.length === 1 ? 'imagen propia' : 'imágenes propias'}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant={cobertura === 'con-imagen' ? 'gray' : 'primary'}
                    icon={HiPlus}
                    onClick={() => abrirVariante(variante)}
                    aria-label={`Poner imagen a la variante ${label} de ${producto.nombre}`}
                  >
                    Poner imagen
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </article>
  );
}
