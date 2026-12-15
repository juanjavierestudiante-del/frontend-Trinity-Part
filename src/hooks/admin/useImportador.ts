import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarAtributoPropuesta,
  actualizarBorrador,
  actualizarPresentacionPropuesta,
  actualizarProductoPropuesta,
  actualizarVariantePropuesta,
  cancelarOperacion,
  crearBorrador,
  crearSesion,
  crearVariantePropuesta,
  detenerOpenCode,
  eliminarAdjunto,
  eliminarBorrador,
  enviarMensaje,
  generarPropuesta,
  iniciarOpenCode,
  listarBorradores,
  obtenerBorrador,
  obtenerEstadoOpenCode,
  reiniciarOpenCode,
  reintentarPropuesta,
  subirAdjunto,
} from '../../services/admin/importador.api';
import type {
  ActualizarAtributoPropuestaBody,
  ActualizarBorradorBody,
  ActualizarPresentacionPropuestaBody,
  ActualizarProductoPropuestaBody,
  ActualizarVariantePropuestaBody,
  CrearBorradorBody,
  CrearVariantePropuestaBody,
  EnviarMensajeBody,
} from '../../types/importador.types';

const keys = {
  status: ['admin', 'importador', 'status'] as const,
  list: ['admin', 'importador', 'drafts'] as const,
  draft: (id: string) => ['admin', 'importador', 'draft', id] as const,
};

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
    mutationFn: ({ id, attachmentIds }: { id: string; attachmentIds?: string[] }) =>
      generarPropuesta(id, attachmentIds),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: keys.draft(variables.id) });
      qc.invalidateQueries({ queryKey: keys.list });
    },
  });
};

export const useReintentarPropuesta = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, attachmentIds }: { id: string; attachmentIds?: string[] }) =>
      reintentarPropuesta(id, attachmentIds),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: keys.draft(variables.id) });
      qc.invalidateQueries({ queryKey: keys.list });
    },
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
