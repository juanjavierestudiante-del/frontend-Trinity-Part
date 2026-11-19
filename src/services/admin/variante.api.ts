import adminApi from '../axios.admin';
import type { ImagenVariante } from '../../types/catalogo.types';

export type EstadoVariante = 'Activo' | 'Inactivo';

export interface VarianteAdmin {
  idVariante: number;
  idProducto: number;
  idValor: number | null;
  valor: string | null;
  idListaPrecio: number;
  listaPrecioNombre: string;
  idMarca: number | null;
  marcaNombre: string | null;
  sku: string;
  codigoBarras: string | null;
  peso: string | null;
  estado: EstadoVariante;
  imagenes: ImagenVariante[];
}

export interface CrearVarianteBody {
  idValor: number;
  idListaPrecio?: number;
  idMarca?: number | null;
  codigoBarras?: string | null;
  peso?: string | null;
}

export interface ActualizarVarianteBody {
  idListaPrecio?: number;
  idMarca?: number | null;
  codigoBarras?: string | null;
  peso?: string | null;
}

export interface CambiarEstadoVarianteBody {
  estado: EstadoVariante;
}

const base = (idProducto: number) => `/admin/productos/${idProducto}/variantes`;

export const getVariantesAdmin = async (idProducto: number): Promise<VarianteAdmin[]> => {
  const { data } = await adminApi.get(base(idProducto));
  return data.data;
};

export const crearVariante = async (
  idProducto: number,
  body: CrearVarianteBody,
): Promise<VarianteAdmin> => {
  const { data } = await adminApi.post(base(idProducto), body);
  return data.data;
};

export const actualizarVariante = async (
  idProducto: number,
  idVariante: number,
  body: ActualizarVarianteBody,
): Promise<VarianteAdmin> => {
  const { data } = await adminApi.patch(`${base(idProducto)}/${idVariante}`, body);
  return data.data;
};

export const cambiarEstadoVariante = async (
  idProducto: number,
  idVariante: number,
  body: CambiarEstadoVarianteBody,
): Promise<VarianteAdmin> => {
  const { data } = await adminApi.patch(`${base(idProducto)}/${idVariante}/estado`, body);
  return data.data;
};
