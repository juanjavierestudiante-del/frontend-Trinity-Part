import adminApi from '../axios.admin';

export type EstadoVarianteStock = 'Activo' | 'Inactivo';

export interface StockVariante {
  idVariante: number;
  sku: string;
  estadoVariante: EstadoVarianteStock;
  nombreProducto: string;
  stockActual: number;
  stockMinimo: number;
  stockMaximo: number | null;
}

export interface MovimientoStock {
  idMovimiento: number;
  idVariante: number;
  idPedidoDetalle: number | null;
  idUsuario: number;
  nombreUsuario: string;
  tipo: string;
  cantidad: number;
  stockAnterior: number;
  stockNuevo: number;
  motivo: string | null;
  fecha: string;
}

export const getStockVariante = async (idVariante: number): Promise<StockVariante> => {
  const { data } = await adminApi.get(`/inventario/stock/${idVariante}`);
  return data;
};

export const ingresarStockInicial = async (
  idVariante: number,
  cantidad: number,
): Promise<MovimientoStock> => {
  const { data } = await adminApi.post('/inventario/movimientos', {
    idVariante,
    tipo: 'IngresoInicial',
    cantidad,
  });
  return data;
};
