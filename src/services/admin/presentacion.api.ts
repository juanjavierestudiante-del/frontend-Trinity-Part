import adminApi from '../axios.admin';

export type EstadoPresentacion = 'Activo' | 'Inactivo';

export interface PresentacionAdmin {
  idPresentacion: number;
  idProducto: number;
  nombre: string;
  unidadesReferencia: number;
  salto: number;
  minimo: number;
  principal: boolean;
  orden: number;
  estado: EstadoPresentacion;
  fechaCreacion: string;
  fechaActualizacion: string;
  idPrecioPrincipal: number | null;
  precioPrincipal: string | null;
  precioComercialPrincipal: string | null;
  estadoPrecioPrincipal: EstadoPresentacion | null;
}

export interface CrearPresentacionBody {
  nombre: string;
  unidadesReferencia: number;
  salto: number;
  minimo: number;
  principal?: boolean;
  orden?: number;
  precioComercial?: string;
  precioPrincipal?: string;
}

export type ActualizarPresentacionBody = Partial<CrearPresentacionBody>;

export interface CambiarEstadoPresentacionBody {
  estado: EstadoPresentacion;
  precioComercial?: string;
  precioPrincipal?: string;
}

export const getPresentacionesAdmin = async (idProducto: number): Promise<PresentacionAdmin[]> => {
  const { data } = await adminApi.get(`/admin/productos/${idProducto}/presentaciones`);
  return data.data;
};

export const crearPresentacion = async (
  idProducto: number,
  body: CrearPresentacionBody
): Promise<PresentacionAdmin> => {
  const { data } = await adminApi.post(`/admin/productos/${idProducto}/presentaciones`, body);
  return data.data;
};

export const actualizarPresentacion = async (
  idProducto: number,
  idPresentacion: number,
  body: ActualizarPresentacionBody
): Promise<PresentacionAdmin> => {
  const { data } = await adminApi.patch(
    `/admin/productos/${idProducto}/presentaciones/${idPresentacion}`,
    body
  );
  return data.data;
};

export const cambiarEstadoPresentacion = async (
  idProducto: number,
  idPresentacion: number,
  body: CambiarEstadoPresentacionBody
): Promise<PresentacionAdmin> => {
  const { data } = await adminApi.patch(
    `/admin/productos/${idProducto}/presentaciones/${idPresentacion}/estado`,
    body
  );
  return data.data;
};
