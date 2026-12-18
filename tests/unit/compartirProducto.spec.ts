import { expect, test } from 'playwright/test';
import type {
  ListaPrecioProductoPublica,
  ProductoPublicoDetalle,
  VarianteProductoPublica,
} from '../../src/types/catalogo.types';
import {
  construirDatosProducto,
  construirDatosVariante,
  construirTextoCompartir,
  formatearPrecioCompartir,
  normalizarColorHex,
  nombreArchivoCompartir,
  puedeCompartirProducto,
  SLUGS_PILOTO_COMPARTIR,
} from '../../src/utils/compartirProducto';

const SLUG_ALAMBRE = 'alambre-led-3-metros';
const SLUG_CORTINA = 'cortina-metalica-2m-x-1m';

const variante = (
  idVariante: number,
  nombreColor: string,
  hex: string | null,
  stockActual: number,
  idListaPrecio = 1,
): VarianteProductoPublica => ({
  idVariante,
  sku: `P00008-00${idVariante}`,
  idListaPrecio,
  valor: { idValor: idVariante, valor: nombreColor, visualValue: hex },
  stockActual,
  imagenes: [],
});

const lista = (
  idListaPrecio: number,
  precios: Array<{ idPresentacion: number; precioUnitario: string | null }>,
  esPrincipal = false,
): ListaPrecioProductoPublica => ({
  idListaPrecio,
  nombre: esPrincipal ? 'Principal' : 'Mayorista',
  orden: idListaPrecio,
  esPrincipal,
  precios: precios.map((precio) => ({
    ...precio,
    precioReferencia: precio.precioUnitario,
    disponible: precio.precioUnitario !== null,
  })),
});

const productoBase = (
  overrides: Partial<ProductoPublicoDetalle> = {},
): ProductoPublicoDetalle => ({
  idProducto: 8,
  slug: SLUG_ALAMBRE,
  nombre: 'Alambre LED 3 Metros',
  descripcionCorta: null,
  descripcion: null,
  destacado: false,
  rating: null,
  categoria: { idCategoria: 1, nombre: 'Luces LED', slug: 'luces-led' },
  imagenes: [
    { idImagen: 2, url: 'https://imagenes.test/general-secundaria.png', principal: false, orden: 1 },
    { idImagen: 1, url: 'https://imagenes.test/general-principal.png', principal: true, orden: 2 },
  ],
  presentaciones: [
    {
      idPresentacion: 9,
      nombre: 'Unidad',
      unidadesReferencia: 1,
      salto: 1,
      minimo: 1,
      principal: true,
      orden: 1,
    },
  ],
  precioUnitarioDesde: '5.0000',
  variantes: [
    variante(56, 'Amarillo Cálido', '#F0CD4C', 100),
    variante(57, 'Blanco Frío', '#FFFFFF', 0),
  ],
  listasPrecio: [lista(1, [{ idPresentacion: 9, precioUnitario: '5.0000' }], true)],
  ...overrides,
});

test('el acceso al botón exige rol ADMIN y uno de los slugs permitidos', () => {
  expect(SLUGS_PILOTO_COMPARTIR).toEqual([SLUG_ALAMBRE, SLUG_CORTINA]);

  for (const slug of [SLUG_ALAMBRE, SLUG_CORTINA]) {
    expect(puedeCompartirProducto('ADMIN', slug)).toBe(true);
    expect(puedeCompartirProducto('CLIENTE', slug)).toBe(false);
    expect(puedeCompartirProducto('EMPLEADO', slug)).toBe(false);
    expect(puedeCompartirProducto(null, slug)).toBe(false);
    expect(puedeCompartirProducto('admin', slug)).toBe(false);
  }

  expect(puedeCompartirProducto('ADMIN', 'otro-producto')).toBe(false);
  expect(puedeCompartirProducto('CLIENTE', 'otro-producto')).toBe(false);
});

test('el producto general usa la foto principal, el precio mínimo y todos los colores activos aunque no tengan stock', () => {
  const producto = productoBase({
    variantes: [
      variante(56, 'Amarillo Cálido', '#F0CD4C', 100),
      variante(57, 'Blanco Frío', '#FFFFFF', 0),
      variante(58, 'Rosa Gold', null, 0),
    ],
  });

  const datos = construirDatosProducto(producto);

  expect(datos).not.toBeNull();
  expect(datos).toMatchObject({
    modo: 'producto',
    slug: SLUG_ALAMBRE,
    nombreProducto: 'Alambre LED 3 Metros',
    imagenUrl: 'https://imagenes.test/general-principal.png',
    precio: 'Bs 5,00',
    presentacion: null,
    color: null,
  });
  expect(datos?.colores).toEqual([
    { nombre: 'Amarillo Cálido', hex: '#F0CD4C' },
    { nombre: 'Blanco Frío', hex: '#FFFFFF' },
    { nombre: 'Rosa Gold', hex: null },
  ]);
  expect(JSON.stringify(datos)).not.toMatch(/stock|disponib|agotad/i);
});

test('el precio "Desde" usa el precio comercial de la presentación principal y la lista de cada variante', () => {
  const producto = productoBase({
    presentaciones: [
      {
        idPresentacion: 2,
        nombre: 'Pack x100',
        unidadesReferencia: 100,
        salto: 100,
        minimo: 100,
        principal: true,
        orden: 1,
      },
    ],
    variantes: [
      variante(1, 'Rojo', '#E53935', 0, 1),
      variante(2, 'Azul', '#0057FF', 5, 2),
    ],
    listasPrecio: [
      lista(1, [{ idPresentacion: 2, precioUnitario: '0.1800' }], true),
      lista(2, [{ idPresentacion: 2, precioUnitario: '0.2500' }]),
    ],
  });

  expect(construirDatosProducto(producto)?.precio).toBe('Bs 18,00');
});

