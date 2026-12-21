import adminApi from '../axios.admin';

export type EstadoGenerico = 'Activo' | 'Inactivo';

export interface ListaPrecioAdmin {
  idListaPrecio: number;
  idProducto: number;
  nombre: string;
  orden: number;
  estado: EstadoGenerico;
  esPrincipal: boolean;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface PrecioPresentacionAdmin {
  idPrecio: number;
  idListaPrecio: number;
  idPresentacion: number;
  presentacionNombre: string;
  precioComercial: string;
  precioUnitario: string;
  estado: EstadoGenerico;
}

export interface CrearListaPrecioBody {
  nombre: string;
  orden?: number;
}

export type ActualizarListaPrecioBody = Partial<CrearListaPrecioBody>;

export interface CambiarEstadoListaPrecioBody {
  estado: EstadoGenerico;
}

export interface CrearPrecioPresentacionBody {
  idPresentacion: number;
  precioComercial?: string;
  precioUnitario?: string;
}

export interface ActualizarPrecioPresentacionBody {
  precioComercial?: string;
  precioUnitario?: string;
}

export interface CambiarEstadoPrecioPresentacionBody {
  estado: EstadoGenerico;
}

const base = (idProducto: number) => `/admin/productos/${idProducto}/listas-precio`;

export const getListasPrecioAdmin = async (
  idProducto: number,
): Promise<ListaPrecioAdmin[]> => {
  const { data } = await adminApi.get(base(idProducto));
  return data.data;
};

export const crearListaPrecio = async (
  idProducto: number,
  body: CrearListaPrecioBody,
): Promise<ListaPrecioAdmin> => {
  const { data } = await adminApi.post(base(idProducto), body);
  return data.data;
};

export const actualizarListaPrecio = async (
  idProducto: number,
  idListaPrecio: number,
  body: ActualizarListaPrecioBody,
): Promise<ListaPrecioAdmin> => {
  const { data } = await adminApi.patch(`${base(idProducto)}/${idListaPrecio}`, body);
  return data.data;
};

export const cambiarEstadoListaPrecio = async (
  idProducto: number,
  idListaPrecio: number,
  body: CambiarEstadoListaPrecioBody,
): Promise<ListaPrecioAdmin> => {
  const { data } = await adminApi.patch(
    `${base(idProducto)}/${idListaPrecio}/estado`,
    body,
  );
  return data.data;
};

export const getPreciosPresentacionAdmin = async (
  idProducto: number,
  idListaPrecio: number,
): Promise<PrecioPresentacionAdmin[]> => {
  const { data } = await adminApi.get(`${base(idProducto)}/${idListaPrecio}/precios`);
  return data.data;
};

export const crearPrecioPresentacion = async (
  idProducto: number,
  idListaPrecio: number,
  body: CrearPrecioPresentacionBody,
): Promise<PrecioPresentacionAdmin> => {
  const { data } = await adminApi.post(
    `${base(idProducto)}/${idListaPrecio}/precios`,
    body,
  );
  return data.data;
};

export const actualizarPrecioPresentacion = async (
  idProducto: number,
  idListaPrecio: number,
  idPrecio: number,
  body: ActualizarPrecioPresentacionBody,
): Promise<PrecioPresentacionAdmin> => {
  const { data } = await adminApi.patch(
    `${base(idProducto)}/${idListaPrecio}/precios/${idPrecio}`,
    body,
  );
  return data.data;
};

export const cambiarEstadoPrecioPresentacion = async (
  idProducto: number,
  idListaPrecio: number,
  idPrecio: number,
  body: CambiarEstadoPrecioPresentacionBody,
): Promise<PrecioPresentacionAdmin> => {
  const { data } = await adminApi.patch(
    `${base(idProducto)}/${idListaPrecio}/precios/${idPrecio}/estado`,
    body,
  );
  return data.data;
};
