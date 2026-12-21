import { useState, type ChangeEvent } from 'react';
import {
  HiCheckCircle,
  HiClock,
  HiExclamationCircle,
  HiShieldCheck,
  HiUpload,
} from 'react-icons/hi';
import Alert from '../../ui/Alert/Alert';
import Badge from '../../ui/Badge/Badge';
import Button from '../../ui/Button/Button';
import Input from '../../ui/Input/Input';
import Modal from '../../ui/Modal/Modal';
import {
  useAprobarFicha,
  usePublicarBorrador,
} from '../../../hooks/admin/useImportador';
import type {
  Borrador,
  PrecioPresentacionPublicacionBody,
  ProposalQuality,
} from '../../../types/importador.types';
import { esErrorConflictoApi, mensajeErrorApi } from '../../../utils/apiError';
import { precioPositivoValido } from '../../../utils/precio';
import {
  clasificarPresentacion,
  obtenerPrecioUnitarioEquivalente,
} from '../../../utils/presentacionVenta';

const CALIDAD_LABEL: Record<ProposalQuality, string> = {
  inferred: 'Inferido',
  suggested: 'Sugerido',
  accepted: 'Aceptado',
  edited: 'Editado',
  rejected: 'Rechazado',
};

const CALIDAD_BADGE: Record<ProposalQuality, string> = {
  inferred: 'warning',
  suggested: 'gray',
  accepted: 'success',
  edited: 'primary',
  rejected: 'danger',
};

const PREPARACION_LABEL: Record<string, string> = {
  draft: 'Borrador en edición',
  ready_for_approval: 'Lista para aprobar',
  approved: 'Aprobada',
  outdated: 'Aprobación desactualizada',
};

const APROBACION_LABEL: Record<string, string> = {
  not_approved: 'Sin aprobar',
  approved: 'Aprobada',
  outdated: 'Desactualizada',
};

const ORIGEN_LABEL: Record<string, string> = {
  user_input: 'Usuario',
  image_analysis: 'Foto',
  catalog: 'Catálogo',
  agent_inference: 'Inferencia IA',
};

const formatoFecha = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short' });
};

const cortoFingerprint = (value: string | null): string =>
  value ? `${value.slice(0, 18)}…${value.slice(-10)}` : '—';

