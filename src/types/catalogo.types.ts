// Tipos que representan exactamente lo que devuelve tu backend.
// Si cambiás algo en el backend, lo reflejás acá.

export interface Categoria {
  idCategoria: number;
  nombre: string;
  slug: string;
  imagenUrl: string | null;
  subcategorias: Categoria[]; // árbol anidado (viene de GET /api/categorias)
}

export type EstadoCategoriaAdmin = 'Activo' | 'Inactivo';

export interface CategoriaAdmin extends Categoria {
  idCategoriaPadre: number | null;
  descripcion: string | null;
  orden: number;
  estado: EstadoCategoriaAdmin;
  subcategorias: CategoriaAdmin[];
}

export type CategoriaAdminSinSubcategorias = Omit<CategoriaAdmin, 'subcategorias'>;

export interface ImagenProducto {
  idImagen: number;
  url: string;
  principal: boolean;
  ordenImagen: number;
}

export interface ValorAtributo {
  idValor: number;
  valor: string;
  visualValue: string | null;
  atributo: {
    idAtributo: number;
    nombre: string;
    tipoVisualizacion: TipoVisualizacionAtributo;
  };
}

export type TipoVisualizacionAtributo = 'text' | 'color' | 'image';

export interface VarianteAtributo {
  valorAtributo: ValorAtributo;
}

export interface ImagenVariante {
  idImagen: number;
  url: string;
  principal: boolean;
  ordenImagen: number;
}

export interface Inventario {
  stockActual: number;
  stockMinimo: number;
}

export interface Variante {
  idVariante: number;
  sku: string;
  cantidadContenido: number;     // ej: 50, 100
  estado: 'Activo' | 'Inactivo';
  inventario: Inventario | null;
  imagenes: ImagenVariante[];
  varianteAtributo: VarianteAtributo[]; // atributos de esta variante (Color, Tamaño, etc.)
  marca: { nombre: string } | null;
  unidad: { nombre: string; abreviatura: string } | null;
  idListaPrecio: number | null;
}

export interface ReglaPrecioPublica {
  idReglaPrecio: number;
  nombre: string;
  cantidadMinima: number;
  precioPorPresentacion: string;
  principal: boolean;
  orden: number;
}

export interface ListaPrecioPublica {
  idListaPrecio: number;
  nombre: string;
  principal: boolean;
  reglas: ReglaPrecioPublica[];
}

export interface Producto {
  idProducto: number;
  idAtributoPrincipal: number | null;
  atributoPrincipal: {
    idAtributo: number;
    nombre: string;
    tipoVisualizacion: TipoVisualizacionAtributo;
  } | null;
  nombre: string;
  slug: string;
  descripcionCorta: string | null;
  descripcion: string | null;
  destacado: boolean;
  imagenes: ImagenProducto[];
  variantes: Variante[];
  listaPrecios: ListaPrecioPublica[];
  categoria: Categoria;
  estado: 'Activo' | 'Inactivo' | 'Borrador' | 'Descontinuado';
  rating:number // agregamos rating
  metaTitulo?: string | null;
  metaDescripcion?: string | null;
  precioDesde: string | null;
  tieneVariacionPrecio: boolean;
}

export interface PaginacionMetaPublica {
  page: number;
  limit: number;
  total: number;
}

export interface CategoriaProductoPublica {
  idCategoria: number;
  nombre: string;
  slug: string;
}

export interface ImagenPublica {
  idImagen: number;
  url: string;
  principal: boolean;
  orden: number;
}

export interface PresentacionProductoPublica {
  idPresentacion: number;
  nombre: string;
  unidadesReferencia: number;
  salto: number;
  minimo: number;
  principal: boolean;
  orden: number;
}

export interface ValorVariantePublico {
  idValor: number;
  valor: string;
  visualValue: string | null;
}

export interface VarianteProductoPublica {
  idVariante: number;
  sku: string;
  idListaPrecio: number;
  valor: ValorVariantePublico | null;
  stockActual: number;
  imagenes: ImagenPublica[];
}

export interface PrecioPresentacionPublica {
  idPresentacion: number;
  precioComercial?: string | null;
  precioUnitario: string | null;
  precioReferencia: string | null;
  disponible: boolean;
}

export interface ListaPrecioProductoPublica {
  idListaPrecio: number;
  nombre: string;
  orden: number;
  esPrincipal: boolean;
  precios: PrecioPresentacionPublica[];
}

export interface ProductoPublicoListado {
  idProducto: number;
  slug: string;
  nombre: string;
  descripcionCorta: string | null;
  destacado: boolean;
  rating: string | null;
  categoria: CategoriaProductoPublica;
  imagenes: ImagenPublica[];
  presentaciones: PresentacionProductoPublica[];
  precioUnitarioDesde: string | null;
  precioComercialDesde?: string | null;
}

export interface ProductoPublicoDetalle extends ProductoPublicoListado {
  descripcion: string | null;
  variantes: VarianteProductoPublica[];
  listasPrecio: ListaPrecioProductoPublica[];
}

export interface PaginaProductosPublicos {
  data: ProductoPublicoListado[];
  meta: PaginacionMetaPublica;
}
