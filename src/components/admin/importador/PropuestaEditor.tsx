import { useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  HiCheck,
  HiExclamationCircle,
  HiLightBulb,
  HiPencil,
  HiPlus,
  HiQuestionMarkCircle,
  HiRefresh,
  HiSparkles,
  HiTrash,
  HiX,
} from 'react-icons/hi';
import Alert from '../../ui/Alert/Alert';
import Badge from '../../ui/Badge/Badge';
import Button from '../../ui/Button/Button';
import Input from '../../ui/Input/Input';
import Modal from '../../ui/Modal/Modal';
import Textarea from '../../ui/Textarea/Textarea';
import {
  useActualizarAtributoPropuesta,
  useActualizarCategoriaPropuesta,
  useActualizarEjeVariantePropuesta,
  useActualizarPresentacionPropuesta,
  useActualizarProductoPropuesta,
  useActualizarVariantePropuesta,
  useAtributosImportador,
  useCategoriasImportador,
  useCrearAtributoPropuesta,
  useCrearPresentacionPropuesta,
  useCrearVariantePropuesta,
  useGenerarPropuesta,
  useReintentarPropuesta,
} from '../../../hooks/admin/useImportador';
import type {
  AtributoCatalogoOpcion,
  Borrador,
  OpenCodeStatus,
  ProposalAttribute,
  ProposalConfidence,
  ProposalMergeStatus,
  ProposalPresentation,
  ProposalRegenerationScope,
  ProposalSource,
  ProposalStatus,
  ProposalValue,
  ProposalVariant,
  StructuredProposal,
} from '../../../types/importador.types';
import { mensajeErrorApi } from '../../../utils/apiError';
import EstadoFichaPanel from './EstadoFichaPanel';
import { validarSeleccionAtributo } from './atributoPropuesta.utils';
import {
  validarPresentacionPropuesta,
  type PresentacionPropuestaBody,
} from './presentacionPropuesta.utils';

const ESTADOS: Record<ProposalStatus, { label: string; variant: string }> = {
  proposed: { label: 'Sugerido', variant: 'gray' },
  accepted: { label: 'Aceptado', variant: 'success' },
  rejected: { label: 'Rechazado', variant: 'danger' },
  edited: { label: 'Editado', variant: 'primary' },
  needs_confirmation: { label: 'Por confirmar', variant: 'warning' },
};

const MERGE: Record<ProposalMergeStatus, { label: string; variant: string }> = {
  new: { label: 'Nuevo', variant: 'info' },
  updated: { label: 'Actualizado', variant: 'warning' },
  conflict: { label: 'Conflicto', variant: 'danger' },
  unchanged: { label: 'Sin cambios', variant: 'gray' },
};

const CONFIANZA: Record<ProposalConfidence, string> = {
  high: 'Alta',
  medium: 'Media',
  low: 'Baja',
  unknown: 'Desconocida',
};

const ORIGEN: Record<ProposalSource, string> = {
  user_input: 'Usuario',
  image_analysis: 'Foto',
  catalog: 'Catálogo',
  agent_inference: 'Inferencia',
};

const TIPOS: Array<{ value: ProposalAttribute['type']; label: string }> = [
  { value: 'TEXTO', label: 'Texto' },
  { value: 'NUMERO', label: 'Número' },
  { value: 'BOOLEANO', label: 'Booleano' },
  { value: 'unknown', label: 'Desconocido' },
];

const valorTexto = (value: ProposalValue): string => {
  if (value === null || value === '') return 'Sin confirmar';
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  return String(value);
};

const nombreEfectivoProducto = (proposal: StructuredProposal): string =>
  proposal.product.editedName ?? proposal.product.name ?? '';

const descripcionEfectivaProducto = (proposal: StructuredProposal): string =>
  proposal.product.editedShortDescription ?? proposal.product.shortDescription ?? '';

const nombreEfectivoAtributo = (attribute: ProposalAttribute): string =>
  attribute.editedName ?? attribute.name;

const valorEfectivoAtributo = (attribute: ProposalAttribute): ProposalValue =>
  attribute.editedValue !== null ? attribute.editedValue : attribute.value;

const nombreEfectivoVariante = (variant: ProposalVariant): string =>
  variant.editedName ?? variant.name;

const diffsEfectivosVariante = (variant: ProposalVariant) =>
  variant.editedDifferentiators ?? variant.differentiators;

function EstadoBadge({ status }: { status: ProposalStatus }) {
  const estado = ESTADOS[status];
  return (
    <Badge variant={estado.variant} size="sm">
      {estado.label}
    </Badge>
  );
}

function MergeBadge({ merge }: { merge: ProposalMergeStatus }) {
  if (merge === 'unchanged') return null;
  const item = MERGE[merge];
  return (
    <Badge variant={item.variant} size="sm">
      {item.label}
    </Badge>
  );
}

function AtributoModal({
  attribute,
  onClose,
  onSave,
  saving,
  error,
}: {
  attribute: ProposalAttribute;
  onClose: () => void;
  onSave: (body: { name: string; value: ProposalValue; type: ProposalAttribute['type'] }) => void;
  saving: boolean;
  error: string | null;
}) {
  const [name, setName] = useState(nombreEfectivoAtributo(attribute));
  const initialValue = attribute.editedValue !== null ? attribute.editedValue : attribute.value;
  const [value, setValue] = useState(initialValue === null ? '' : String(initialValue));
  const [type, setType] = useState<ProposalAttribute['type']>(attribute.type);

  const guardar = () => {
    let parsed: ProposalValue = value.trim() === '' ? null : value;
    if (type === 'NUMERO' && value.trim() !== '') {
      const number = Number(value.replace(',', '.'));
      parsed = Number.isFinite(number) ? number : value;
    }
    if (type === 'BOOLEANO' && value.trim() !== '') {
      parsed = ['true', 'si', 'sí', '1'].includes(value.trim().toLowerCase());
    }
    onSave({ name, value: parsed, type });
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Editar atributo propuesto"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="gray" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button icon={HiCheck} onClick={guardar} loading={saving} disabled={!name.trim()}>
            Guardar
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {error ? <Alert type="danger">{error}</Alert> : null}
        <Input
          label="Nombre del atributo"
          value={name}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setName(event.target.value)}
          maxLength={100}
        />
        <Input
          label="Valor"
          value={value}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
          helperText="Déjalo vacío si sigue sin confirmarse."
        />
        <div>
          <label htmlFor="tipo-atributo" className="mb-1 block text-sm font-medium text-gray-700">
            Tipo de dato
          </label>
          <select
            id="tipo-atributo"
            value={type}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              setType(event.target.value as ProposalAttribute['type'])
            }
            disabled={attribute.attributeExists}
            className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100"
          >
            {TIPOS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          {attribute.attributeExists ? (
            <p className="mt-1 text-xs text-gray-500">
              El tipo lo define el atributo existente en el catálogo.
            </p>
          ) : null}
        </div>
        <div className="rounded-md border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
          <p>
            Catálogo: {attribute.attributeExists ? 'atributo existente' : 'atributo nuevo'} ·{' '}
            {attribute.valueExists ? 'valor existente' : 'valor nuevo'}
          </p>
          <p className="mt-1">{attribute.reason}</p>
        </div>
      </div>
    </Modal>
  );
}

