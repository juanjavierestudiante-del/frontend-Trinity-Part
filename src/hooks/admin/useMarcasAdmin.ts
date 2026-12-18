import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cambiarEstadoMarca,
  crearMarca,
  getMarcasAdmin,
  actualizarMarca,
  type EstadoMarca,
} from '../../services/admin/marca.api';

const invalidarMarcas = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({ queryKey: ['admin', 'marcas-admin'] });
  void qc.invalidateQueries({ queryKey: ['admin', 'marcas'] });
};

export const useMarcasAdmin = (page = 1, mostrarDesactivados = true) =>
  useQuery({
    queryKey: ['admin', 'marcas-admin', page, mostrarDesactivados],
    queryFn: () => getMarcasAdmin(page, 20, mostrarDesactivados),
    placeholderData: keepPreviousData,
  });

export const useCrearMarca = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (nombre: string) => crearMarca(nombre),
    onSuccess: () => invalidarMarcas(qc),
  });
};

export const useActualizarMarca = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ idMarca, nombre }: { idMarca: number; nombre: string }) =>
      actualizarMarca(idMarca, nombre),
    onSuccess: () => invalidarMarcas(qc),
  });
};

export const useCambiarEstadoMarca = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ idMarca, estado }: { idMarca: number; estado: EstadoMarca }) =>
      cambiarEstadoMarca(idMarca, estado),
    onSuccess: () => invalidarMarcas(qc),
  });
};
