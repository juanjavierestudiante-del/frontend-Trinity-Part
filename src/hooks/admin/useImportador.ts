import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarAtributoPropuesta,
  actualizarBorrador,
  actualizarCategoriaPropuesta,
  actualizarEjeVariantePropuesta,
  actualizarPresentacionPropuesta,
  actualizarProductoPropuesta,
  actualizarVariantePropuesta,
  aprobarFicha,
  cancelarOperacion,
  crearAtributoPropuesta,
  crearBorrador,
  crearPresentacionPropuesta,
  crearSesion,
  crearVariantePropuesta,
  detenerOpenCode,
  eliminarAdjunto,
  eliminarBorrador,
  enviarMensaje,
  generarPropuesta,
  iniciarOpenCode,
  listarAtributosImportador,
  listarBorradores,
  listarCategoriasImportador,
  listarProductosImportador,
  obtenerBorrador,
  obtenerEstadoOpenCode,
  publicarBorrador,
  reiniciarOpenCode,
  reintentarPropuesta,
  subirAdjunto,
} from '../../services/admin/importador.api';
import type {
  ActualizarAtributoPropuestaBody,
  ActualizarBorradorBody,
  ActualizarCategoriaPropuestaBody,
  ActualizarEjeVariantePropuestaBody,
  ActualizarPresentacionPropuestaBody,
  ActualizarProductoPropuestaBody,
  ActualizarVariantePropuestaBody,
  AprobarFichaBody,
  CrearAtributoPropuestaBody,
  CrearBorradorBody,
  CrearPresentacionPropuestaBody,
  CrearVariantePropuestaBody,
  EnviarMensajeBody,
  PublicarProductoBody,
  SolicitarPropuestaBody,
} from '../../types/importador.types';

const keys = {
  status: ['admin', 'importador', 'status'] as const,
  list: ['admin', 'importador', 'drafts'] as const,
  categories: ['admin', 'importador', 'categories'] as const,
  attributes: ['admin', 'importador', 'attributes'] as const,
  products: (search: string) => ['admin', 'importador', 'products', search] as const,
  draft: (id: string) => ['admin', 'importador', 'draft', id] as const,
};

const invalidateDraftOnError = (
  qc: ReturnType<typeof useQueryClient>,
  draftId: string | undefined,
) => {
  if (!draftId) return;
  void qc.invalidateQueries({ queryKey: keys.draft(draftId) });
  void qc.invalidateQueries({ queryKey: keys.list });
};

export const useCategoriasImportador = () =>
  useQuery({
    queryKey: keys.categories,
    queryFn: listarCategoriasImportador,
    staleTime: 60_000,
    retry: 1,
  });

export const useAtributosImportador = () =>
  useQuery({
    queryKey: keys.attributes,
    queryFn: listarAtributosImportador,
    staleTime: 0,
    retry: 1,
  });

export const useProductosImportador = (search: string) =>
  useQuery({
    queryKey: keys.products(search.trim()),
    queryFn: () => listarProductosImportador(search),
    staleTime: 15_000,
    retry: 1,
  });

export const useOpenCodeStatus = () =>
  useQuery({
    queryKey: keys.status,
    queryFn: obtenerEstadoOpenCode,
    refetchInterval: 5000,
    retry: 1,
  });

export const useBorradores = () =>
  useQuery({
    queryKey: keys.list,
    queryFn: listarBorradores,
    refetchInterval: 8000,
    retry: 1,
  });

export const useBorrador = (id: string | null) =>
  useQuery({
    queryKey: id ? keys.draft(id) : ['admin', 'importador', 'draft', 'none'],
    queryFn: () => obtenerBorrador(id as string),
    enabled: Boolean(id),
    refetchInterval: (query) => (query.state.data?.status === 'thinking' ? 1000 : false),
    retry: 1,
  });

export const useCrearBorrador = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CrearBorradorBody) => crearBorrador(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.list }),
  });
};

export const useActualizarBorrador = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ActualizarBorradorBody }) =>
      actualizarBorrador(id, body),
    onSuccess: (draft) => {
      qc.setQueryData(keys.draft(draft.id), draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useEliminarBorrador = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => eliminarBorrador(id),
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: keys.draft(id) });
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useSubirAdjunto = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => subirAdjunto(id, file),
    onSuccess: (draft) => {
      qc.setQueryData(keys.draft(draft.id), draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useEliminarAdjunto = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, attachmentId }: { id: string; attachmentId: string }) =>
      eliminarAdjunto(id, attachmentId),
    onSuccess: (draft) => {
      qc.setQueryData(keys.draft(draft.id), draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useCrearSesion = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crearSesion(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: keys.draft(id) });
    },
  });
};

