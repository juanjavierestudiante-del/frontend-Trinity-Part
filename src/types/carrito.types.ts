export interface CarritoImagen {
  idImagen: number;
  url: string;
}

export interface CarritoProducto {
  idProducto: number;
  nombre: string;
  slug: string;
  imagenPrincipal: CarritoImagen | null;
}

export interface CarritoColor {
  idValor: number;
  valor: string;
  visualValue: string | null;
}

export interface CarritoVariante {
  idVariante: number;
  sku: string;
  color: CarritoColor | null;
}

export interface CarritoPresentacion {
  idPresentacion: number;
  nombre: string;
  unidadesReferencia: number;
  salto: number;
  minimo: number;
}

export interface ItemCarrito {
  idDetalle: number;
  cantidad: number;
  precioComercial?: string | null;
  precioUnitario: string | null;
  totalLinea: string | null;
  stockActual: number;
  disponible: boolean;
  stockSuficiente: boolean;
  motivo: string | null;
  producto: CarritoProducto;
  variante: CarritoVariante;
  presentacion: CarritoPresentacion;
}

export interface CarritoDto {
  idCarrito: number | null;
  fechaCreacion: string | null;
  items: ItemCarrito[];
  total: string;
  lineas: number;
  unidades: number;
}

export interface ContadorCarrito {
  count: number;
  unidades: number;
}

export interface AgregarItemCarritoInput {
  idVariante: number;
  idPresentacion: number;
  cantidad: number;
}

export interface ContactoPedidoInput {
  nombreContacto: string;
  telefonoContacto: string;
  notas?: string | null;
}

export type CrearPedidoInput =
  | (ContactoPedidoInput & {
      metodoEntrega: 'PUNTO_ENTREGA' | 'RECOJO_TIENDA';
      idPuntoEntrega: number;
    })
  | (ContactoPedidoInput & {
      metodoEntrega: 'DELIVERY';
      deliveryZona: string;
      deliveryDireccion: string;
      deliveryReferencia?: string | null;
    });

export type EstadoPedido = 'PENDIENTE' | 'CONFIRMADO' | 'ENTREGADO' | 'CANCELADO';
export type MetodoEntrega = 'PUNTO_ENTREGA' | 'RECOJO_TIENDA' | 'DELIVERY';

export interface PedidoItemDto {
  idDetalle: number;
  idVariante: number;
  idPresentacion: number;
  idListaPrecio: number;
  cantidad: number;
  precioUnitario: string;
  precioComercial?: string | null;
  unidadesReferencia?: number | null;
  totalLinea: string;
  saltoUsado: number;
  minimoUsado: number;
  presentacionNombre: string;
  nombreProductoSnapshot: string;
  skuSnapshot: string;
  nombreAtributoPrincipalSnapshot: string | null;
  valorAtributoPrincipalSnapshot: string | null;
}

export interface PedidoResumenDto {
  idPedido: number;
  estado: EstadoPedido;
  total: string;
  metodoEntrega: MetodoEntrega | null;
  fechaCreacion: string;
  fechaActualizacion: string;
  items: PedidoItemDto[];
}

export interface PedidoDto extends PedidoResumenDto {
  idUsuario: number;
  nombreContacto: string;
  telefonoContacto: string;
  direccionEntrega: string | null;
  puntoEntregaNombre: string | null;
  puntoEntregaReferencia: string | null;
  deliveryZona: string | null;
  deliveryDireccion: string | null;
  deliveryReferencia: string | null;
  notas: string | null;
  idUsuarioConfirmo: number | null;
  fechaConfirmacion: string | null;
  fechaEntrega: string | null;
  fechaCancelacion: string | null;
  motivoCancelacion: string | null;
}

export type PedidoClienteLinea = PedidoItemDto;
export type PedidoClienteResumen = PedidoResumenDto;

export interface PedidosClientePaginados {
  data: PedidoResumenDto[];
  meta: { page: number; limit: number; total: number };
}
