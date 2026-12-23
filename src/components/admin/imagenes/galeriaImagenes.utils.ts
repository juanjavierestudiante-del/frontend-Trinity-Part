import type { ImagenProducto, ImagenVariante } from '../../../types/catalogo.types';
import type { GaleriaVarianteItem } from '../../../services/admin/galeriaImagenes.api';

export type CoberturaVariante = 'con-imagen' | 'heredada' | 'sin-imagen';

export type ObjetivoImagenGaleria =
  | {
      tipo: 'producto';
      idProducto: number;
      titulo: string;
      imagenes: ImagenProducto[];
    }
  | {
      tipo: 'variante';
      idProducto: number;
      idVariante: number;
      titulo: string;
      imagenes: ImagenVariante[];
    };

export const obtenerCoberturaVariante = (
  variante: Pick<GaleriaVarianteItem, 'imagenes'>,
  productoConImagen: boolean,
): CoberturaVariante => {
  if (variante.imagenes.length > 0) return 'con-imagen';
  return productoConImagen ? 'heredada' : 'sin-imagen';
};

export const etiquetaCoberturaVariante = (cobertura: CoberturaVariante): string => {
  if (cobertura === 'con-imagen') return 'Con imagen';
  if (cobertura === 'heredada') return 'Sin imagen propia · usa la del producto';
  return 'Sin imagen';
};

export const etiquetaVariante = (variante: Pick<GaleriaVarianteItem, 'valor'>): string =>
  variante.valor ?? 'Presentación única';

export const contarVariantesConImagen = (
  variantes: readonly Pick<GaleriaVarianteItem, 'imagenes'>[],
): number => variantes.filter((variante) => variante.imagenes.length > 0).length;

export const ordenarImagenes = <
  T extends { idImagen: number; principal: boolean; ordenImagen: number },
>(
  imagenes: readonly T[],
): T[] =>
  [...imagenes].sort(
    (a, b) =>
      Number(b.principal) - Number(a.principal) ||
      a.ordenImagen - b.ordenImagen ||
      a.idImagen - b.idImagen,
  );

export const obtenerImagenPrincipal = <
  T extends { idImagen: number; principal: boolean; ordenImagen: number },
>(
  imagenes: readonly T[],
): T | null => ordenarImagenes(imagenes)[0] ?? null;

export const porcentajeCobertura = (conImagen: number, total: number): number => {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((conImagen / total) * 100)));
};