export const useEnviarMensaje = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: EnviarMensajeBody }) =>
      enviarMensaje(id, body),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: keys.draft(variables.id) });
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useCancelarOperacion = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cancelarOperacion(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: keys.draft(id) });
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useGenerarPropuesta = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body?: SolicitarPropuestaBody }) =>
      generarPropuesta(id, body),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: keys.draft(variables.id) });
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useReintentarPropuesta = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body?: SolicitarPropuestaBody }) =>
      reintentarPropuesta(id, body),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: keys.draft(variables.id) });
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useActualizarEjeVariantePropuesta = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: ActualizarEjeVariantePropuestaBody;
    }) => actualizarEjeVariantePropuesta(id, body),
    onSuccess: (draft) => {
      qc.setQueryData(keys.draft(draft.id), draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useAprobarFicha = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body?: AprobarFichaBody }) =>
      aprobarFicha(id, body),
    onSuccess: (draft) => {
      qc.setQueryData(keys.draft(draft.id), draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
    onError: (_error, variables) => invalidateDraftOnError(qc, variables.id),
  });
};

export const usePublicarBorrador = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: PublicarProductoBody }) =>
      publicarBorrador(id, body),
    onSuccess: (result) => {
      qc.setQueryData(keys.draft(result.draft.id), result.draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
    onError: (_error, variables) => invalidateDraftOnError(qc, variables.id),
  });
};

export const useCrearAtributoPropuesta = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CrearAtributoPropuestaBody }) =>
      crearAtributoPropuesta(id, body),
    onSuccess: (draft) => {
      qc.setQueryData(keys.draft(draft.id), draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
    onError: (_error, variables) => invalidateDraftOnError(qc, variables.id),
  });
};

export const useActualizarCategoriaPropuesta = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: ActualizarCategoriaPropuestaBody;
    }) => actualizarCategoriaPropuesta(id, body),
    onSuccess: (draft) => {
      qc.setQueryData(keys.draft(draft.id), draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
    onError: (_error, variables) => invalidateDraftOnError(qc, variables.id),
  });
};

export const useActualizarProductoPropuesta = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ActualizarProductoPropuestaBody }) =>
      actualizarProductoPropuesta(id, body),
    onSuccess: (draft) => {
      qc.setQueryData(keys.draft(draft.id), draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useActualizarAtributoPropuesta = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      attributeId,
      body,
    }: {
      id: string;
      attributeId: string;
      body: ActualizarAtributoPropuestaBody;
    }) => actualizarAtributoPropuesta(id, attributeId, body),
    onSuccess: (draft) => {
      qc.setQueryData(keys.draft(draft.id), draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useActualizarVariantePropuesta = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      variantId,
      body,
    }: {
      id: string;
      variantId: string;
      body: ActualizarVariantePropuestaBody;
    }) => actualizarVariantePropuesta(id, variantId, body),
    onSuccess: (draft) => {
      qc.setQueryData(keys.draft(draft.id), draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useCrearVariantePropuesta = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CrearVariantePropuestaBody }) =>
      crearVariantePropuesta(id, body),
    onSuccess: (draft) => {
      qc.setQueryData(keys.draft(draft.id), draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useActualizarPresentacionPropuesta = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      presentationId,
      body,
    }: {
      id: string;
      presentationId: string;
      body: ActualizarPresentacionPropuestaBody;
    }) => actualizarPresentacionPropuesta(id, presentationId, body),
    onSuccess: (draft) => {
      qc.setQueryData(keys.draft(draft.id), draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
    onError: (_error, variables) => invalidateDraftOnError(qc, variables.id),
  });
};

export const useCrearPresentacionPropuesta = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CrearPresentacionPropuestaBody }) =>
      crearPresentacionPropuesta(id, body),
    onSuccess: (draft) => {
      qc.setQueryData(keys.draft(draft.id), draft);
      qc.invalidateQueries({ queryKey: keys.list });
    },
    onError: (_error, variables) => invalidateDraftOnError(qc, variables.id),
  });
};

export const useIniciarOpenCode = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: iniciarOpenCode,
    onSuccess: (status) => qc.setQueryData(keys.status, status),
  });
};

export const useDetenerOpenCode = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: detenerOpenCode,
    onSuccess: (status) => qc.setQueryData(keys.status, status),
  });
};

export const useReiniciarOpenCode = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: reiniciarOpenCode,
    onSuccess: (status) => qc.setQueryData(keys.status, status),
  });
};
