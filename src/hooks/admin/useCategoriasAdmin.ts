// Hooks para categorías en el admin (listado y CRUD).

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getCategoriasAdmin,
  getCategoriaAdmin,
  crearCategoria,
  actualizarCategoria,
  cambiarEstadoCategoria,
} from '../../services/admin/categoria.api';


// ── Queries ────────────────────────────────────────────────────────

export const useCategoriasAdmin = () =>
  useQuery({ queryKey: ['admin', 'categorias'], queryFn: getCategoriasAdmin });

export const useCategoriaAdmin = (id: number) =>
  useQuery({
    queryKey: ['admin', 'categoria', id],
    queryFn: () => getCategoriaAdmin(id),
    enabled: !!id,
  });

// ── Mutations ──────────────────────────────────────────────────────

export const useCrearCategoria = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: crearCategoria,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'categorias'] }),
  });
};

export const useActualizarCategoria = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: Parameters<typeof actualizarCategoria>[1] }) => actualizarCategoria(id, body),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['admin', 'categorias'] });
      qc.invalidateQueries({ queryKey: ['admin', 'categoria', variables.id] });
    },
  });
};

export const useCambiarEstadoCategoria = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, estado }: { id: number; estado: 'Activo' | 'Inactivo' }) =>
      cambiarEstadoCategoria(id, estado),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'categorias'] }),
  });
};
