import Decimal from 'decimal.js';
import type {
  ImagenPublica,
  ListaPrecioProductoPublica,
  PresentacionProductoPublica,
  ProductoPublicoDetalle,
  VarianteProductoPublica,
} from '../types/catalogo.types';
import {
  obtenerListaEfectiva,
  obtenerPrecioPresentacion,
  ordenarPresentaciones,
} from '../components/producto/seleccionProducto.utils';
import { calcularPrecioComercial } from './presentacionVenta';

export const SLUGS_PILOTO_COMPARTIR = [
  'alambre-led-3-metros',
  'cortina-metalica-2m-x-1m',
] as const;

export type ModoCompartir = 'producto' | 'variante';

export type OpcionCompartir = ModoCompartir | 'colores';

export const COLORES_POR_LAMINA = 4;

export interface ColorCompartir {
  nombre: string;
  hex: string | null;
}

export interface ColorLaminaCompartir extends ColorCompartir {
  imagenUrl: string | null;
  precio: string | null;
}

export interface DatosLaminaColores {
  modo: 'colores';
  slug: string;
  nombreProducto: string;
  presentacion: string | null;
  colores: ColorLaminaCompartir[];
  totalColores: number;
  numeroPagina: number;
  totalPaginas: number;
}

export interface DatosCompartir {
  modo: ModoCompartir;
  slug: string;
  nombreProducto: string;
  imagenUrl: string;
  precio: string | null;
  color: ColorCompartir | null;
  presentacion: string | null;
  colores: ColorCompartir[];
  descripcion: string | null;
}

const textoDescripcion = (producto: ProductoPublicoDetalle): string | null =>
  producto.descripcion?.trim() || producto.descripcionCorta?.trim() || null;

export const puedeCompartirProducto = (
  rol: string | null | undefined,
  slug: string | null | undefined,
): boolean => {
  if (rol !== 'ADMIN' || !slug) return false;
  return (SLUGS_PILOTO_COMPARTIR as readonly string[]).includes(slug);
};

