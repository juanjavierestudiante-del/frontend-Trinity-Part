import adminApi from '../axios.admin';
import type {
  EstadoGenerico,
  TipoAtributo,
  TipoVisualizacionAtributo,
} from './atributoAdmin.api';

export interface AtributoDeProductoAdmin {
  idAtributo: number;
  nombre: string;
  tipo: TipoAtributo;
  unidad: string | null;
  tipoVisualizacion: TipoVisualizacionAtributo;
}

export interface ProductoAtributoAdmin {
  idProducto: number;
  idAtributo: number;
  valorTexto: string | null;
  valorNumero: string | null;
  valorBooleano: boolean | null;
  orden: number;
  estado: EstadoGenerico;
  atributo: AtributoDeProductoAdmin;
}

export interface CrearProductoAtributoBody {
  idAtributo: number;
  valorTexto?: string | null;
  valorNumero?: string | null;
  valorBooleano?: boolean | null;
  orden?: number;
}

export interface ActualizarProductoAtributoBody {
  valorTexto?: string | null;
  valorNumero?: string | null;
  valorBooleano?: boolean | null;
  orden?: number;
}

const base = (idProducto: number) => `/admin/productos/${idProducto}/atributos`;

export const getAtributosProductoAdmin = async (
  idProducto: number,
): Promise<ProductoAtributoAdmin[]> => {
  const { data } = await adminApi.get(base(idProducto));
  return data.data;
};

export const crearAtributoProductoAdmin = async (
  idProducto: number,
  body: CrearProductoAtributoBody,
): Promise<ProductoAtributoAdmin> => {
  const { data } = await adminApi.post(base(idProducto), body);
  return data.data;
};

export const actualizarAtributoProductoAdmin = async (
  idProducto: number,
  idAtributo: number,
  body: ActualizarProductoAtributoBody,
): Promise<ProductoAtributoAdmin> => {
  const { data } = await adminApi.patch(`${base(idProducto)}/${idAtributo}`, body);
  return data.data;
};

export const cambiarEstadoAtributoProductoAdmin = async (
  idProducto: number,
  idAtributo: number,
  estado: EstadoGenerico,
): Promise<ProductoAtributoAdmin> => {
  const { data } = await adminApi.patch(`${base(idProducto)}/${idAtributo}/estado`, {
    estado,
  });
  return data.data;
};