function AtributoManualModal({
  attributes,
  loading,
  onClose,
  onSave,
  saving,
  error,
}: {
  attributes: AtributoCatalogoOpcion[];
  loading: boolean;
  onClose: () => void;
  onSave: (body: { idAtributo: number; idValor: number; reason?: string }) => void;
  saving: boolean;
  error: string | null;
}) {
  const [idAtributo, setIdAtributo] = useState('');
  const [idValor, setIdValor] = useState('');
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const selectedAttribute = attributes.find(
    (item) => String(item.idAtributo) === idAtributo,
  );

  const guardar = () => {
    setLocalError(null);
    const result = validarSeleccionAtributo(attributes, idAtributo, idValor, reason);
    if (!result.ok) {
      setLocalError(result.error);
      return;
    }
    onSave(result.body);
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Agregar atributo manual"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="gray" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button icon={HiCheck} onClick={guardar} loading={saving} disabled={!idAtributo || !idValor}>
            Agregar atributo
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {localError || error ? <Alert type="danger">{localError ?? error}</Alert> : null}
        {loading ? (
          <p className="text-sm text-gray-400">Cargando atributos del catálogo…</p>
        ) : attributes.length === 0 ? (
          <p className="text-sm text-gray-400">
            No hay atributos activos disponibles en el catálogo.
          </p>
        ) : (
          <>
            <label className="block text-sm font-medium text-gray-300">
              Atributo del catálogo
              <select
                aria-label="Atributo del catálogo"
                value={idAtributo}
                onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                  setIdAtributo(event.target.value);
                  setIdValor('');
                }}
                className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-900 px-2 py-1.5 text-sm text-gray-100"
              >
                <option value="">Selecciona un atributo…</option>
                {attributes.map((attribute) => (
                  <option key={attribute.idAtributo} value={String(attribute.idAtributo)}>
                    {attribute.name}
                    {attribute.unit ? ` (${attribute.unit})` : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-gray-300">
              Valor del catálogo
              <select
                aria-label="Valor del catálogo"
                value={idValor}
                onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                  setIdValor(event.target.value)
                }
                disabled={!selectedAttribute}
                className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-900 px-2 py-1.5 text-sm text-gray-100 disabled:opacity-60"
              >
                <option value="">Selecciona un valor…</option>
                {(selectedAttribute?.values ?? []).map((value) => (
                  <option key={value.idValor} value={String(value.idValor)}>
                    {value.value}
                  </option>
                ))}
              </select>
            </label>
            <Textarea
              label="Justificación (opcional)"
              value={reason}
              onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setReason(event.target.value)}
              dark
              rows={2}
              maxLength={1000}
            />
            <p className="text-xs text-gray-500">
              El atributo y el valor provienen del catálogo existente; no se crea nada en el
              catálogo global.
            </p>
          </>
        )}
      </div>
    </Modal>
  );
}

function VarianteModal({
  mode,
  variant,
  ejeSugerido,
  onClose,
  onSave,
  saving,
  error,
}: {
  mode: 'edit' | 'create';
  variant: ProposalVariant | null;
  ejeSugerido: string | null;
  onClose: () => void;
  onSave: (body: {
    name: string;
    differentiators: Array<{ attribute: string; value: ProposalValue }>;
    reason?: string;
    order?: number;
  }) => void;
  saving: boolean;
  error: string | null;
}) {
  const [name, setName] = useState(variant ? nombreEfectivoVariante(variant) : '');
  const [reason, setReason] = useState(variant?.reason ?? '');
  const [order, setOrder] = useState(
    variant?.order === undefined ? '' : String(variant.order),
  );
  const [diffs, setDiffs] = useState<Array<{ attribute: string; value: string }>>(
    variant
      ? diffsEfectivosVariante(variant).map((diff) => ({
          attribute: diff.attribute,
          value: diff.value === null ? '' : String(diff.value),
        }))
      : [{ attribute: ejeSugerido ?? '', value: '' }],
  );

  const actualizar = (index: number, campo: 'attribute' | 'value', value: string) => {
    setDiffs((prev) =>
      prev.map((item, itemIndex) => (itemIndex === index ? { ...item, [campo]: value } : item)),
    );
  };

  const guardar = () => {
    const parsedOrder = order.trim() === '' ? undefined : Number(order);
    onSave({
      name,
      reason,
      ...(parsedOrder !== undefined && Number.isInteger(parsedOrder) && parsedOrder >= 1
        ? { order: parsedOrder }
        : {}),
      differentiators: diffs
        .filter((diff) => diff.attribute.trim())
        .map((diff) => ({
          attribute: diff.attribute.trim(),
          value: diff.value.trim() === '' ? null : diff.value,
        })),
    });
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={mode === 'create' ? 'Agregar variante manual' : 'Editar variante propuesta'}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="gray" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button
            icon={HiCheck}
            onClick={guardar}
            loading={saving}
            disabled={!name.trim() || diffs.every((diff) => !diff.attribute.trim())}
          >
            Guardar
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {error ? <Alert type="danger">{error}</Alert> : null}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              label="Nombre de la variante"
              value={name}
              onChange={(event: ChangeEvent<HTMLInputElement>) => setName(event.target.value)}
              placeholder="Ej.: Rojo"
              maxLength={150}
            />
          </div>
          <Input
            label="Orden comercial"
            type="number"
            min={1}
            value={order}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setOrder(event.target.value)}
          />
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-gray-700">Atributos diferenciadores</p>
          <div className="space-y-2">
            {diffs.map((diff, index) => (
              <div key={index} className="flex items-end gap-2">
                <Input
                  label="Atributo"
                  value={diff.attribute}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    actualizar(index, 'attribute', event.target.value)
                  }
                  placeholder="Ej.: Color"
                  maxLength={100}
                />
                <Input
                  label="Valor"
                  value={diff.value}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    actualizar(index, 'value', event.target.value)
                  }
                  placeholder="Ej.: Rojo"
                />
                <Button
                  variant="gray"
                  size="icon"
                  icon={HiTrash}
                  aria-label="Quitar diferenciador"
                  onClick={() => setDiffs((prev) => prev.filter((_, i) => i !== index))}
                  disabled={diffs.length === 1}
                />
              </div>
            ))}
          </div>
          <Button
            variant="gray"
            size="sm"
            icon={HiPlus}
            className="mt-2"
            onClick={() => setDiffs((prev) => [...prev, { attribute: '', value: '' }])}
          >
            Agregar diferenciador
          </Button>
        </div>
        <Textarea
          label="Justificación (opcional)"
          value={reason}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setReason(event.target.value)}
          rows={2}
          maxLength={1000}
        />
        <p className="text-xs text-gray-500">
          No se crean SKU, precios ni stock. La variante solo queda en el borrador.
        </p>
      </div>
    </Modal>
  );
}

