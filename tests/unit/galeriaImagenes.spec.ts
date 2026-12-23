import { expect, test } from 'playwright/test';
import {
  contarVariantesConImagen,
  etiquetaCoberturaVariante,
  etiquetaVariante,
  obtenerCoberturaVariante,
  obtenerImagenPrincipal,
  ordenarImagenes,
  porcentajeCobertura,
} from '../../src/components/admin/imagenes/galeriaImagenes.utils';

const imagen = (
  idImagen: number,
  principal: boolean,
  ordenImagen: number,
): { idImagen: number; url: string; principal: boolean; ordenImagen: number } => ({
  idImagen,
  url: `https://res.cloudinary.com/demo/${idImagen}.jpg`,
  principal,
  ordenImagen,
});

test('clasifica la cobertura de imagen de una variante', () => {
  expect(obtenerCoberturaVariante({ imagenes: [imagen(1, true, 1)] }, false)).toBe('con-imagen');
  expect(obtenerCoberturaVariante({ imagenes: [] }, true)).toBe('heredada');
  expect(obtenerCoberturaVariante({ imagenes: [] }, false)).toBe('sin-imagen');
  expect(etiquetaCoberturaVariante('con-imagen')).toBe('Con imagen');
  expect(etiquetaCoberturaVariante('heredada')).toContain('usa la del producto');
  expect(etiquetaCoberturaVariante('sin-imagen')).toBe('Sin imagen');
});

test('etiqueta la variante con su valor o presentación única', () => {
  expect(etiquetaVariante({ valor: 'Rojo' })).toBe('Rojo');
  expect(etiquetaVariante({ valor: null })).toBe('Presentación única');
});

test('cuenta solo las variantes con imágenes propias', () => {
  expect(
    contarVariantesConImagen([
      { imagenes: [imagen(1, true, 1)] },
      { imagenes: [] },
      { imagenes: [imagen(2, false, 1)] },
    ]),
  ).toBe(2);
});

test('ordena imágenes por principal, orden e id y elige la principal', () => {
  const ordenadas = ordenarImagenes([
    imagen(3, false, 2),
    imagen(2, false, 1),
    imagen(1, true, 5),
  ]);
  expect(ordenadas.map((item) => item.idImagen)).toEqual([1, 2, 3]);
  expect(obtenerImagenPrincipal(ordenadas)?.idImagen).toBe(1);
  expect(obtenerImagenPrincipal([imagen(4, false, 2), imagen(5, false, 1)])?.idImagen).toBe(5);
  expect(obtenerImagenPrincipal([])).toBeNull();
});

test('calcula el porcentaje de cobertura con límites seguros', () => {
  expect(porcentajeCobertura(0, 0)).toBe(0);
  expect(porcentajeCobertura(2, 3)).toBe(67);
  expect(porcentajeCobertura(3, 3)).toBe(100);
  expect(porcentajeCobertura(5, 3)).toBe(100);
});
