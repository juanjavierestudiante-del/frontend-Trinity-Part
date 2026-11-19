import publicApi from '../axios';
import type {
  AgregarItemCarritoInput,
  CarritoDto,
  ContadorCarrito,
  CrearPedidoInput,
  PedidoDto,
  PedidosClientePaginados,
} from '../../types/carrito.types';

export type {
  CrearPedidoInput,
  PedidoClienteLinea,
  PedidoClienteResumen,
  PedidosClientePaginados,
} from '../../types/carrito.types';

export const getCarrito = async (): Promise<CarritoDto> => {
  const { data } = await publicApi.get<CarritoDto>('/carrito');
  return data;
};

export const getContadorCarrito = async (): Promise<ContadorCarrito> => {
  const { data } = await publicApi.get<ContadorCarrito>('/carrito/count');
  return data;
};

export const agregarAlCarrito = async ({
  idVariante,
  idPresentacion,
  cantidad,
}: AgregarItemCarritoInput): Promise<CarritoDto> => {
  const { data } = await publicApi.post<CarritoDto>('/carrito/items', {
    idVariante,
    idPresentacion,
    cantidad,
  });
  return data;
};

export const actualizarCantidad = async (
  idDetalle: number,
  cantidad: number,
): Promise<CarritoDto> => {
  const { data } = await publicApi.patch<CarritoDto>(`/carrito/items/${idDetalle}`, {
    cantidad,
  });
  return data;
};

export const eliminarDelCarrito = async (idDetalle: number): Promise<CarritoDto> => {
  const { data } = await publicApi.delete<CarritoDto>(`/carrito/items/${idDetalle}`);
  return data;
};

export const vaciarCarrito = async (): Promise<CarritoDto> => {
  const { data } = await publicApi.delete<CarritoDto>('/carrito');
  return data;
};

export const crearPedido = async (body: CrearPedidoInput): Promise<PedidoDto> => {
  const { data } = await publicApi.post<PedidoDto>('/pedidos', body);
  return data;
};

export const obtenerPedido = async (idPedido: number): Promise<PedidoDto> => {
  const { data } = await publicApi.get<PedidoDto>(`/pedidos/${idPedido}`);
  return data;
};

export const obtenerPedidos = async (
  page = 1,
  limit = 20,
): Promise<PedidosClientePaginados> => {
  const { data } = await publicApi.get<PedidosClientePaginados>('/pedidos/mios', {
    params: { page, limit },
  });
  return data;
};
