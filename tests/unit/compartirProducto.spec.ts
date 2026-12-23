import { expect, test } from 'playwright/test';
import type {
  ListaPrecioProductoPublica,
  ProductoPublicoDetalle,
  VarianteProductoPublica,
} from '../../src/types/catalogo.types';
import {
  COLORES_POR_LAMINA,
  construirDatosProducto,
  construirDatosVariante,
  construirPaginasColores,
  construirTextoColores,
  construirTextoCompartir,
  formatearPrecioCompartir,
  normalizarColorHex,
  nombreArchivoCompartir,
  nombreArchivoLaminaColores,
  puedeCompartirProducto,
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

test('el acceso al botón exige rol ADMIN sin importar el producto', () => {
  for (const slug of [SLUG_ALAMBRE, SLUG_CORTINA, 'otro-producto', 'vestido-importado']) {
    expect(puedeCompartirProducto('ADMIN', slug)).toBe(true);
    expect(puedeCompartirProducto('CLIENTE', slug)).toBe(false);
    expect(puedeCompartirProducto('EMPLEADO', slug)).toBe(false);
    expect(puedeCompartirProducto(null, slug)).toBe(false);
    expect(puedeCompartirProducto('admin', slug)).toBe(false);
  }

  expect(puedeCompartirProducto('ADMIN')).toBe(true);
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

test('el producto general no se puede generar si no tiene ninguna foto', () => {
  expect(construirDatosProducto(productoBase({ imagenes: [] }))).toBeNull();
});

test('el producto general usa la foto principal de una variante si no tiene fotos propias', () => {
  const producto = productoBase({
    slug: 'otro-producto',
    imagenes: [],
    variantes: [
      {
        ...variante(56, 'Amarillo Cálido', '#F0CD4C', 100),
        imagenes: [
          { idImagen: 31, url: 'https://imagenes.test/variante-secundaria.png', principal: false, orden: 1 },
          { idImagen: 30, url: 'https://imagenes.test/variante-principal.png', principal: true, orden: 2 },
        ],
      },
      {
        ...variante(57, 'Blanco Frío', '#FFFFFF', 0),
        imagenes: [
          { idImagen: 32, url: 'https://imagenes.test/otra-variante.png', principal: true, orden: 1 },
        ],
      },
    ],
  });

  const datos = construirDatosProducto(producto);

  expect(datos).toMatchObject({
    modo: 'producto',
    slug: 'otro-producto',
    imagenUrl: 'https://imagenes.test/variante-principal.png',
  });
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

test('reparte los colores en láminas de 4 respetando estrictamente el orden del catálogo', () => {
  const ordenCatalogo = ['Zeta', 'Alfa', 'Menta', 'Rojo', 'Azul', 'Verde', 'Negro', 'Rosa', 'Oro', 'Lila'];
  const producto = productoBase({
    slug: SLUG_CORTINA,
    nombre: 'Cortina Metálica 2m x 1m',
    variantes: [
      ...ordenCatalogo.map((color, indice) => variante(indice + 1, color, null, 0)),
      { ...variante(99, 'Sin valor', null, 0), valor: null },
    ],
    listasPrecio: [lista(1, [{ idPresentacion: 9, precioUnitario: '10.0000' }], true)],
  });

  const paginas = construirPaginasColores(producto);

  expect(COLORES_POR_LAMINA).toBe(4);
  expect(paginas).toHaveLength(3);
  expect(paginas.map((pagina) => pagina.colores.length)).toEqual([4, 4, 2]);
  expect(paginas.map((pagina) => pagina.numeroPagina)).toEqual([1, 2, 3]);
  expect(paginas.flatMap((pagina) => pagina.colores.map((color) => color.nombre))).toEqual(
    ordenCatalogo,
  );
  expect(paginas[0]).toMatchObject({
    modo: 'colores',
    slug: SLUG_CORTINA,
    nombreProducto: 'Cortina Metálica 2m x 1m',
    presentacion: 'Unidad',
    totalColores: 10,
    totalPaginas: 3,
  });
});

test('ningún color se excluye por falta de precio y el listado copiado lo identifica', () => {
  const producto = productoBase({
    slug: SLUG_CORTINA,
    nombre: 'Cortina Metálica 2m x 1m',
    variantes: [
      variante(1, 'Azul', '#0057FF', 0, 1),
      variante(2, 'Rosa Gold', null, 0, 2),
      variante(3, 'Rojo', '#E53935', 0, 1),
    ],
    listasPrecio: [
      lista(1, [{ idPresentacion: 9, precioUnitario: '10.0000' }], true),
      lista(2, []),
    ],
  });

  const paginas = construirPaginasColores(producto);

  expect(paginas).toHaveLength(1);
  expect(paginas[0].colores.map((color) => color.nombre)).toEqual(['Azul', 'Rosa Gold', 'Rojo']);
  expect(paginas[0].colores.map((color) => color.precio)).toEqual(['Bs 10,00', null, 'Bs 10,00']);
  expect(JSON.stringify(paginas)).not.toMatch(/stock|disponib|agotad/i);

  expect(
    construirTextoColores(
      paginas,
      'https://www.trinitypartyevent.com/productos/cortina-metalica-2m-x-1m',
    ),
  ).toBe(
    [
      'Cortina Metálica 2m x 1m',
      'Colores:',
      '• Azul — Bs 10,00',
      '• Rosa Gold — Precio no disponible',
      '• Rojo — Bs 10,00',
      'https://www.trinitypartyevent.com/productos/cortina-metalica-2m-x-1m',
    ].join('\n'),
  );
});

test('las láminas usan la foto propia de cada color y dejan sin foto a los colores que no la tienen', () => {
  const conImagenes = (
    idVariante: number,
    nombreColor: string,
    imagenes: Array<{ idImagen: number; url: string; principal: boolean; orden: number }>,
  ): VarianteProductoPublica => ({
    ...variante(idVariante, nombreColor, null, 0),
    imagenes,
  });
  const producto = productoBase({
    variantes: [
      conImagenes(1, 'Azul', [
        { idImagen: 11, url: 'https://imagenes.test/azul-secundaria.png', principal: false, orden: 1 },
        { idImagen: 12, url: 'https://imagenes.test/azul-principal.png', principal: true, orden: 2 },
      ]),
      conImagenes(2, 'Rojo', [
        { idImagen: 13, url: 'https://imagenes.test/rojo.png', principal: false, orden: 1 },
      ]),
      conImagenes(3, 'Verde', []),
    ],
  });

  const colores = construirPaginasColores(producto)[0].colores;

  expect(colores.map((color) => color.imagenUrl)).toEqual([
    'https://imagenes.test/azul-principal.png',
    'https://imagenes.test/rojo.png',
    null,
  ]);
});

test('sin colores activos no se generan láminas y el nombre de archivo incluye la página', () => {
  const sinColores = productoBase({
    variantes: [{ ...variante(1, 'Único', null, 10), valor: null }],
  });
  expect(construirPaginasColores(sinColores)).toEqual([]);

  const paginas = construirPaginasColores(
    productoBase({
      slug: SLUG_CORTINA,
      variantes: Array.from({ length: 5 }, (_, indice) =>
        variante(indice + 1, `Color ${indice + 1}`, null, 0),
      ),
    }),
  );
  expect(nombreArchivoLaminaColores(paginas[1])).toBe(
    'cortina-metalica-2m-x-1m-colores-2.png',
  );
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
