import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  subirImagenProducto,
  subirImagenVariante,
  eliminarImagenProducto,
  eliminarImagenVariante,
  subirMultiplesImagenesVariante,
  marcarImagenPrincipal,
  subirMultiplesImagenesProducto,
  marcarImagenPrincipalProducto,
  subirImagenCategoria,
  eliminarImagenCategoria,
} from '../../services/admin/imagen.api';

const invalidarGaleria = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({ queryKey: ['admin', 'imagenes', 'galeria'] });
};

// Imágenes de producto
export const useSubirImagenProducto = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ archivo, principal }: { archivo: File; principal?: boolean }) =>
      subirImagenProducto(idProducto, archivo, principal),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'producto', idProducto] });
      invalidarGaleria(qc);
    },
  });
};

export const useEliminarImagenProducto = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: eliminarImagenProducto,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'producto', idProducto] });
      invalidarGaleria(qc);
    },
  });
};

// Subida múltiple de imágenes de producto
export const useSubirMultiplesImagenesProducto = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ archivos }: { archivos: File[] }) =>
      subirMultiplesImagenesProducto(idProducto, archivos),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'producto', idProducto] });
      invalidarGaleria(qc);
    },
  });
};

// Marcar imagen de producto como principal
export const useMarcarImagenPrincipalProducto = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (idImagen: number) => marcarImagenPrincipalProducto(idImagen),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'producto', idProducto] });
      invalidarGaleria(qc);
    },
  });
};

// Imágenes de variante
export const useSubirImagenVariante = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ idVariante, archivo, principal }: {
      idVariante: number; archivo: File; principal?: boolean;
    }) => subirImagenVariante(idVariante, archivo, principal),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'variantes', idProducto] });
      invalidarGaleria(qc);
    },
  });
};

export const useEliminarImagenVariante = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: eliminarImagenVariante,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'variantes', idProducto] });
      invalidarGaleria(qc);
    },
  });
};

// Subida múltiple de imágenes de variante
export const useSubirMultiplesImagenesVariante = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ idVariante, archivos }: { idVariante: number; archivos: File[] }) =>
      subirMultiplesImagenesVariante(idVariante, archivos),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'variantes', idProducto] });
      invalidarGaleria(qc);
    },
  });
};

// Marcar imagen de variante como principal
export const useMarcarImagenPrincipal = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (idImagen: number) => marcarImagenPrincipal(idImagen),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'variantes', idProducto] });
      invalidarGaleria(qc);
    },
  });
};

// Imágenes de categoría
export const useSubirImagenCategoria = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ idCategoria, archivo }: { idCategoria: number; archivo: File }) =>
      subirImagenCategoria(idCategoria, archivo),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['admin', 'categorias'] });
      qc.invalidateQueries({ queryKey: ['admin', 'categoria', variables.idCategoria] });
    },
  });
};

export const useEliminarImagenCategoria = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (idCategoria: number) => eliminarImagenCategoria(idCategoria),
    onSuccess: (_data, idCategoria) => {
      qc.invalidateQueries({ queryKey: ['admin', 'categorias'] });
      qc.invalidateQueries({ queryKey: ['admin', 'categoria', idCategoria] });
    },
  });
};