export default function EstadoFichaPanel({ draft }: { draft: Borrador }) {
  const state = draft.fichaState;
  const aprobar = useAprobarFicha();
  const publicar = usePublicarBorrador();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [publishError, setPublishError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{
    message: string;
    revision: number;
    approvalStatus: string;
  } | null>(null);

  if (!state) {
    return (
      <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 text-xs text-gray-400">
        El estado de la ficha se calculará en el backend cuando la propuesta esté disponible.
      </section>
    );
  }

  const approval = state.approval;
  const visibleSuccess =
    success &&
    draft.revision === success.revision &&
    approval.status === success.approvalStatus
      ? success
      : null;
  const completeness = state.completeness;
  const quality = state.quality;
  const snapshots = [...(draft.approvedSnapshots ?? [])].sort(
    (a, b) => b.version - a.version,
  );
  const currentSnapshotId =
    approval.status === 'approved' ? approval.snapshotId : null;
  const qualityItems = quality.items.filter(
    (item) => item.quality === 'inferred' || item.quality === 'suggested',
  );
  const proposal = draft.structuredProposal;
  const activePresentations = (proposal?.presentations ?? []).filter(
    (presentation) => presentation.status !== 'rejected',
  );
  const publishedProductId =
    typeof draft.publishedProductId === 'number' && draft.publishedProductId > 0
      ? draft.publishedProductId
      : null;
  const canPublish =
    approval.status === 'approved' &&
    completeness.status === 'complete' &&
    completeness.blockers.length === 0 &&
    activePresentations.length > 0 &&
    publishedProductId === null;

  const presentationSaleType = (
    presentation: (typeof activePresentations)[number],
  ) =>
    clasificarPresentacion({
      unidadesReferencia: presentation.unitsReference ?? 0,
      salto: presentation.step ?? 0,
      minimo: presentation.minimum ?? 0,
    });

  const presentationPriceLabel = (
    presentation: (typeof activePresentations)[number],
  ): string => {
    const type = presentationSaleType(presentation);
    if (type === 'PACK') {
      return `Precio por paquete de ${presentation.unitsReference ?? '?'} unidades (Bs)`;
    }
    if (type === 'TIER') {
      return `Precio por unidad (Bs) · desde ${presentation.minimum ?? '?'} unidades`;
    }
    return 'Precio por unidad (Bs)';
  };

  const presentationPriceHelp = (
    presentation: (typeof activePresentations)[number],
  ): string => {
    const raw = (prices[presentation.id] ?? '').trim();
    if (!raw || !precioPositivoValido(raw)) {
      return 'Ingresa un precio positivo con hasta 4 decimales.';
    }
    if (presentationSaleType(presentation) === 'PACK') {
      const converted = obtenerPrecioUnitarioEquivalente(
        raw,
        presentation.unitsReference ?? 0,
      );
      return converted.ok
        ? `Se guardará Bs. ${raw} por paquete (referencia Bs. ${converted.precioUnitario} por unidad).`
        : converted.motivo;
    }
    return `Se guardará Bs. ${raw} por unidad.`;
  };

  const confirmarAprobacion = () => {
    setError(null);
    setSuccess(null);
    aprobar.mutate(
      {
        id: draft.id,
        body: {
          expectedFingerprint: approval.currentFingerprint,
          expectedRevision: draft.revision,
        },
      },
      {
        onSuccess: (updatedDraft) => {
          setConfirmOpen(false);
          setSuccess({
            message: 'Ficha aprobada y snapshot guardado por el backend.',
            revision: updatedDraft.revision,
            approvalStatus: updatedDraft.fichaState?.approval.status ?? 'approved',
          });
        },
        onError: (mutationError) => {
          setConfirmOpen(false);
          const detalle = mensajeErrorApi(mutationError, 'No se pudo aprobar la ficha.');
          setError(
            esErrorConflictoApi(mutationError)
              ? `${detalle} La ficha se recargó con el estado más reciente; revisa los cambios antes de volver a aprobar.`
              : detalle,
          );
        },
      },
    );
  };

  const abrirPublicacion = () => {
    setPublishError(null);
    setPrices({});
    setPublishOpen(true);
  };

  const confirmarPublicacion = () => {
    setPublishError(null);
    const items: PrecioPresentacionPublicacionBody[] = [];
    for (const presentation of activePresentations) {
      const raw = (prices[presentation.id] ?? '').trim();
      if (!precioPositivoValido(raw)) {
        setPublishError(`Ingresa un precio positivo válido para "${presentation.name}".`);
        return;
      }
      if (presentationSaleType(presentation) === 'PACK') {
        const converted = obtenerPrecioUnitarioEquivalente(
          raw,
          presentation.unitsReference ?? 0,
        );
        if (!converted.ok) {
          setPublishError(converted.motivo);
          return;
        }
      }
      items.push({
        presentacionId: presentation.id,
        precioComercial: raw,
      });
    }
    publicar.mutate(
      {
        id: draft.id,
        body: {
          confirmar: true,
          expectedFingerprint: approval.currentFingerprint,
          expectedRevision: draft.revision,
          preciosPresentacion: items,
        },
      },
      {
        onSuccess: () => {
          setPublishOpen(false);
          setPrices({});
        },
        onError: (mutationError) => {
          setPublishError(
            mensajeErrorApi(mutationError, 'No se pudo publicar el producto en el catálogo.'),
          );
        },
      },
    );
  };

  return (
    <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HiShieldCheck className="h-5 w-5 text-primary-light" />
          <h3 className="text-sm font-semibold text-gray-100">Estado de la ficha</h3>
        </div>
        <Badge
          variant={
            state.preparation.status === 'approved'
              ? 'success'
              : state.preparation.status === 'outdated'
                ? 'danger'
                : state.preparation.status === 'ready_for_approval'
                  ? 'info'
                  : 'gray'
          }
          size="sm"
        >
          {PREPARACION_LABEL[state.preparation.status] ?? state.preparation.status}
        </Badge>
      </div>

      {error ? (
        <Alert type="danger" className="mb-3" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      ) : null}
      {visibleSuccess ? (
        <Alert type="success" className="mb-3" onDismiss={() => setSuccess(null)}>
          {visibleSuccess.message}
        </Alert>
      ) : null}
      {approval.status === 'outdated' ? (
        <Alert type="warning" className="mb-3">
          La ficha cambió después de su última aprobación. La aprobación anterior está
          desactualizada y se requiere una nueva aprobación explícita.
        </Alert>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-md border border-gray-700 bg-gray-900 p-2.5">
          <p className="text-[11px] uppercase tracking-wide text-gray-400">Completitud</p>
          <div className="mt-1 flex items-center gap-2">
            {completeness.status === 'complete' ? (
              <HiCheckCircle className="h-4 w-4 text-emerald-300" />
            ) : (
              <HiExclamationCircle className="h-4 w-4 text-amber-300" />
            )}
            <span className="text-sm font-semibold text-gray-100">
              {completeness.status === 'complete' ? 'Completa' : 'Incompleta'}
            </span>
          </div>
        </div>
        <div className="rounded-md border border-gray-700 bg-gray-900 p-2.5">
          <p className="text-[11px] uppercase tracking-wide text-gray-400">Calidad de información</p>
          <div className="mt-1 flex flex-wrap gap-1 text-[11px]">
            {(['inferred', 'suggested', 'accepted', 'edited', 'rejected'] as const).map(
              (key) => (
                <span
                  key={key}
                  className="rounded-full border border-gray-600 bg-gray-800 px-2 py-0.5 text-gray-200"
                >
                  {CALIDAD_LABEL[key]}: {quality.counts[key]}
                </span>
              ),
            )}
          </div>
        </div>
        <div className="rounded-md border border-gray-700 bg-gray-900 p-2.5">
          <p className="text-[11px] uppercase tracking-wide text-gray-400">Aprobación</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge
              variant={
                approval.status === 'approved'
                  ? 'success'
                  : approval.status === 'outdated'
                    ? 'danger'
                    : 'gray'
              }
              size="sm"
            >
              {APROBACION_LABEL[approval.status] ?? approval.status}
            </Badge>
            {approval.blockingReasons.length > 0 ? (
              <span className="text-[11px] text-amber-300">
                {approval.blockingReasons.length} bloqueo(s)
              </span>
            ) : null}
          </div>
          <p className="mt-1 truncate font-mono text-[11px] text-gray-400" title={approval.currentFingerprint ?? undefined}>
            {cortoFingerprint(approval.currentFingerprint)}
          </p>
        </div>
      </div>

      {completeness.missing.length > 0 || completeness.blockers.length > 0 ? (
        <div className="mt-3 rounded-md border border-amber-700/40 bg-amber-950/20 p-3 text-xs text-amber-100">
          <p className="font-medium">Falta o bloquea la aprobación:</p>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {[...new Set([...completeness.missing, ...completeness.blockers])].map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {qualityItems.length > 0 ? (
        <div className="mt-3">
          <p className="text-xs font-medium text-gray-300">
            Valores inferidos o sugeridos visibles ({qualityItems.length})
          </p>
          <ul className="mt-1 space-y-1 text-xs text-gray-300">
            {qualityItems.slice(0, 12).map((item) => (
              <li key={item.key} className="flex flex-wrap items-center gap-2">
                <Badge variant={CALIDAD_BADGE[item.quality]} size="sm">
                  {CALIDAD_LABEL[item.quality]}
                </Badge>
                <span className="font-medium text-gray-200">{item.label}</span>
                <span className="text-gray-500">
                  {item.section}
                  {item.source
                    ? ` · origen: ${ORIGEN_LABEL[item.source] ?? item.source}`
                    : ''}
                </span>
              </li>
            ))}
          </ul>
          {qualityItems.length > 12 ? (
            <p className="mt-1 text-[11px] text-gray-500">
              Y {qualityItems.length - 12} valor(es) más.
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {approval.status === 'approved' ? (
          <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
            <HiCheckCircle className="h-4 w-4" />
            Aprobada por {approval.approvedBy?.email ?? 'ADMIN'}
            {approval.approvedAt ? ` el ${formatoFecha(approval.approvedAt)}` : ''}
          </span>
        ) : (
          <Button
            icon={HiShieldCheck}
            variant="success"
            onClick={() => setConfirmOpen(true)}
            disabled={!approval.canApprove || aprobar.isPending}
          >
            {approval.status === 'outdated' ? 'Aprobar nueva versión' : 'Aprobar ficha'}
          </Button>
        )}
        {approval.status !== 'approved' && !approval.canApprove ? (
          <span className="text-xs text-gray-400">
            Corrige los faltantes y confirma los campos críticos antes de aprobar.
          </span>
        ) : null}
      </div>

      <div className="mt-4 border-t border-gray-700 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            icon={HiUpload}
            variant="primary"
            onClick={abrirPublicacion}
            disabled={!canPublish || publicar.isPending}
          >
            Publicar producto
          </Button>
          {publishedProductId ? (
            <span className="text-xs text-emerald-300">
              Producto publicado en el catálogo como #{publishedProductId}.
            </span>
          ) : approval.status !== 'approved' ? (
            <span className="text-xs text-gray-400">
              Aprueba la ficha para habilitar la publicación en el catálogo.
            </span>
          ) : completeness.status !== 'complete' ? (
            <span className="text-xs text-amber-300">
              Corrige los faltantes de la ficha antes de publicar.
            </span>
          ) : activePresentations.length === 0 ? (
            <span className="text-xs text-amber-300">
              Agrega al menos una presentación activa antes de publicar.
            </span>
          ) : null}
        </div>
        {publishedProductId ? (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-emerald-700/40 bg-emerald-950/20 p-2 text-xs text-emerald-200">
            <HiCheckCircle className="h-4 w-4" />
            <span>
              Creado y activado en el catálogo real como producto #{publishedProductId}.
            </span>
            <a
              href={`/admin/productos/${publishedProductId}`}
              className="font-semibold text-primary-light underline hover:text-primary"
            >
              Abrir producto
            </a>
          </div>
        ) : (
          <p className="mt-2 text-[11px] text-gray-500">
            La publicación se hace mediante el endpoint del backend; el frontend nunca
            escribe directamente en Neon.
          </p>
        )}
      </div>

      {snapshots.length > 0 ? (
        <div className="mt-4 border-t border-gray-700 pt-3">
          <p className="flex items-center gap-1 text-xs font-medium text-gray-300">
            <HiClock className="h-4 w-4" /> Historial de snapshots aprobados ({snapshots.length})
          </p>
          <ul className="mt-2 space-y-1 text-xs text-gray-300">
            {snapshots.map((snapshot) => (
              <li
                key={snapshot.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-gray-700 bg-gray-900 px-2 py-1.5"
              >
                <span className="font-medium text-gray-100">
                  v{snapshot.version} · {formatoFecha(snapshot.createdAt)} ·{' '}
                  {snapshot.approvedBy.email}
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-gray-400">
                    {cortoFingerprint(snapshot.fingerprint)}
                  </span>
                  {snapshot.id === currentSnapshotId ? (
                    <Badge variant="success" size="sm">
                      Vigente
                    </Badge>
                  ) : (
                    <Badge variant="gray" size="sm">
                      Histórico
                    </Badge>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <Modal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Aprobar ficha de producto"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="gray"
              onClick={() => setConfirmOpen(false)}
              disabled={aprobar.isPending}
            >
              Cancelar
            </Button>
            <Button
              variant="success"
              icon={HiShieldCheck}
              onClick={confirmarAprobacion}
              loading={aprobar.isPending}
            >
              Confirmar aprobación
            </Button>
          </div>
        }
      >
        <div className="space-y-2 text-sm text-gray-300">
          <p>
            La aprobación guarda un snapshot versionado e inmutable de esta ficha en el
            backend local. No se escribe nada en el catálogo ni en Neon.
          </p>
          <p className="rounded bg-gray-900 p-2 font-mono text-xs text-gray-200 break-all">
            {approval.currentFingerprint}
          </p>
          <p className="text-xs text-gray-500">
            Si la ficha cambia después, la aprobación pasará a desactualizada y requerirá
            una nueva aprobación.
          </p>
        </div>
      </Modal>

      <Modal
        isOpen={publishOpen}
        onClose={() => setPublishOpen(false)}
        title="Publicar producto en el catálogo"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="gray"
              onClick={() => setPublishOpen(false)}
              disabled={publicar.isPending}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              icon={HiUpload}
              onClick={confirmarPublicacion}
              loading={publicar.isPending}
              disabled={!canPublish || publicar.isPending}
            >
              Publicar producto
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-sm text-gray-300">
          <p>
            Se creará el producto en el <strong>catálogo real</strong> mediante el endpoint
            del backend, en estado <strong>Activo</strong>, con la categoría, atributos,
            variantes y presentaciones de esta ficha aprobada.
          </p>
          <p className="rounded-md border border-amber-700/40 bg-amber-950/20 p-2 text-xs text-amber-100">
            El stock inicial será 0; podrás cargarlo después desde Inventario. No se
            inventan precios: ingresa el precio de venta de cada presentación.
          </p>
          {publishError ? (
            <Alert type="danger" onDismiss={() => setPublishError(null)}>
              {publishError}
            </Alert>
          ) : null}
          <p className="rounded bg-gray-900 p-2 font-mono text-xs text-gray-200 break-all">
            Ficha aprobada: {cortoFingerprint(approval.currentFingerprint)}
          </p>
          <div className="space-y-3">
            {activePresentations.map((presentation) => (
              <div
                key={presentation.id}
                className="rounded-md border border-gray-700 bg-gray-900 p-3"
              >
                <p className="text-sm font-semibold text-gray-100">{presentation.name}</p>
                <p className="mt-0.5 text-xs text-gray-400">
                  Unidades de referencia: {presentation.unitsReference ?? '?'} · mínimo{' '}
                  {presentation.minimum ?? '?'} · salto {presentation.step ?? '?'}
                  {presentation.principal ? ' · principal' : ''}
                </p>
                <div className="mt-2">
                  <Input
                    label={presentationPriceLabel(presentation)}
                    value={prices[presentation.id] ?? ''}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      setPrices((prev) => ({
                        ...prev,
                        [presentation.id]: event.target.value,
                      }))
                    }
                    placeholder="Ej.: 50.00"
                    inputMode="decimal"
                    maxLength={20}
                    helperText={presentationPriceHelp(presentation)}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500">
            Al confirmar se escribirá en la base de datos del catálogo. Esta operación no
            se puede deshacer automáticamente.
          </p>
        </div>
      </Modal>
    </section>
  );
}