function PresentacionModal({
  presentation,
  nextOrder,
  onClose,
  onSave,
  saving,
  error,
}: {
  presentation: ProposalPresentation | null;
  nextOrder: number;
  onClose: () => void;
  onSave: (body: PresentacionPropuestaBody) => void;
  saving: boolean;
  error: string | null;
}) {
  const [name, setName] = useState(presentation?.name ?? '');
  const [reason, setReason] = useState(presentation?.reason ?? '');
  const [unitsReference, setUnitsReference] = useState(
    presentation?.unitsReference == null ? '' : String(presentation.unitsReference),
  );
  const [minimum, setMinimum] = useState(
    presentation?.minimum == null ? '' : String(presentation.minimum),
  );
  const [step, setStep] = useState(
    presentation?.step == null ? '' : String(presentation.step),
  );
  const [order, setOrder] = useState(
    presentation ? (presentation.order === undefined ? '' : String(presentation.order)) : String(nextOrder),
  );
  const [principal, setPrincipal] = useState(Boolean(presentation?.principal));
  const [localError, setLocalError] = useState<string | null>(null);

  const guardar = () => {
    setLocalError(null);
    const result = validarPresentacionPropuesta({
      name,
      reason,
      unitsReference,
      minimum,
      step,
      order,
      principal,
    });
    if (!result.ok) {
      setLocalError(result.error);
      return;
    }
    onSave(result.body);
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={presentation ? 'Editar presentación sugerida' : 'Agregar presentación manual'}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="gray" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button icon={HiCheck} onClick={guardar} loading={saving}>
            {presentation ? 'Guardar cambios' : 'Crear presentación'}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {localError || error ? <Alert type="danger">{localError ?? error}</Alert> : null}
        <Input
          label="Nombre de la presentación"
          value={name}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setName(event.target.value)}
          maxLength={100}
        />
        <div className="grid gap-3 sm:grid-cols-4">
          <Input
            label="Unidades de referencia"
            type="number"
            min={1}
            value={unitsReference}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setUnitsReference(event.target.value)
            }
          />
          <Input
            label="Mínimo"
            type="number"
            min={1}
            value={minimum}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setMinimum(event.target.value)}
          />
          <Input
            label="Salto"
            type="number"
            min={1}
            value={step}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setStep(event.target.value)}
          />
          <Input
            label="Orden"
            type="number"
            min={1}
            value={order}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setOrder(event.target.value)}
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-300">
          <input
            type="checkbox"
            checked={principal}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setPrincipal(event.target.checked)
            }
          />
          Presentación principal
        </label>
        <Textarea
          label="Observaciones"
          value={reason}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setReason(event.target.value)}
          rows={2}
          maxLength={1000}
        />
        <p className="text-xs text-gray-500">
          Guardar una edición no acepta la presentación. La aceptación es una acción separada.
        </p>
      </div>
    </Modal>
  );
}

function ProductoEditor({ draft, proposal }: { draft: Borrador; proposal: StructuredProposal }) {
  const actualizar = useActualizarProductoPropuesta();
  const categorias = useCategoriasImportador();
  const actualizarCategoria = useActualizarCategoriaPropuesta();
  const serverName = nombreEfectivoProducto(proposal);
  const serverDescription = descripcionEfectivaProducto(proposal);
  const serverBrand = proposal.product.editedBrand ?? proposal.product.brand ?? '';
  const serverLongDescription =
    proposal.product.editedDescription ?? proposal.product.description ?? '';
  const serverCategoryId = proposal.product.category.idCategoria
    ? String(proposal.product.category.idCategoria)
    : '';
  const [name, setName] = useState(serverName);
  const [syncedName, setSyncedName] = useState(serverName);
  const [description, setDescription] = useState(serverDescription);
  const [syncedDescription, setSyncedDescription] = useState(serverDescription);
  const [brand, setBrand] = useState(serverBrand);
  const [syncedBrand, setSyncedBrand] = useState(serverBrand);
  const [longDescription, setLongDescription] = useState(serverLongDescription);
  const [syncedLongDescription, setSyncedLongDescription] = useState(serverLongDescription);
  const [selectedCategoryId, setSelectedCategoryId] = useState(serverCategoryId);
  const [syncedCategoryId, setSyncedCategoryId] = useState(serverCategoryId);
  const [error, setError] = useState<string | null>(null);
  const product = proposal.product;

  // Adjust local form state only when the server-side values actually changed.
  if (serverName !== syncedName) {
    setSyncedName(serverName);
    setName(serverName);
  }
  if (serverDescription !== syncedDescription) {
    setSyncedDescription(serverDescription);
    setDescription(serverDescription);
  }
  if (serverBrand !== syncedBrand) {
    setSyncedBrand(serverBrand);
    setBrand(serverBrand);
  }
  if (serverLongDescription !== syncedLongDescription) {
    setSyncedLongDescription(serverLongDescription);
    setLongDescription(serverLongDescription);
  }
  if (serverCategoryId !== syncedCategoryId) {
    setSyncedCategoryId(serverCategoryId);
    setSelectedCategoryId(serverCategoryId);
  }

  const guardarCategoriaSeleccionada = () => {
    const idCategoria = Number(selectedCategoryId);
    if (!Number.isInteger(idCategoria) || idCategoria < 1) return;
    setError(null);
    actualizarCategoria.mutate(
      { id: draft.id, body: { idCategoria } },
      {
        onError: (mutationError) =>
          setError(
            mensajeErrorApi(mutationError, 'No se pudo seleccionar la categoría.'),
          ),
      },
    );
  };

  const guardar = () => {
    setError(null);
    actualizar.mutate(
      {
        id: draft.id,
        body: {
          name,
          shortDescription: description,
          brand: brand.trim() || null,
          description: longDescription.trim() || null,
        },
      },
      {
        onError: (mutationError) =>
          setError(mensajeErrorApi(mutationError, 'No se pudo guardar el producto.')),
      },
    );
  };

  const cambiarEstado = (status: ProposalStatus) => {
    setError(null);
    actualizar.mutate(
      { id: draft.id, body: { status } },
      {
        onError: (mutationError) =>
          setError(mensajeErrorApi(mutationError, 'No se pudo cambiar el estado.')),
      },
    );
  };

  return (
    <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-100">1. Información general</h3>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={product.source === 'agent_inference' ? 'warning' : 'gray'} size="sm">
            {product.source === 'agent_inference'
              ? 'Inferido / sugerido'
              : `Origen: ${ORIGEN[product.source ?? 'agent_inference']}`}
          </Badge>
          <MergeBadge merge={product.mergeStatus} />
          <EstadoBadge status={product.status} />
        </div>
      </div>
      {error ? <Alert type="danger" onDismiss={() => setError(null)}>{error}</Alert> : null}
      {product.pendingSuggestion ? (
        <div className="mb-3 rounded-md border border-amber-700/50 bg-amber-950/30 p-3 text-xs text-amber-100">
          <p className="font-medium">Hay una nueva sugerencia del agente que no reemplazó tu decisión.</p>
          <p className="mt-1">
            {product.pendingSuggestion.name ?? '(sin nombre)'}
            {product.pendingSuggestion.shortDescription
              ? ` — ${product.pendingSuggestion.shortDescription}`
              : ''}
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            <Button
              size="sm"
              variant="gray"
              icon={HiRefresh}
              onClick={() =>
                actualizar.mutate(
                  { id: draft.id, body: { usePendingSuggestion: true } },
                  {
                    onError: (mutationError) =>
                      setError(mensajeErrorApi(mutationError, 'No se pudo aplicar la sugerencia.')),
                  },
                )
              }
              loading={actualizar.isPending}
            >
              Usar sugerencia
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() =>
                actualizar.mutate(
                  { id: draft.id, body: { dismissPendingSuggestion: true } },
                  {
                    onError: (mutationError) =>
                      setError(
                        mensajeErrorApi(mutationError, 'No se pudo descartar la sugerencia.'),
                      ),
                  },
                )
              }
            >
              Descartar
            </Button>
          </div>
        </div>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Nombre del producto"
          value={name}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setName(event.target.value)}
          dark
          maxLength={150}
        />
        <div className="rounded-md border border-gray-700 bg-gray-900 p-3">
          <p className="text-xs font-medium text-gray-300">Categoría sugerida</p>
          <p className="mt-1 text-sm text-gray-100">
            {product.category.name ?? 'Sin categoría sugerida'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant={product.category.exists ? 'success' : 'warning'} size="sm">
              {product.category.exists ? 'Existe en catálogo' : 'No existe / pendiente'}
            </Badge>
            <EstadoBadge status={product.category.status} />
            <Button
              size="sm"
              variant="gray"
              onClick={() =>
                actualizar.mutate(
                  { id: draft.id, body: { categoryStatus: 'accepted' } },
                  {
                    onError: (mutationError) =>
                      setError(mensajeErrorApi(mutationError, 'No se pudo aceptar la categoría.')),
                  },
                )
              }
              disabled={
                !product.category.exists ||
                Boolean(product.category.dependency && !product.category.dependency.satisfied)
              }
            >
              Aceptar
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() =>
                actualizar.mutate(
                  { id: draft.id, body: { categoryStatus: 'rejected' } },
                  {
                    onError: (mutationError) =>
                      setError(mensajeErrorApi(mutationError, 'No se pudo rechazar la categoría.')),
                  },
                )
              }
            >
              Rechazar
            </Button>
          </div>
          {product.category.reason ? (
            <p className="mt-2 text-xs text-gray-400">{product.category.reason}</p>
          ) : null}
          {product.category.dependency ? (
            <p
              className={`mt-2 rounded-md border p-2 text-xs ${
                product.category.dependency.satisfied
                  ? 'border-emerald-700/40 bg-emerald-950/20 text-emerald-200'
                  : 'border-amber-700/50 bg-amber-950/30 text-amber-200'
              }`}
            >
              {product.category.dependency.reason}
            </p>
          ) : null}
          {product.category.pendingSuggestion ? (
            <div className="mt-2 rounded-md border border-fuchsia-700/50 bg-fuchsia-950/20 p-2 text-xs text-fuchsia-100">
              Sugerencia de categoría en conflicto:{' '}
              {product.category.pendingSuggestion.name ??
                product.category.pendingSuggestion.slug ??
                'sin categoría'}
              {product.category.pendingSuggestion.reason
                ? ` · ${product.category.pendingSuggestion.reason}`
                : ''}
            </div>
          ) : null}
          <p className="mt-2 text-[11px] text-gray-400">
            Origen categoría:{' '}
            {ORIGEN[
              product.category.source ??
                (product.category.exists ? 'catalog' : 'agent_inference')
            ]}
          </p>
          <label className="mt-3 block text-xs font-medium text-gray-300">
            Seleccionar categoría hoja activa
            <select
              aria-label="Categoría hoja activa"
              value={selectedCategoryId}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                setSelectedCategoryId(event.target.value)
              }
              className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 px-2 py-1.5 text-xs text-gray-100"
            >
              <option value="">Selecciona una categoría…</option>
              {(categorias.data ?? []).map((category) => (
                <option key={category.idCategoria} value={String(category.idCategoria)}>
                  {category.path}
                </option>
              ))}
            </select>
          </label>
          <Button
            size="sm"
            variant="gray"
            className="mt-2"
            loading={actualizarCategoria.isPending}
            disabled={
              !selectedCategoryId ||
              selectedCategoryId === serverCategoryId ||
              actualizarCategoria.isPending
            }
            onClick={guardarCategoriaSeleccionada}
          >
            Usar categoría seleccionada
          </Button>
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Input
          label="Marca (opcional, solo si está respaldada)"
          value={brand}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setBrand(event.target.value)}
          dark
          maxLength={100}
        />
        <Textarea
          label="Descripción breve"
          value={description}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setDescription(event.target.value)}
          dark
          rows={2}
          maxLength={255}
        />
      </div>
      <div className="mt-3">
        <Textarea
          label="Información descriptiva adicional"
          value={longDescription}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
            setLongDescription(event.target.value)
          }
          dark
          rows={3}
          maxLength={3000}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button icon={HiCheck} onClick={guardar} loading={actualizar.isPending}>
          Guardar cambios
        </Button>
        <Button variant="success" onClick={() => cambiarEstado('accepted')}>
          Aceptar producto
        </Button>
        <Button variant="gray" onClick={() => cambiarEstado('needs_confirmation')}>
          Marcar pendiente
        </Button>
        <Button variant="danger" onClick={() => cambiarEstado('rejected')}>
          Rechazar
        </Button>
      </div>
      <p className="mt-2 text-xs text-gray-500">{product.reason}</p>
    </section>
  );
}

