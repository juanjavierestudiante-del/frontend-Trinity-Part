import adminApi from '../axios.admin';
import type {
  ActualizarAtributoPropuestaBody,
  ActualizarBorradorBody,
  ActualizarCategoriaPropuestaBody,
  ActualizarEjeVariantePropuestaBody,
  ActualizarPresentacionPropuestaBody,
  ActualizarProductoPropuestaBody,
  ActualizarVariantePropuestaBody,
  AprobarFichaBody,
  AtributoCatalogoOpcion,
  CategoriaHojaOpcion,
  CrearAtributoPropuestaBody,
  CrearPresentacionPropuestaBody,
  Borrador,
  BorradorResumen,
  CrearBorradorBody,
  CrearVariantePropuestaBody,
  EnviarMensajeBody,
  FichaSnapshot,
  OpenCodeStatus,
  ProductoOpcionImportador,
  PublicarProductoBody,
  PublicarProductoRespuesta,
  RunBorrador,
  SolicitarPropuestaBody,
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

export const listarProductosImportador = async (
  search?: string,
): Promise<ProductoOpcionImportador[]> => {
  const { data } = await adminApi.get<{ data: ProductoOpcionImportador[] }>(
    `${base}/products`,
    {
      params: {
        ...(search?.trim() ? { search: search.trim() } : {}),
        limit: 20,
      },
    },
  );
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
  body: SolicitarPropuestaBody = {},
): Promise<{ runId: string }> => {
  const { data } = await adminApi.post<{ data: { runId: string } }>(
    `${base}/drafts/${id}/proposals/generate`,
    body,
  );
  return data.data;
};

export const reintentarPropuesta = async (
  id: string,
  body: SolicitarPropuestaBody = {},
): Promise<{ runId: string }> => {
  const { data } = await adminApi.post<{ data: { runId: string } }>(
    `${base}/drafts/${id}/proposals/retry`,
    body,
  );
  return data.data;
};

export const actualizarEjeVariantePropuesta = async (
  id: string,
  body: ActualizarEjeVariantePropuestaBody,
): Promise<Borrador> => {
  const { data } = await adminApi.patch<{ data: Borrador }>(
    `${base}/drafts/${id}/proposals/variant-axis`,
    body,
  );
  return data.data;
};

export const aprobarFicha = async (
  id: string,
  body: AprobarFichaBody = {},
): Promise<Borrador> => {
  const { data } = await adminApi.post<{ data: Borrador }>(
    `${base}/drafts/${id}/approve`,
    body,
  );
  return data.data;
};

export const listarSnapshotsFicha = async (id: string): Promise<FichaSnapshot[]> => {
  const { data } = await adminApi.get<{ data: FichaSnapshot[] }>(
    `${base}/drafts/${id}/snapshots`,
  );
  return data.data;
};

export const obtenerSnapshotFicha = async (
  id: string,
  snapshotId: string,
): Promise<FichaSnapshot> => {
  const { data } = await adminApi.get<{ data: FichaSnapshot }>(
    `${base}/drafts/${id}/snapshots/${snapshotId}`,
  );
  return data.data;
};

export const publicarBorrador = async (
  id: string,
  body: PublicarProductoBody,
): Promise<PublicarProductoRespuesta> => {
  const { data } = await adminApi.post<{ data: PublicarProductoRespuesta }>(
    `${base}/drafts/${id}/publish`,
    body,
  );
  return data.data;
};

export const listarCategoriasImportador = async (): Promise<CategoriaHojaOpcion[]> => {
  const { data } = await adminApi.get<{ data: CategoriaHojaOpcion[] }>(`${base}/categories`);
  return data.data;
};

export const listarAtributosImportador = async (): Promise<AtributoCatalogoOpcion[]> => {
  const { data } = await adminApi.get<{ data: AtributoCatalogoOpcion[] }>(`${base}/attributes`);
  return data.data;
};

export const crearAtributoPropuesta = async (
  id: string,
  body: CrearAtributoPropuestaBody,
): Promise<Borrador> => {
  const { data } = await adminApi.post<{ data: Borrador }>(
    `${base}/drafts/${id}/proposals/attributes`,
    body,
  );
  return data.data;
};

export const actualizarCategoriaPropuesta = async (
  id: string,
  body: ActualizarCategoriaPropuestaBody,
): Promise<Borrador> => {
  const { data } = await adminApi.patch<{ data: Borrador }>(
    `${base}/drafts/${id}/proposals/category`,
    body,
  );
  return data.data;
};

export const crearPresentacionPropuesta = async (
  id: string,
  body: CrearPresentacionPropuestaBody,
): Promise<Borrador> => {
  const { data } = await adminApi.post<{ data: Borrador }>(
    `${base}/drafts/${id}/proposals/presentations`,
    body,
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
