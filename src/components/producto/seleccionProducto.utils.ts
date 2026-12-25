import type {
  ImagenPublica,
  ListaPrecioProductoPublica,
  PrecioPresentacionPublica,
  PresentacionProductoPublica,
  VarianteProductoPublica,
} from '../../types/catalogo.types';

export const ordenarPresentaciones = (
  presentaciones: PresentacionProductoPublica[]
): PresentacionProductoPublica[] =>
  [...presentaciones].sort(
    (a, b) =>
      Number(b.principal) - Number(a.principal) ||
      a.orden - b.orden ||
      a.idPresentacion - b.idPresentacion
  );

export const obtenerListaEfectiva = (
  variante: VarianteProductoPublica | null,
  listas: ListaPrecioProductoPublica[]
): ListaPrecioProductoPublica | null => {
  if (listas.length === 0) return null;
  if (variante) {
    const propia = listas.find((lista) => lista.idListaPrecio === variante.idListaPrecio);
    if (propia) return propia;
  }
  return listas.find((lista) => lista.esPrincipal) ?? listas[0];
};

export const obtenerPrecioPresentacion = (
  lista: ListaPrecioProductoPublica | null,
  idPresentacion: number | null
): PrecioPresentacionPublica | null =>
  lista?.precios.find((precio) => precio.idPresentacion === idPresentacion) ?? null;

export const estaDisponible = (precio: PrecioPresentacionPublica | null): boolean =>
  Boolean(precio?.disponible && precio.precioUnitario != null);

export const maximoComprable = (stock: number, salto: number): number => {
  const paso = Math.max(1, Math.floor(salto) || 1);
  if (!Number.isFinite(stock) || stock <= 0) return 0;
  return Math.floor(stock / paso) * paso;
};

export const normalizarCantidad = (
  cantidad: number,
  minimo: number,
  salto: number,
  maximo: number
): number => {
  const paso = Math.max(1, Math.floor(salto) || 1);
  const minimoValido = Math.ceil(Math.max(paso, minimo || paso) / paso) * paso;
  const maximoValido = Math.floor(maximo / paso) * paso;
  if (maximoValido < minimoValido) return 0;

  const solicitada = Number.isFinite(cantidad) ? Math.max(cantidad, minimoValido) : minimoValido;
  const redondeada = Math.ceil(solicitada / paso) * paso;
  return Math.min(Math.max(redondeada, minimoValido), maximoValido);
};

export const obtenerPresentacionInicial = (
  presentaciones: PresentacionProductoPublica[],
  lista: ListaPrecioProductoPublica | null
): PresentacionProductoPublica | null => {
  const ordenadas = ordenarPresentaciones(presentaciones);
  return (
    ordenadas.find((presentacion) =>
      estaDisponible(obtenerPrecioPresentacion(lista, presentacion.idPresentacion))
    ) ??
    ordenadas[0] ??
    null
  );
};

export const obtenerVarianteInicial = (
  variantes: VarianteProductoPublica[]
): VarianteProductoPublica | null =>
  variantes.find((variante) => variante.stockActual > 0) ?? variantes[0] ?? null;

export const resolverImagenesGaleria = (
  imagenesProducto: ImagenPublica[],
  variante: VarianteProductoPublica | null,
  seleccionExplicita: boolean
): ImagenPublica[] => {
  if (!seleccionExplicita) return imagenesProducto;
  const deVariante = variante?.imagenes ?? [];
  return deVariante.length > 0 ? deVariante : imagenesProducto;
};