function EjeVariantesEditor({
  draft,
  proposal,
}: {
  draft: Borrador;
  proposal: StructuredProposal;
}) {
  const actualizar = useActualizarEjeVariantePropuesta();
  const axis = proposal.variantAxis;
  const serverAttributeName = axis.attributeName ?? '';
  const [attributeName, setAttributeName] = useState(serverAttributeName);
  const [syncedAttributeName, setSyncedAttributeName] = useState(serverAttributeName);
  const [error, setError] = useState<string | null>(null);
  const activas = proposal.variants.filter((variant) => variant.status !== 'rejected');

  if (serverAttributeName !== syncedAttributeName) {
    setSyncedAttributeName(serverAttributeName);
    setAttributeName(serverAttributeName);
  }

  return (
    <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-gray-100">Eje de variantes</h3>
          <p className="text-xs text-gray-400">
            {axis.noVariantsConfirmed
              ? 'Confirmado por el usuario: el producto no tiene variantes.'
              : 'Atributo que diferencia las variantes (normalmente Color).'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={axis.attributeExists ? 'success' : 'warning'} size="sm">
            {axis.attributeExists ? 'Existe en catálogo' : 'Sin atributo de catálogo'}
          </Badge>
          <EstadoBadge status={axis.status} />
        </div>
      </div>
      {error ? <Alert type="danger" onDismiss={() => setError(null)}>{error}</Alert> : null}
      <div className="mt-2 flex flex-wrap items-end gap-2">
        <Input
          label="Atributo principal"
          value={attributeName}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setAttributeName(event.target.value)}
          dark
          maxLength={100}
          helperText="Ej.: Color. Déjalo vacío si confirmarás que no hay variantes."
        />
        <Button
          icon={HiCheck}
          loading={actualizar.isPending}
          onClick={() => {
            setError(null);
            actualizar.mutate(
              {
                id: draft.id,
                body: {
                  attributeName: attributeName.trim() || null,
                  noVariantsConfirmed: false,
                  status: 'accepted',
                },
              },
              {
                onError: (mutationError) =>
                  setError(mensajeErrorApi(mutationError, 'No se pudo guardar el eje.')),
              },
            );
          }}
        >
          Guardar y confirmar eje
        </Button>
        <Button
          variant="gray"
          loading={actualizar.isPending}
          disabled={activas.length > 0}
          onClick={() => {
            setError(null);
            setAttributeName('');
            actualizar.mutate(
              {
                id: draft.id,
                body: { noVariantsConfirmed: true, status: 'accepted' },
              },
              {
                onError: (mutationError) =>
                  setError(
                    mensajeErrorApi(mutationError, 'No se pudo confirmar producto sin variantes.'),
                  ),
              },
            );
          }}
        >
          Confirmar: producto sin variantes
        </Button>
      </div>
      {activas.length > 0 ? (
        <p className="mt-2 text-xs text-amber-300">
          Hay {activas.length} variante(s) activas; no se puede confirmar un producto sin
          variantes mientras existan.
        </p>
      ) : null}
      {axis.pendingSuggestion ? (
        <div className="mt-2 rounded-md border border-fuchsia-700/50 bg-fuchsia-950/20 p-2 text-xs text-fuchsia-100">
          <p>
            Sugerencia en conflicto: {axis.pendingSuggestion.noVariantsConfirmed
              ? 'producto sin variantes'
              : axis.pendingSuggestion.attributeName ?? 'sin eje'}
            {axis.pendingSuggestion.reason ? ` · ${axis.pendingSuggestion.reason}` : ''}
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            <Button
              size="xs"
              variant="gray"
              onClick={() =>
                actualizar.mutate(
                  { id: draft.id, body: { usePendingSuggestion: true } },
                  {
                    onError: (mutationError) =>
                      setError(mensajeErrorApi(mutationError, 'No se pudo aplicar la sugerencia.')),
                  },
                )
              }
            >
              Usar sugerencia
            </Button>
            <Button
              size="xs"
              variant="danger"
              onClick={() =>
                actualizar.mutate(
                  { id: draft.id, body: { dismissPendingSuggestion: true } },
                  {
                    onError: (mutationError) =>
                      setError(
                        mensajeErrorApi(mutationError, 'No se pudo descartar la sugerencia.'),
                      ),
                  },
                )
              }
            >
              Descartar
            </Button>
          </div>
        </div>
      ) : null}
      {axis.source ? (
        <p className="mt-1 text-xs text-gray-500">
          Origen: {ORIGEN[axis.source]} · confianza {CONFIANZA[axis.confidence ?? 'medium']}
        </p>
      ) : null}
    </section>
  );
}

