import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarAtributoAdmin,
  cambiarEstadoAtributoAdmin,
  cambiarEstadoValorAtributoAdmin,
  crearAtributoAdmin,
  crearValorAtributoAdmin,
  getAtributosAdmin,
  getValoresAtributoAdmin,
  actualizarValorAtributoAdmin,
  type AtributoPayload,
  type EstadoGenerico,
  type ValorAtributoPayload,
} from '../../services/admin/atributoAdmin.api';

const invalidarAtributos = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({ queryKey: ['admin', 'atributos-admin'] });
};

const invalidarValores = (qc: ReturnType<typeof useQueryClient>, idAtributo: number) => {
  void qc.invalidateQueries({ queryKey: ['admin', 'atributos-admin', idAtributo, 'valores'] });
};

export const useAtributosAdmin = (page = 1, limit = 20, mostrarDesactivados = true) =>
  useQuery({
    queryKey: ['admin', 'atributos-admin', page, limit, mostrarDesactivados],
    queryFn: () => getAtributosAdmin(page, limit, mostrarDesactivados),
    placeholderData: keepPreviousData,
  });

export const useValoresAtributoAdmin = (
  idAtributo: number,
  page = 1,
  limit = 20,
  mostrarDesactivados = true,
) =>
  useQuery({
    queryKey: [
      'admin',
      'atributos-admin',
      idAtributo,
      'valores',
      page,
      limit,
      mostrarDesactivados,
    ],
    queryFn: () => getValoresAtributoAdmin(idAtributo, page, limit, mostrarDesactivados),
    enabled: idAtributo > 0,
    placeholderData: keepPreviousData,
  });

export const useCrearAtributoAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AtributoPayload) => crearAtributoAdmin(body),
    onSuccess: () => invalidarAtributos(qc),
  });
};

export const useActualizarAtributoAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ idAtributo, body }: { idAtributo: number; body: AtributoPayload }) =>
      actualizarAtributoAdmin(idAtributo, body),
    onSuccess: (_data, { idAtributo }) => {
      invalidarAtributos(qc);
      invalidarValores(qc, idAtributo);
    },
  });
};

export const useCambiarEstadoAtributoAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ idAtributo, estado }: { idAtributo: number; estado: EstadoGenerico }) =>
      cambiarEstadoAtributoAdmin(idAtributo, estado),
    onSuccess: () => invalidarAtributos(qc),
  });
};

export const useCrearValorAtributoAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ idAtributo, body }: { idAtributo: number; body: ValorAtributoPayload }) =>
      crearValorAtributoAdmin(idAtributo, body),
    onSuccess: (_data, { idAtributo }) => invalidarValores(qc, idAtributo),
  });
};

export const useActualizarValorAtributoAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      idAtributo,
      idValor,
      body,
    }: {
      idAtributo: number;
      idValor: number;
      body: ValorAtributoPayload;
    }) => actualizarValorAtributoAdmin(idAtributo, idValor, body),
    onSuccess: (_data, { idAtributo }) => invalidarValores(qc, idAtributo),
  });
};

export const useCambiarEstadoValorAtributoAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      idAtributo,
      idValor,
      estado,
    }: {
      idAtributo: number;
      idValor: number;
      estado: EstadoGenerico;
    }) => cambiarEstadoValorAtributoAdmin(idAtributo, idValor, estado),
    onSuccess: (_data, { idAtributo }) => invalidarValores(qc, idAtributo),
  });
};
