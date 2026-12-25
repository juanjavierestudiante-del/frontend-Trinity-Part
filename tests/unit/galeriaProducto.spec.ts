import { expect, test } from 'playwright/test';
import type {
  ImagenPublica,
  VarianteProductoPublica,
} from '../../src/types/catalogo.types';
import { resolverImagenesGaleria } from '../../src/components/producto/seleccionProducto.utils';

const imagen = (idImagen: number): ImagenPublica => ({
  idImagen,
  url: `https://res.cloudinary.com/demo/${idImagen}.png`,
  principal: idImagen === 1,
  orden: idImagen,
});

const variante = (
  idVariante: number,
  imagenes: ImagenPublica[],
): VarianteProductoPublica => ({
  idVariante,
  sku: `SKU-${idVariante}`,
  idListaPrecio: 1,
  valor: {
    idValor: idVariante,
    valor: 'Rojo',
    visualValue: '#E53935',
  },
  stockActual: 1,
  imagenes,
});

const imagenesProducto = [imagen(1), imagen(2)];
const imagenesVariante = [imagen(11), imagen(12)];

test('al inicio muestra las imágenes generales del producto', () => {
  expect(
    resolverImagenesGaleria(
      imagenesProducto,
      variante(1, imagenesVariante),
      false,
    ),
  ).toEqual(imagenesProducto);
});

test('al hacer clic en una variante con imágenes propias usa las de la variante', () => {
  expect(
    resolverImagenesGaleria(
      imagenesProducto,
      variante(1, imagenesVariante),
      true,
    ),
  ).toEqual(imagenesVariante);
});

test('si la variante seleccionada no tiene imágenes propias usa las del producto', () => {
  expect(
    resolverImagenesGaleria(imagenesProducto, variante(1, []), true),
  ).toEqual(imagenesProducto);
});

test('cambiar a otra variante con imágenes actualiza las imágenes de la galería', () => {
  const otraVariante = variante(2, [imagen(21)]);
  expect(
    resolverImagenesGaleria(imagenesProducto, otraVariante, true),
  ).toEqual([imagen(21)]);
});

test('sin variante seleccionada mantiene las imágenes del producto', () => {
  expect(
    resolverImagenesGaleria(imagenesProducto, null, true),
  ).toEqual(imagenesProducto);
});
