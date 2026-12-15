import adminApi from '../axios.admin';
import type {
  ActualizarAtributoPropuestaBody,
  ActualizarBorradorBody,
  ActualizarPresentacionPropuestaBody,
  ActualizarProductoPropuestaBody,
  ActualizarVariantePropuestaBody,
  Borrador,
  BorradorResumen,
  CrearBorradorBody,
  CrearVariantePropuestaBody,
  EnviarMensajeBody,
  OpenCodeStatus,
  RunBorrador,
} from '../../types/importador.types';

const base = '/admin/importador';

export const obtenerEstadoOpenCode = async (): Promise<OpenCodeStatus> => {
  const { data } = await adminApi.get<{ data: OpenCodeStatus }>(`${base}/status`);
  return data.data;
};

export const iniciarOpenCode = async (): Promise<OpenCodeStatus> => {
  const { data } = await adminApi.post<{ data: OpenCodeStatus }>(`${base}/opencode/start`);
  return data.data;
};

export const detenerOpenCode = async (): Promise<OpenCodeStatus> => {
  const { data } = await adminApi.post<{ data: OpenCodeStatus }>(`${base}/opencode/stop`);
  return data.data;
};

export const reiniciarOpenCode = async (): Promise<OpenCodeStatus> => {
  const { data } = await adminApi.post<{ data: OpenCodeStatus }>(`${base}/opencode/restart`);
  return data.data;
};

export const listarBorradores = async (): Promise<BorradorResumen[]> => {
  const { data } = await adminApi.get<{ data: BorradorResumen[] }>(`${base}/drafts`);
  return data.data;
};

export const crearBorrador = async (body: CrearBorradorBody): Promise<Borrador> => {
  const { data } = await adminApi.post<{ data: Borrador }>(`${base}/drafts`, body);
  return data.data;
};

export const obtenerBorrador = async (id: string): Promise<Borrador> => {
  const { data } = await adminApi.get<{ data: Borrador }>(`${base}/drafts/${id}`);
  return data.data;
};

export const actualizarBorrador = async (
  id: string,
  body: ActualizarBorradorBody,
): Promise<Borrador> => {
  const { data } = await adminApi.patch<{ data: Borrador }>(`${base}/drafts/${id}`, body);
  return data.data;
};

export const eliminarBorrador = async (id: string): Promise<void> => {
  await adminApi.delete(`${base}/drafts/${id}`);
};

export const subirAdjunto = async (id: string, file: File): Promise<Borrador> => {
  const form = new FormData();
  form.append('file', file);
  const { data } = await adminApi.post<{ data: Borrador }>(
    `${base}/drafts/${id}/attachments`,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data.data;
};

export const eliminarAdjunto = async (id: string, attachmentId: string): Promise<Borrador> => {
  const { data } = await adminApi.delete<{ data: Borrador }>(
    `${base}/drafts/${id}/attachments/${attachmentId}`,
  );
  return data.data;
};

export const obtenerAdjuntoBlob = async (
  id: string,
  attachmentId: string,
): Promise<Blob> => {
  const { data } = await adminApi.get<Blob>(
    `${base}/drafts/${id}/attachments/${attachmentId}`,
    { responseType: 'blob' },
  );
  return data;
};

export const crearSesion = async (
  id: string,
): Promise<{ sessionId: string; rebuilt: boolean }> => {
  const { data } = await adminApi.post<{ data: { sessionId: string; rebuilt: boolean } }>(
    `${base}/drafts/${id}/session`,
  );
  return data.data;
};

export const enviarMensaje = async (
  id: string,
  body: EnviarMensajeBody,
): Promise<{ runId: string }> => {
  const { data } = await adminApi.post<{ data: { runId: string } }>(
    `${base}/drafts/${id}/messages`,
    body,
  );
  return data.data;
};

export const obtenerRun = async (id: string, runId: string): Promise<RunBorrador> => {
  const { data } = await adminApi.get<{ data: RunBorrador }>(
    `${base}/drafts/${id}/runs/${runId}`,
  );
  return data.data;
};

export const cancelarOperacion = async (id: string): Promise<{ status: string }> => {
  const { data } = await adminApi.post<{ data: { status: string } }>(
    `${base}/drafts/${id}/cancel`,
  );
  return data.data;
};

export const generarPropuesta = async (
  id: string,
  attachmentIds?: string[],
): Promise<{ runId: string }> => {
  const { data } = await adminApi.post<{ data: { runId: string } }>(
    `${base}/drafts/${id}/proposals/generate`,
    attachmentIds?.length ? { attachmentIds } : {},
  );
  return data.data;
};

export const reintentarPropuesta = async (
  id: string,
  attachmentIds?: string[],
): Promise<{ runId: string }> => {
  const { data } = await adminApi.post<{ data: { runId: string } }>(
    `${base}/drafts/${id}/proposals/retry`,
    attachmentIds?.length ? { attachmentIds } : {},
  );
  return data.data;
};

export const actualizarProductoPropuesta = async (
  id: string,
  body: ActualizarProductoPropuestaBody,
): Promise<Borrador> => {
  const { data } = await adminApi.patch<{ data: Borrador }>(
    `${base}/drafts/${id}/proposals/product`,
    body,
  );
  return data.data;
};

export const actualizarAtributoPropuesta = async (
  id: string,
  attributeId: string,
  body: ActualizarAtributoPropuestaBody,
): Promise<Borrador> => {
  const { data } = await adminApi.patch<{ data: Borrador }>(
    `${base}/drafts/${id}/proposals/attributes/${attributeId}`,
    body,
  );
  return data.data;
};

export const actualizarVariantePropuesta = async (
  id: string,
  variantId: string,
  body: ActualizarVariantePropuestaBody,
): Promise<Borrador> => {
  const { data } = await adminApi.patch<{ data: Borrador }>(
    `${base}/drafts/${id}/proposals/variants/${variantId}`,
    body,
  );
  return data.data;
};

export const crearVariantePropuesta = async (
  id: string,
  body: CrearVariantePropuestaBody,
): Promise<Borrador> => {
  const { data } = await adminApi.post<{ data: Borrador }>(
    `${base}/drafts/${id}/proposals/variants`,
    body,
  );
  return data.data;
};

export const actualizarPresentacionPropuesta = async (
  id: string,
  presentationId: string,
  body: ActualizarPresentacionPropuestaBody,
): Promise<Borrador> => {
  const { data } = await adminApi.patch<{ data: Borrador }>(
    `${base}/drafts/${id}/proposals/presentations/${presentationId}`,
    body,
  );
  return data.data;
};