test('el producto general no inventa precio si ninguna variante tiene precio disponible', () => {
  const producto = productoBase({
    listasPrecio: [lista(1, [{ idPresentacion: 9, precioUnitario: null }], true)],
  });

  const datos = construirDatosProducto(producto);

  expect(datos?.precio).toBeNull();
  expect(datos?.colores).toHaveLength(2);
});

test('el producto general no se puede generar si no tiene foto', () => {
  expect(construirDatosProducto(productoBase({ imagenes: [] }))).toBeNull();
});

test('la variante actual usa su color, su presentación, su lista de precios y la foto actual', () => {
  const producto = productoBase({
    presentaciones: [
      {
        idPresentacion: 2,
        nombre: 'Pack x50',
        unidadesReferencia: 50,
        salto: 50,
        minimo: 50,
        principal: true,
        orden: 1,
      },
    ],
    listasPrecio: [
      lista(1, [{ idPresentacion: 2, precioUnitario: '0.5000' }], true),
      lista(2, [{ idPresentacion: 2, precioUnitario: '0.6800' }]),
    ],
  });
  const seleccionada = variante(57, 'Blanco Frío', '#FFFFFF', 0, 2);

  const datos = construirDatosVariante(
    producto,
    seleccionada,
    producto.presentaciones[0],
    'https://imagenes.test/variante-actual.png',
  );

  expect(datos).toMatchObject({
    modo: 'variante',
    imagenUrl: 'https://imagenes.test/variante-actual.png',
    precio: 'Bs 34,00',
    presentacion: 'Pack x50',
    color: { nombre: 'Blanco Frío', hex: '#FFFFFF' },
    colores: [],
  });
  expect(JSON.stringify(datos)).not.toMatch(/stock|disponib|agotad/i);
});

test('la variante actual no se puede generar sin variante o sin foto', () => {
  const producto = productoBase();
  expect(construirDatosVariante(producto, null, producto.presentaciones[0], 'https://imagenes.test/foto.png')).toBeNull();
  expect(construirDatosVariante(producto, producto.variantes[0], producto.presentaciones[0], null)).toBeNull();
});

test('el texto copiado de producto y variante no incluye stock ni disponibilidad', () => {
  const producto = productoBase();
  const datosProducto = construirDatosProducto(producto);
  const datosVariante = construirDatosVariante(
    producto,
    producto.variantes[0],
    producto.presentaciones[0],
    'https://imagenes.test/variante.png',
  );
  const url = 'https://www.trinitypartyevent.com/productos/alambre-led-3-metros';

  expect(datosProducto && construirTextoCompartir(datosProducto, url)).toBe(
    [
      'Alambre LED 3 Metros',
      'Desde Bs 5,00',
      'Colores: Amarillo Cálido, Blanco Frío',
      url,
    ].join('\n'),
  );

  expect(datosVariante && construirTextoCompartir(datosVariante, url)).toBe(
    [
      'Alambre LED 3 Metros',
      'Color: Amarillo Cálido',
      'Precio: Bs 5,00',
      'Presentación: Unidad',
      url,
    ].join('\n'),
  );
});

test('formatea bolivianos con separador de miles y coma decimal', () => {
  expect(formatearPrecioCompartir('5')).toBe('Bs 5,00');
  expect(formatearPrecioCompartir('1234.5')).toBe('Bs 1.234,50');
  expect(formatearPrecioCompartir('0.184')).toBe('Bs 0,18');
});

test('normaliza solo colores hexadecimales válidos', () => {
  expect(normalizarColorHex('#f0cd4c')).toBe('#F0CD4C');
  expect(normalizarColorHex('#abc')).toBe('#AABBCC');
  expect(normalizarColorHex('rojo')).toBeNull();
  expect(normalizarColorHex(null)).toBeNull();
});

test('la variante usa la descripción del producto principal', () => {
  const producto = productoBase({
    descripcion: '  Guirnalda de cobre con luces cálidas.  ',
    descripcionCorta: 'Corta',
  });
  const datosVariante = construirDatosVariante(
    producto,
    producto.variantes[0],
    producto.presentaciones[0],
    'https://imagenes.test/variante.png',
  );

  expect(datosVariante?.descripcion).toBe('Guirnalda de cobre con luces cálidas.');
  expect(construirDatosProducto(producto)?.descripcion).toBe(
    'Guirnalda de cobre con luces cálidas.',
  );
});

test('si la descripción está vacía usa la descripción corta y, si tampoco hay, no muestra nada', () => {
  const conCorta = productoBase({ descripcion: '   ', descripcionCorta: 'Alambre flexible.' });
  expect(construirDatosProducto(conCorta)?.descripcion).toBe('Alambre flexible.');

  const sinTexto = productoBase({ descripcion: null, descripcionCorta: '  ' });
  expect(construirDatosProducto(sinTexto)?.descripcion).toBeNull();
});

test('propone nombres de archivo estables para producto y variante', () => {
  const producto = productoBase();
  const datosProducto = construirDatosProducto(producto);
  const datosVariante = construirDatosVariante(
    producto,
    producto.variantes[0],
    producto.presentaciones[0],
    'https://imagenes.test/variante.png',
  );

  expect(datosProducto && nombreArchivoCompartir(datosProducto)).toBe(
    'alambre-led-3-metros-producto.png',
  );
  expect(datosVariante && nombreArchivoCompartir(datosVariante)).toBe(
    'alambre-led-3-metros-amarillo-calido.png',
  );
});