export const normalizarColorHex = (valor: string | null | undefined): string | null => {
  if (!valor) return null;
  const color = valor.trim();
  if (/^#[0-9a-f]{6}$/i.test(color)) return color.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(color)) {
    const [r, g, b] = color.slice(1).split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
};

export const formatearPrecioCompartir = (valor: Decimal.Value): string => {
  const [entero, decimales] = new Decimal(valor).toFixed(2).split('.');
  const enteroConMiles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Bs ${enteroConMiles},${decimales}`;
};

const fotoPrincipalProducto = (imagenes: ImagenPublica[]): string | null => {
  const ordenadas = [...imagenes]
    .filter((imagen) => Boolean(imagen.url))
    .sort(
      (a, b) =>
        Number(b.principal) - Number(a.principal) ||
        a.orden - b.orden ||
        a.idImagen - b.idImagen,
    );
  return ordenadas[0]?.url ?? null;
};

const presentacionPrincipal = (
  presentaciones: PresentacionProductoPublica[],
): PresentacionProductoPublica | null => {
  const ordenadas = ordenarPresentaciones(presentaciones);
  return ordenadas.find((presentacion) => presentacion.principal) ?? ordenadas[0] ?? null;
};

const precioComercialDeVariante = (
  variante: VarianteProductoPublica,
  presentacion: PresentacionProductoPublica | null,
  listasPrecio: ListaPrecioProductoPublica[],
): Decimal | null => {
  if (!presentacion) return null;
  const lista = obtenerListaEfectiva(variante, listasPrecio);
  const precio = obtenerPrecioPresentacion(lista, presentacion.idPresentacion);
  if (!precio?.disponible || precio.precioUnitario === null) return null;
  try {
    const comercial =
      precio.precioComercial != null
        ? new Decimal(precio.precioComercial)
        : calcularPrecioComercial(precio.precioUnitario, presentacion);
    return comercial.isFinite() && comercial.gt(0) ? comercial : null;
  } catch {
    return null;
  }
};

const coloresActivos = (variantes: VarianteProductoPublica[]): ColorCompartir[] =>
  variantes.flatMap((variante) => {
    const nombre = variante.valor?.valor.trim();
    if (!nombre) return [];
    return [{ nombre, hex: normalizarColorHex(variante.valor?.visualValue) }];
  });

export const construirDatosProducto = (
  producto: ProductoPublicoDetalle,
): DatosCompartir | null => {
  const imagenUrl = fotoPrincipalProducto(producto.imagenes);
  if (!imagenUrl) return null;

  const presentacion = presentacionPrincipal(producto.presentaciones);
  let precioMinimo: Decimal | null = null;
  for (const variante of producto.variantes) {
    const precio = precioComercialDeVariante(variante, presentacion, producto.listasPrecio);
    if (precio && (!precioMinimo || precio.lt(precioMinimo))) precioMinimo = precio;
  }

  return {
    modo: 'producto',
    slug: producto.slug,
    nombreProducto: producto.nombre,
    imagenUrl,
    precio: precioMinimo ? formatearPrecioCompartir(precioMinimo) : null,
    color: null,
    presentacion: null,
    colores: coloresActivos(producto.variantes),
    descripcion: textoDescripcion(producto),
  };
};

export const construirDatosVariante = (
  producto: ProductoPublicoDetalle,
  variante: VarianteProductoPublica | null,
  presentacion: PresentacionProductoPublica | null,
  imagenUrl: string | null | undefined,
): DatosCompartir | null => {
  if (!variante || !imagenUrl) return null;

  const precio = precioComercialDeVariante(variante, presentacion, producto.listasPrecio);
  const nombreColor = variante.valor?.valor.trim();

  return {
    modo: 'variante',
    slug: producto.slug,
    nombreProducto: producto.nombre,
    imagenUrl,
    precio: precio ? formatearPrecioCompartir(precio) : null,
    color: nombreColor
      ? { nombre: nombreColor, hex: normalizarColorHex(variante.valor?.visualValue) }
      : null,
    presentacion: presentacion?.nombre ?? null,
    colores: [],
    descripcion: textoDescripcion(producto),
  };
};

const fotoPrincipalVariante = (imagenes: ImagenPublica[]): string | null => {
  const ordenadas = [...imagenes]
    .filter((imagen) => Boolean(imagen.url))
    .sort(
      (a, b) =>
        Number(b.principal) - Number(a.principal) ||
        a.orden - b.orden ||
        a.idImagen - b.idImagen,
    );
  return ordenadas[0]?.url ?? null;
};

export const construirPaginasColores = (
  producto: ProductoPublicoDetalle,
): DatosLaminaColores[] => {
  const presentacion = presentacionPrincipal(producto.presentaciones);
  const colores: ColorLaminaCompartir[] = [];

  for (const variante of producto.variantes) {
    const nombre = variante.valor?.valor.trim();
    if (!nombre) continue;
    const precio = precioComercialDeVariante(variante, presentacion, producto.listasPrecio);
    colores.push({
      nombre,
      hex: normalizarColorHex(variante.valor?.visualValue),
      imagenUrl: fotoPrincipalVariante(variante.imagenes),
      precio: precio ? formatearPrecioCompartir(precio) : null,
    });
  }

  const totalPaginas = Math.ceil(colores.length / COLORES_POR_LAMINA);
  return Array.from({ length: totalPaginas }, (_, indice) => ({
    modo: 'colores',
    slug: producto.slug,
    nombreProducto: producto.nombre,
    presentacion: presentacion?.nombre ?? null,
    colores: colores.slice(
      indice * COLORES_POR_LAMINA,
      indice * COLORES_POR_LAMINA + COLORES_POR_LAMINA,
    ),
    totalColores: colores.length,
    numeroPagina: indice + 1,
    totalPaginas,
  }));
};

export const construirTextoColores = (
  paginas: DatosLaminaColores[],
  urlProducto: string,
): string => {
  if (paginas.length === 0) return urlProducto;

  const lineas = [paginas[0].nombreProducto, 'Colores:'];
  for (const pagina of paginas) {
    for (const color of pagina.colores) {
      lineas.push(`• ${color.nombre} — ${color.precio ?? 'Precio no disponible'}`);
    }
  }
  lineas.push(urlProducto);
  return lineas.join('\n');
};

export const nombreArchivoLaminaColores = (datos: DatosLaminaColores): string =>
  `${datos.slug}-colores-${datos.numeroPagina}.png`;

export const construirTextoCompartir = (datos: DatosCompartir, urlProducto: string): string => {
  const lineas = [datos.nombreProducto];

  if (datos.modo === 'producto') {
    if (datos.precio) lineas.push(`Desde ${datos.precio}`);
    if (datos.colores.length > 0) {
      lineas.push(`Colores: ${datos.colores.map((color) => color.nombre).join(', ')}`);
    }
  } else {
    if (datos.color) lineas.push(`Color: ${datos.color.nombre}`);
    if (datos.precio) lineas.push(`Precio: ${datos.precio}`);
    if (datos.presentacion) lineas.push(`Presentación: ${datos.presentacion}`);
  }

  lineas.push(urlProducto);
  return lineas.join('\n');
};

const slugificar = (valor: string): string =>
  valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const nombreArchivoCompartir = (datos: DatosCompartir): string => {
  if (datos.modo === 'producto') return `${datos.slug}-producto.png`;
  const sufijo = datos.color ? slugificar(datos.color.nombre) : '';
  return `${datos.slug}-${sufijo || 'variante'}.png`;
};