export default function PropuestaEditor({
  draft,
  opencode,
}: {
  draft: Borrador;
  opencode: OpenCodeStatus;
}) {
  const generar = useGenerarPropuesta();
  const reintentar = useReintentarPropuesta();
  const actualizarAtributo = useActualizarAtributoPropuesta();
  const actualizarVariante = useActualizarVariantePropuesta();
  const crearVariante = useCrearVariantePropuesta();
  const actualizarPresentacion = useActualizarPresentacionPropuesta();
  const crearPresentacion = useCrearPresentacionPropuesta();
  const atributosCatalogo = useAtributosImportador();
  const crearAtributo = useCrearAtributoPropuesta();

  const [error, setError] = useState<string | null>(null);
  const [editAttribute, setEditAttribute] = useState<ProposalAttribute | null>(null);
  const [editVariant, setEditVariant] = useState<ProposalVariant | null>(null);
  const [editPresentation, setEditPresentation] = useState<ProposalPresentation | null>(null);
  const [createPresentationOpen, setCreatePresentationOpen] = useState(false);
  const [createAttributeOpen, setCreateAttributeOpen] = useState(false);
  const [newVariantOpen, setNewVariantOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [regenerationScope, setRegenerationScope] =
    useState<ProposalRegenerationScope>('all');
  const [regenerationInstruction, setRegenerationInstruction] = useState('');

  const proposal = draft.structuredProposal;
  const fotoIds = draft.attachments.slice(-6).map((attachment) => attachment.id);
  const pensando = draft.status === 'thinking';

  const generarPropuesta = (scope: ProposalRegenerationScope = regenerationScope) => {
    setError(null);
    generar.mutate(
      {
        id: draft.id,
        body: {
          attachmentIds: fotoIds,
          scope,
          ...(regenerationInstruction.trim()
            ? { instruction: regenerationInstruction.trim() }
            : {}),
        },
      },
      {
        onError: (mutationError) =>
          setError(mensajeErrorApi(mutationError, 'No se pudo generar o regenerar la ficha.')),
      },
    );
  };

  const reintentarPropuesta = () => {
    setError(null);
    reintentar.mutate(
      {
        id: draft.id,
        body: {
          attachmentIds: fotoIds,
          scope: regenerationScope,
          ...(regenerationInstruction.trim()
            ? { instruction: regenerationInstruction.trim() }
            : {}),
        },
      },
      {
        onError: (mutationError) =>
          setError(mensajeErrorApi(mutationError, 'No se pudo pedir la corrección.')),
      },
    );
  };

  if (!proposal) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-gray-700 p-8 text-center">
        <HiSparkles className="h-10 w-10 text-gray-600" />
        <h3 className="mt-3 text-lg font-semibold text-gray-200">Todavía no hay propuesta estructurada</h3>
        <p className="mt-1 max-w-md text-sm text-gray-400">
          El agente puede proponer nombre, atributos y variantes. No se escribirá nada en Neon.
        </p>
        <p className="mt-2 text-xs text-gray-500">
          {fotoIds.length > 0
            ? `Se usarán ${fotoIds.length} foto(s) del borrador.`
            : 'Puedes generar la propuesta solo con el texto; adjuntar fotos mejora el análisis.'}
        </p>
        {error ? <Alert type="danger" className="mt-3 text-left">{error}</Alert> : null}
        <Button
          className="mt-4"
          icon={HiSparkles}
          onClick={generarPropuesta}
          loading={generar.isPending || pensando}
          disabled={!opencode.connected || !opencode.modelAvailable || pensando}
        >
          Generar propuesta estructurada
        </Button>
      </div>
    );
  }

  const elementos = [
    ...proposal.attributes,
    ...proposal.variants,
    ...proposal.presentations,
  ];
  const aceptados = elementos.filter((item) => item.status === 'accepted').length;
  const rechazados = elementos.filter((item) => item.status === 'rejected').length;
  const pendientes = elementos.filter(
    (item) => item.status === 'proposed' || item.status === 'needs_confirmation',
  ).length;
  const editados = elementos.filter((item) => item.status === 'edited').length;
  const conflictos = elementos.filter((item) => item.mergeStatus === 'conflict').length;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-gray-100">Propuesta estructurada</h3>
          <p className="text-xs text-gray-400">
            Contrato v{proposal.schemaVersion} · Generada{' '}
            {new Date(proposal.generatedAt).toLocaleString('es-BO')}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-gray-400">
            <span className="mb-1 block">Regenerar sección</span>
            <select
              value={regenerationScope}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                setRegenerationScope(event.target.value as ProposalRegenerationScope)
              }
              className="rounded-md border border-gray-700 bg-gray-900 px-2 py-1.5 text-xs text-gray-100"
            >
              <option value="all">Ficha completa</option>
              <option value="product">Producto / identidad</option>
              <option value="attributes">Atributos</option>
              <option value="variants">Variantes / eje</option>
              <option value="colors">Colores / diferenciadores</option>
              <option value="presentations">Presentaciones</option>
            </select>
          </label>
          <Input
            label="Instrucción (opcional)"
            value={regenerationInstruction}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setRegenerationInstruction(event.target.value)
            }
            dark
            maxLength={2000}
          />
          <Button
            size="sm"
            variant="gray"
            icon={HiSparkles}
            onClick={() => generarPropuesta(regenerationScope)}
            loading={generar.isPending || pensando}
            disabled={!opencode.connected || !opencode.modelAvailable || pensando}
          >
            Regenerar
          </Button>
          {draft.proposalMeta.lastError ? (
            <Button
              size="sm"
              variant="danger"
              icon={HiRefresh}
              onClick={reintentarPropuesta}
              loading={reintentar.isPending || pensando}
              disabled={pensando}
            >
              Pedir corrección
            </Button>
          ) : null}
        </div>
      </div>

      {error ? <Alert type="danger" onDismiss={() => setError(null)}>{error}</Alert> : null}
      {draft.proposalMeta.lastError ? (
        <Alert type="danger">
          <p className="font-medium">La última propuesta no cumple el contrato.</p>
          <p className="mt-1 text-sm">{draft.proposalMeta.lastError}</p>
          <p className="mt-1 text-xs">
            Usa “Pedir corrección” para que el agente la regenere. No se aplicó nada.
          </p>
        </Alert>
      ) : null}
      {proposal.validation.warnings.length > 0 ? (
        <details className="rounded-md border border-amber-700/40 bg-amber-950/20 p-3 text-xs text-amber-100">
          <summary className="cursor-pointer font-medium">
            {proposal.validation.warnings.length} advertencia(s) de validación
          </summary>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            {proposal.validation.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </details>
      ) : null}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {[
          { label: 'Total', value: elementos.length, tone: 'text-gray-100' },
          { label: 'Aceptadas', value: aceptados, tone: 'text-emerald-300' },
          { label: 'Rechazadas', value: rechazados, tone: 'text-red-300' },
          { label: 'Pendientes', value: pendientes, tone: 'text-amber-300' },
          { label: 'Conflictos', value: conflictos, tone: 'text-fuchsia-300' },
        ].map((item) => (
          <div key={item.label} className="rounded-md border border-gray-700 bg-gray-800 p-2 text-center">
            <p className="text-[11px] uppercase tracking-wide text-gray-400">{item.label}</p>
            <p className={`text-lg font-semibold ${item.tone}`}>{item.value}</p>
          </div>
        ))}
      </div>
      {editados > 0 ? (
        <p className="text-xs text-gray-400">{editados} propuesta(s) editada(s) por ti.</p>
      ) : null}

      <EstadoFichaPanel draft={draft} />

      <ProductoEditor key={`${proposal.generatedAt}-${draft.id}`} draft={draft} proposal={proposal} />

      <EjeVariantesEditor
        key={`${proposal.generatedAt}-${draft.id}-axis`}
        draft={draft}
        proposal={proposal}
      />

      <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-gray-100">2. Atributos</h3>
            <p className="text-xs text-gray-400">
              Eje de variantes: {proposal.variantAxis.attributeName ?? 'sin definir'}
            </p>
          </div>
          <Button
            size="sm"
            variant="gray"
            icon={HiPlus}
            onClick={() => {
              setModalError(null);
              setCreateAttributeOpen(true);
            }}
          >
            Agregar atributo
          </Button>
        </div>
        {proposal.attributes.length === 0 ? (
          <p className="text-sm text-gray-400">
            El agente no propuso atributos. Puedes agregar uno manual del catálogo.
          </p>
        ) : (
          <div className="space-y-2">
            {proposal.attributes.map((attribute) => {
              const value = valorEfectivoAtributo(attribute);
              const esNuevo = !attribute.attributeExists || !attribute.valueExists;
              return (
                <div
                  key={attribute.id}
                  className={`rounded-md border p-3 ${
                    attribute.mergeStatus === 'conflict'
                      ? 'border-fuchsia-600/60 bg-fuchsia-950/20'
                      : esNuevo
                        ? 'border-amber-700/50 bg-amber-950/10'
                        : 'border-gray-700 bg-gray-900'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-gray-100">
                          {nombreEfectivoAtributo(attribute)}
                        </p>
                        <EstadoBadge status={attribute.status} />
                        <MergeBadge merge={attribute.mergeStatus} />
                        {attribute.typeMismatch ? (
                          <Badge variant="warning" size="sm">
                            Tipo corregido
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-gray-200">{valorTexto(value)}</p>
                      <p className="mt-1 text-xs text-gray-400">
                        {attribute.type} · {ORIGEN[attribute.source]} · confianza{' '}
                        {CONFIANZA[attribute.confidence]} ·{' '}
                        {attribute.attributeExists ? 'atributo existente' : 'atributo nuevo'} ·{' '}
                        {attribute.valueExists ? 'valor existente' : 'valor nuevo'}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">{attribute.reason}</p>
                      {attribute.pendingSuggestion ? (
                        <div className="mt-2 rounded-md border border-fuchsia-700/50 bg-fuchsia-950/20 p-2 text-xs text-fuchsia-100">
                          <p className="font-medium">
                            Sugerencia pendiente: {valorTexto(attribute.pendingSuggestion.value)}
                          </p>
                          <p className="mt-0.5 text-fuchsia-200/80">
                            {attribute.pendingSuggestion.reason}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1">
                            <Button
                              size="xs"
                              variant="gray"
                              onClick={() =>
                                actualizarAtributo.mutate(
                                  {
                                    id: draft.id,
                                    attributeId: attribute.id,
                                    body: { usePendingSuggestion: true },
                                  },
                                  {
                                    onError: (mutationError) =>
                                      setError(
                                        mensajeErrorApi(
                                          mutationError,
                                          'No se pudo aplicar la sugerencia.',
                                        ),
                                      ),
                                  },
                                )
                              }
                            >
                              Usar sugerencia
                            </Button>
                            <Button
                              size="xs"
                              variant="danger"
                              onClick={() =>
                                actualizarAtributo.mutate(
                                  {
                                    id: draft.id,
                                    attributeId: attribute.id,
                                    body: { dismissPendingSuggestion: true },
                                  },
                                  {
                                    onError: (mutationError) =>
                                      setError(
                                        mensajeErrorApi(
                                          mutationError,
                                          'No se pudo descartar la sugerencia.',
                                        ),
                                      ),
                                  },
                                )
                              }
                            >
                              Descartar
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <Button
                        size="sm"
                        variant="success"
                        icon={HiCheck}
                        aria-label="Aceptar atributo"
                        title="Aceptar"
                        onClick={() =>
                          actualizarAtributo.mutate(
                            { id: draft.id, attributeId: attribute.id, body: { status: 'accepted' } },
                            {
                              onError: (mutationError) =>
                                setError(mensajeErrorApi(mutationError, 'No se pudo aceptar.')),
                            },
                          )
                        }
                        disabled={attribute.status === 'accepted' || value === null || value === ''}
                      />
                      <Button
                        size="sm"
                        variant="gray"
                        icon={HiPencil}
                        aria-label="Editar atributo"
                        title="Editar"
                        onClick={() => {
                          setModalError(null);
                          setEditAttribute(attribute);
                        }}
                      />
                      <Button
                        size="sm"
                        variant="gray"
                        icon={HiQuestionMarkCircle}
                        aria-label="Marcar atributo pendiente"
                        title="Marcar pendiente"
                        onClick={() =>
                          actualizarAtributo.mutate(
                            {
                              id: draft.id,
                              attributeId: attribute.id,
                              body: { status: 'needs_confirmation' },
                            },
                            {
                              onError: (mutationError) =>
                                setError(mensajeErrorApi(mutationError, 'No se pudo marcar pendiente.')),
                            },
                          )
                        }
                      />
                      <Button
                        size="sm"
                        variant="danger"
                        icon={HiX}
                        aria-label="Rechazar atributo"
                        title="Rechazar"
                        onClick={() =>
                          actualizarAtributo.mutate(
                            { id: draft.id, attributeId: attribute.id, body: { status: 'rejected' } },
                            {
                              onError: (mutationError) =>
                                setError(mensajeErrorApi(mutationError, 'No se pudo rechazar.')),
                            },
                          )
                        }
                        disabled={attribute.status === 'rejected'}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-gray-100">3. Variantes</h3>
          <Button size="sm" variant="gray" icon={HiPlus} onClick={() => {
            setModalError(null);
            setNewVariantOpen(true);
          }}>
            Agregar variante
          </Button>
        </div>
        {proposal.variants.length === 0 ? (
          <p className="text-sm text-gray-400">El agente no propuso variantes.</p>
        ) : (
          <div className="grid gap-2 lg:grid-cols-2">
            {proposal.variants.map((variant) => {
              const diffs = diffsEfectivosVariante(variant);
              return (
                <div
                  key={variant.id}
                  className={`rounded-md border p-3 ${
                    variant.mergeStatus === 'conflict'
                      ? 'border-fuchsia-600/60 bg-fuchsia-950/20'
                      : 'border-gray-700 bg-gray-900'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-gray-100">
                        {nombreEfectivoVariante(variant)}
                      </p>
                      <EstadoBadge status={variant.status} />
                      <MergeBadge merge={variant.mergeStatus} />
                      {variant.order !== undefined ? (
                        <Badge variant="gray" size="sm">
                          Orden {variant.order}
                        </Badge>
                      ) : null}
                      {!variant.complete ? (
                        <Badge variant="warning" size="sm">
                          Incompleta
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {diffs.map((diff, index) => (
                      <span
                        key={`${diff.attribute}-${index}`}
                        className="rounded-full border border-gray-600 bg-gray-800 px-2 py-0.5 text-xs text-gray-200"
                      >
                        {diff.attribute}: {valorTexto(diff.value)}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-gray-500">{variant.reason}</p>
                  {variant.missing.length > 0 ? (
                    <p className="mt-1 text-xs text-amber-300">
                      Falta: {variant.missing.join(', ')}
                    </p>
                  ) : null}
                  {variant.pendingSuggestion ? (
                    <div className="mt-2 rounded-md border border-fuchsia-700/50 bg-fuchsia-950/20 p-2 text-xs text-fuchsia-100">
                      <p>
                        Sugerencia en conflicto: {variant.pendingSuggestion.name} ·{' '}
                        {variant.pendingSuggestion.reason}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        <Button
                          size="xs"
                          variant="gray"
                          onClick={() =>
                            actualizarVariante.mutate(
                              {
                                id: draft.id,
                                variantId: variant.id,
                                body: { usePendingSuggestion: true },
                              },
                              {
                                onError: (mutationError) =>
                                  setError(
                                    mensajeErrorApi(
                                      mutationError,
                                      'No se pudo aplicar la sugerencia.',
                                    ),
                                  ),
                              },
                            )
                          }
                        >
                          Usar sugerencia
                        </Button>
                        <Button
                          size="xs"
                          variant="danger"
                          onClick={() =>
                            actualizarVariante.mutate(
                              {
                                id: draft.id,
                                variantId: variant.id,
                                body: { dismissPendingSuggestion: true },
                              },
                              {
                                onError: (mutationError) =>
                                  setError(
                                    mensajeErrorApi(
                                      mutationError,
                                      'No se pudo descartar la sugerencia.',
                                    ),
                                  ),
                              },
                            )
                          }
                        >
                          Descartar
                        </Button>
                      </div>
                    </div>
                  ) : null}
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Button
                      size="sm"
                      variant="success"
                      icon={HiCheck}
                      aria-label="Aceptar variante"
                      title={variant.complete ? 'Aceptar' : 'Completa los datos antes de aceptar'}
                      onClick={() =>
                        actualizarVariante.mutate(
                          { id: draft.id, variantId: variant.id, body: { status: 'accepted' } },
                          {
                            onError: (mutationError) =>
                              setError(mensajeErrorApi(mutationError, 'No se pudo aceptar la variante.')),
                          },
                        )
                      }
                      disabled={!variant.complete || variant.status === 'accepted'}
                    />
                    <Button
                      size="sm"
                      variant="gray"
                      icon={HiPencil}
                      aria-label="Editar variante"
                      title="Editar"
                      onClick={() => {
                        setModalError(null);
                        setEditVariant(variant);
                      }}
                    />
                    <Button
                      size="sm"
                      variant="gray"
                      icon={HiQuestionMarkCircle}
                      aria-label="Marcar variante pendiente"
                      title="Marcar pendiente"
                      onClick={() =>
                        actualizarVariante.mutate(
                          {
                            id: draft.id,
                            variantId: variant.id,
                            body: { status: 'needs_confirmation' },
                          },
                          {
                            onError: (mutationError) =>
                              setError(mensajeErrorApi(mutationError, 'No se pudo marcar pendiente.')),
                          },
                        )
                      }
                    />
                    <Button
                      size="sm"
                      variant="danger"
                      icon={HiX}
                      aria-label="Rechazar variante"
                      title="Rechazar"
                      onClick={() =>
                        actualizarVariante.mutate(
                          { id: draft.id, variantId: variant.id, body: { status: 'rejected' } },
                          {
                            onError: (mutationError) =>
                              setError(mensajeErrorApi(mutationError, 'No se pudo rechazar la variante.')),
                          },
                        )
                      }
                      disabled={variant.status === 'rejected'}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-gray-100">Presentaciones</h3>
          <Button
            size="sm"
            variant="gray"
            icon={HiPlus}
            onClick={() => {
              setModalError(null);
              setCreatePresentationOpen(true);
            }}
          >
            Agregar presentación
          </Button>
        </div>
        {proposal.presentations.length === 0 ? (
          <p className="text-sm text-gray-400">
            No hay presentaciones sugeridas. Agrega una presentación manual para completar la ficha.
          </p>
        ) : (
          <div className="space-y-2">
            {proposal.presentations.map((presentation) => (
              <div
                key={presentation.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-700 bg-gray-900 p-3"
              >
                <div>
                  <p className="text-sm font-semibold text-gray-100">{presentation.name}</p>
                  <p className="text-xs text-gray-400">
                    {presentation.unitsReference ?? '?'} unidades · mínimo{' '}
                    {presentation.minimum ?? '?'} · salto {presentation.step ?? '?'}
                    {presentation.order !== undefined ? ` · orden ${presentation.order}` : ''}
                    {presentation.principal ? ' · principal' : ''}
                  </p>
                  {presentation.missing.length > 0 ? (
                    <p className="text-xs text-amber-300">Falta: {presentation.missing.join(', ')}</p>
                  ) : null}
                  {presentation.pendingSuggestion ? (
                    <div className="mt-2 rounded-md border border-fuchsia-700/50 bg-fuchsia-950/20 p-2 text-xs text-fuchsia-100">
                      <p>
                        Sugerencia en conflicto: {presentation.pendingSuggestion.name} ·{' '}
                        {presentation.pendingSuggestion.reason}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        <Button
                          size="xs"
                          variant="gray"
                          onClick={() =>
                            actualizarPresentacion.mutate(
                              {
                                id: draft.id,
                                presentationId: presentation.id,
                                body: { usePendingSuggestion: true },
                              },
                              {
                                onError: (mutationError) =>
                                  setError(
                                    mensajeErrorApi(
                                      mutationError,
                                      'No se pudo aplicar la sugerencia.',
                                    ),
                                  ),
                              },
                            )
                          }
                        >
                          Usar sugerencia
                        </Button>
                        <Button
                          size="xs"
                          variant="danger"
                          onClick={() =>
                            actualizarPresentacion.mutate(
                              {
                                id: draft.id,
                                presentationId: presentation.id,
                                body: { dismissPendingSuggestion: true },
                              },
                              {
                                onError: (mutationError) =>
                                  setError(
                                    mensajeErrorApi(
                                      mutationError,
                                      'No se pudo descartar la sugerencia.',
                                    ),
                                  ),
                              },
                            )
                          }
                        >
                          Descartar
                        </Button>
                      </div>
                    </div>
                  ) : null}
                  {presentation.reason ? (
                    <p className="mt-1 text-xs text-gray-500">{presentation.reason}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <EstadoBadge status={presentation.status} />
                  <Button
                    size="sm"
                    variant="gray"
                    icon={HiPencil}
                    aria-label="Editar presentación"
                    title="Editar"
                    onClick={() => {
                      setModalError(null);
                      setEditPresentation(presentation);
                    }}
                  />
                  <Button
                    size="sm"
                    variant="success"
                    icon={HiCheck}
                    onClick={() =>
                      actualizarPresentacion.mutate(
                        {
                          id: draft.id,
                          presentationId: presentation.id,
                          body: { status: 'accepted' },
                        },
                        {
                          onError: (mutationError) =>
                            setError(mensajeErrorApi(mutationError, 'No se pudo aceptar.')),
                        },
                      )
                    }
                    disabled={!presentation.complete}
                  />
                  <Button
                    size="sm"
                    variant="danger"
                    icon={HiX}
                    onClick={() =>
                      actualizarPresentacion.mutate(
                        {
                          id: draft.id,
                          presentationId: presentation.id,
                          body: { status: 'rejected' },
                        },
                        {
                          onError: (mutationError) =>
                            setError(mensajeErrorApi(mutationError, 'No se pudo rechazar.')),
                        },
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
        <div className="mb-2 flex items-center gap-2">
          <HiLightBulb className="h-4 w-4 text-amber-300" />
          <h3 className="text-sm font-semibold text-gray-100">Datos desconocidos</h3>
        </div>
        {proposal.unknowns.length === 0 ? (
          <p className="text-sm text-gray-400">El agente no marcó datos desconocidos.</p>
        ) : (
          <ul className="list-disc space-y-1 pl-5 text-sm text-gray-300">
            {proposal.unknowns.map((unknown) => (
              <li key={unknown.id}>
                <span className="font-medium text-gray-100">{unknown.field}:</span> {unknown.reason}
              </li>
            ))}
          </ul>
        )}
      </section>

      {createAttributeOpen ? (
        <AtributoManualModal
          attributes={atributosCatalogo.data ?? []}
          loading={atributosCatalogo.isLoading}
          saving={crearAtributo.isPending}
          error={modalError}
          onClose={() => setCreateAttributeOpen(false)}
          onSave={(body) => {
            setModalError(null);
            crearAtributo.mutate(
              { id: draft.id, body },
              {
                onSuccess: () => setCreateAttributeOpen(false),
                onError: (mutationError) =>
                  setModalError(
                    mensajeErrorApi(mutationError, 'No se pudo agregar el atributo.'),
                  ),
              },
            );
          }}
        />
      ) : null}

      {editAttribute ? (
        <AtributoModal
          attribute={editAttribute}
          saving={actualizarAtributo.isPending}
          error={modalError}
          onClose={() => setEditAttribute(null)}
          onSave={(body) => {
            setModalError(null);
            actualizarAtributo.mutate(
              { id: draft.id, attributeId: editAttribute.id, body },
              {
                onSuccess: () => setEditAttribute(null),
                onError: (mutationError) =>
                  setModalError(mensajeErrorApi(mutationError, 'No se pudo guardar el atributo.')),
              },
            );
          }}
        />
      ) : null}

      {editVariant ? (
        <VarianteModal
          mode="edit"
          variant={editVariant}
          ejeSugerido={proposal.variantAxis.attributeName}
          saving={actualizarVariante.isPending}
          error={modalError}
          onClose={() => setEditVariant(null)}
          onSave={(body) => {
            setModalError(null);
            actualizarVariante.mutate(
              {
                id: draft.id,
                variantId: editVariant.id,
                body: {
                  name: body.name,
                  differentiators: body.differentiators,
                  ...(body.order !== undefined ? { order: body.order } : {}),
                },
              },
              {
                onSuccess: () => setEditVariant(null),
                onError: (mutationError) =>
                  setModalError(mensajeErrorApi(mutationError, 'No se pudo guardar la variante.')),
              },
            );
          }}
        />
      ) : null}

      {newVariantOpen ? (
        <VarianteModal
          mode="create"
          variant={null}
          ejeSugerido={proposal.variantAxis.attributeName}
          saving={crearVariante.isPending}
          error={modalError}
          onClose={() => setNewVariantOpen(false)}
          onSave={(body) => {
            setModalError(null);
            crearVariante.mutate(
              { id: draft.id, body },
              {
                onSuccess: () => setNewVariantOpen(false),
                onError: (mutationError) =>
                  setModalError(mensajeErrorApi(mutationError, 'No se pudo crear la variante.')),
              },
            );
          }}
        />
      ) : null}

      {editPresentation ? (
        <PresentacionModal
          presentation={editPresentation}
          nextOrder={
            proposal.presentations.reduce((max, item) => Math.max(max, item.order ?? 0), 0) + 1
          }
          saving={actualizarPresentacion.isPending}
          error={modalError}
          onClose={() => setEditPresentation(null)}
          onSave={(body) => {
            setModalError(null);
            actualizarPresentacion.mutate(
              { id: draft.id, presentationId: editPresentation.id, body },
              {
                onSuccess: () => setEditPresentation(null),
                onError: (mutationError) =>
                  setModalError(
                    mensajeErrorApi(mutationError, 'No se pudo guardar la presentación.'),
                  ),
              },
            );
          }}
        />
      ) : null}

      {createPresentationOpen ? (
        <PresentacionModal
          presentation={null}
          nextOrder={
            proposal.presentations.reduce((max, item) => Math.max(max, item.order ?? 0), 0) + 1
          }
          saving={crearPresentacion.isPending}
          error={modalError}
          onClose={() => setCreatePresentationOpen(false)}
          onSave={(body) => {
            setModalError(null);
            crearPresentacion.mutate(
              { id: draft.id, body },
              {
                onSuccess: () => setCreatePresentationOpen(false),
                onError: (mutationError) =>
                  setModalError(
                    mensajeErrorApi(mutationError, 'No se pudo crear la presentación.'),
                  ),
              },
            );
          }}
        />
      ) : null}

      {pensando ? (
        <div className="flex items-center gap-2 rounded-md border border-primary/30 bg-primary/10 p-3 text-sm text-gray-200">
          <HiExclamationCircle className="h-4 w-4 animate-pulse" />
          El agente está generando la propuesta. El editor se actualizará al terminar.
        </div>
      ) : null}
    </div>
  );
}
