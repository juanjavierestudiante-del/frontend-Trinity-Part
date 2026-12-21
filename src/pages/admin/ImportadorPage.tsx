import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, KeyboardEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  HiArrowLeft,
  HiChatAlt2,
  HiCheckCircle,
  HiExclamationCircle,
  HiPaperClip,
  HiPhotograph,
  HiPlay,
  HiPlus,
  HiRefresh,
  HiSearch,
  HiSparkles,
  HiStatusOnline,
  HiTrash,
  HiX,
  HiXCircle,
} from 'react-icons/hi';
import Alert from '../../components/ui/Alert/Alert';
import Badge from '../../components/ui/Badge/Badge';
import Button from '../../components/ui/Button/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog/ConfirmDialog';
import Input from '../../components/ui/Input/Input';
import Loader from '../../components/ui/Loader/Loader';
import Modal from '../../components/ui/Modal/Modal';
import Textarea from '../../components/ui/Textarea/Textarea';
import {
  useActualizarBorrador,
  useBorrador,
  useBorradores,
  useCancelarOperacion,
  useCrearBorrador,
  useCrearSesion,
  useDetenerOpenCode,
  useEliminarAdjunto,
  useEliminarBorrador,
  useEnviarMensaje,
  useIniciarOpenCode,
  useOpenCodeStatus,
  useProductosImportador,
  useReiniciarOpenCode,
  useSubirAdjunto,
} from '../../hooks/admin/useImportador';
import { obtenerAdjuntoBlob } from '../../services/admin/importador.api';
import type {
  AdjuntoBorrador,
  Borrador,
  BorradorResumen,
  CrearBorradorBody,
  MensajeBorrador,
  ModoTrabajoImportador,
  OpenCodeStatus,
  ProductoOpcionImportador,
} from '../../types/importador.types';
import { mensajeErrorApi } from '../../utils/apiError';
import PropuestaEditor from '../../components/admin/importador/PropuestaEditor';
import EstadoProductoSnapshot from '../../components/admin/importador/EstadoProductoSnapshot';
import {
  MODOS_TRABAJO,
  etiquetaModoTrabajo,
  validarCreacionBorrador,
} from '../../components/admin/importador/modoTrabajo.utils';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];

const formatoFecha = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short' });
};

const formatoBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const estadoBorrador = (status: BorradorResumen['status']): { label: string; variant: string } => {
  if (status === 'thinking') return { label: 'Procesando', variant: 'warning' };
  if (status === 'error') return { label: 'Error', variant: 'danger' };
  return { label: 'Listo', variant: 'success' };
};

function AttachmentThumb({
  draftId,
  attachment,
  selected,
  onToggle,
  onRemove,
  removable = false,
}: {
  draftId: string;
  attachment: AdjuntoBorrador;
  selected?: boolean;
  onToggle?: () => void;
  onRemove?: () => void;
  removable?: boolean;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    obtenerAdjuntoBlob(draftId, attachment.id)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [draftId, attachment.id]);

  return (
    <div
      className={`group relative overflow-hidden rounded-md border ${
        selected ? 'border-primary ring-2 ring-primary/60' : 'border-gray-600'
      } bg-gray-900`}
      title={`${attachment.originalName} · ${formatoBytes(attachment.size)}`}
    >
      {onToggle ? (
        <button type="button" onClick={onToggle} className="block w-full text-left">
          {url ? (
            <img src={url} alt={attachment.originalName} className="h-20 w-20 object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center text-gray-500">
              {failed ? <HiExclamationCircle className="h-6 w-6" /> : <HiPhotograph className="h-6 w-6" />}
            </div>
          )}
        </button>
      ) : url ? (
        <img src={url} alt={attachment.originalName} className="h-20 w-20 object-cover" />
      ) : (
        <div className="flex h-20 w-20 items-center justify-center text-gray-500">
          <HiPhotograph className="h-6 w-6" />
        </div>
      )}
      {selected ? (
        <span className="absolute left-1 top-1 rounded-full bg-primary p-0.5 text-white">
          <HiCheckCircle className="h-4 w-4" />
        </span>
      ) : null}
      {removable && onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Quitar ${attachment.originalName}`}
          className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white hover:bg-red-600"
        >
          <HiX className="h-3 w-3" />
        </button>
      ) : null}
    </div>
  );
}

function OpenCodeCard({
  status,
  onStart,
  onStop,
  onRestart,
  busy,
}: {
  status: OpenCodeStatus;
  onStart: () => void;
  onStop: () => void;
  onRestart: () => void;
  busy: boolean;
}) {
  const dot = status.connected
    ? 'bg-emerald-400'
    : status.starting
      ? 'bg-amber-400 animate-pulse'
      : 'bg-red-400';
  const label = status.connected
    ? 'OpenCode conectado'
    : status.starting
      ? 'OpenCode iniciando…'
      : 'OpenCode desconectado';

  return (
    <div className="rounded-lg border border-gray-700 bg-gray-800 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
          <span className="truncate text-sm font-semibold text-gray-100">{label}</span>
          {status.version ? (
            <span className="text-xs text-gray-400">v{status.version}</span>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {status.enabled && status.managed ? (
            <>
              <Button size="sm" variant="gray" icon={HiPlay} onClick={onStart} loading={busy} disabled={status.connected}>
                Iniciar
              </Button>
              <Button size="sm" variant="gray" icon={HiRefresh} onClick={onRestart} loading={busy}>
                Reiniciar
              </Button>
              <Button size="sm" variant="danger" icon={HiXCircle} onClick={onStop} loading={busy} disabled={!status.connected}>
                Detener
              </Button>
            </>
          ) : null}
        </div>
      </div>
      <div className="mt-3 grid gap-1 text-xs text-gray-400 sm:grid-cols-2">
        <p>
          Agente: <span className="text-gray-200">{status.agent}</span>
        </p>
        <p className="truncate">
          Modelo: <span className="text-gray-200">{status.model}</span>
        </p>
        <p>
          Visión: <span className={status.vision ? 'text-emerald-300' : 'text-amber-300'}>{status.vision ? 'sí' : 'no'}</span>
        </p>
        <p className="truncate">
          Workspace: <span className="text-gray-200">{status.workspaceName}</span>
        </p>
      </div>
      {!status.enabled ? (
        <p className="mt-3 text-xs text-amber-300">
          El importador está deshabilitado. Define IMPORTADOR_ENABLED=true para usarlo.
        </p>
      ) : null}
      {status.lastError ? (
        <p className="mt-3 rounded-md border border-amber-700/40 bg-amber-950/30 p-2 text-xs text-amber-200">
          {status.lastError}
        </p>
      ) : null}
    </div>
  );
}

function Mensaje({ mensaje }: { mensaje: MensajeBorrador }) {
  const esUsuario = mensaje.role === 'user';
  const esSistema = mensaje.role === 'system';
  const attachments = mensaje.attachmentIds.length;
  return (
    <div className={`flex ${esUsuario ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[92%] rounded-lg border px-3 py-2 text-sm ${
          esSistema
            ? 'border-amber-700/50 bg-amber-950/30 text-amber-100'
            : esUsuario
              ? 'border-primary/40 bg-primary/20 text-gray-100'
              : 'border-gray-700 bg-gray-800 text-gray-100'
        }`}
      >
        <div className="mb-1 flex items-center gap-2 text-[11px] uppercase tracking-wide text-gray-400">
          <span>{esUsuario ? 'Tú' : esSistema ? 'Sistema' : 'Agente'}</span>
          <span>{formatoFecha(mensaje.createdAt)}</span>
        </div>
        <div className="whitespace-pre-wrap break-words">{mensaje.text}</div>
        {attachments > 0 ? (
          <p className="mt-2 text-xs text-gray-400">
            {attachments} foto(s) adjunta(s)
          </p>
        ) : null}
      </div>
    </div>
  );
}

function NuevoBorradorModal({
  open,
  onClose,
  onCreate,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (body: CrearBorradorBody) => void;
  loading: boolean;
}) {
  const [mode, setMode] = useState<ModoTrabajoImportador>('new');
  const [name, setName] = useState('');
  const [initialMessage, setInitialMessage] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedProduct, setSelectedProduct] =
    useState<ProductoOpcionImportador | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const productos = useProductosImportador(debouncedSearch);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const seleccionarProducto = (producto: ProductoOpcionImportador) => {
    setSelectedProduct(producto);
    setLocalError(null);
    if (mode === 'existing-copy') {
      setName(`${producto.nombre} (copia)`);
    }
  };

  const crear = () => {
    setLocalError(null);
    const result = validarCreacionBorrador({
      mode,
      name,
      initialMessage,
      productId: selectedProduct?.idProducto ?? null,
    });
    if (!result.ok) {
      setLocalError(result.error);
      return;
    }
    onCreate(result.body);
  };

  const requiereProducto = mode !== 'new';
  const productosLista = productos.data ?? [];

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title="Nuevo borrador de producto"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="gray" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button
            icon={HiPlus}
            onClick={crear}
            loading={loading}
            disabled={!name.trim() || (requiereProducto && !selectedProduct)}
          >
            Crear borrador
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <p className="mb-2 text-sm font-medium text-gray-700">Modo de trabajo</p>
          <div className="space-y-2">
            {MODOS_TRABAJO.map((option) => {
              const activo = option.value === mode;
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-start gap-2 rounded-md border p-2.5 ${
                    activo
                      ? 'border-primary bg-primary/10'
                      : 'border-gray-300 bg-white/60 hover:bg-white/80'
                  }`}
                >
                  <input
                    type="radio"
                    name="modo-trabajo-importador"
                    value={option.value}
                    checked={activo}
                    onChange={() => {
                      setMode(option.value);
                      setLocalError(null);
                    }}
                    className="mt-1"
                  />
                  <span>
                    <span className="block text-sm font-medium text-gray-800">
                      {option.label}
                    </span>
                    <span className="block text-xs text-gray-600">
                      {option.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {requiereProducto ? (
          <div className="space-y-2">
            <Input
              label={
                mode === 'reference'
                  ? 'Buscar producto activo de referencia'
                  : 'Buscar producto activo original'
              }
              value={search}
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                setSearch(event.target.value)
              }
              placeholder="Escribe el nombre del producto…"
              icon={<HiSearch className="h-4 w-4" />}
              maxLength={100}
            />
            <div className="max-h-52 overflow-y-auto rounded-md border border-gray-300 bg-white/70">
              {productos.isLoading ? (
                <div className="p-3">
                  <Loader size="sm" text="Buscando productos activos…" />
                </div>
              ) : productos.isError ? (
                <p className="p-3 text-xs text-red-700">
                  No se pudieron consultar los productos activos.
                </p>
              ) : productosLista.length === 0 ? (
                <p className="p-3 text-xs text-gray-600">
                  No se encontraron productos activos con esa búsqueda.
                </p>
              ) : (
                <ul className="divide-y divide-gray-200">
                  {productosLista.map((producto) => {
                    const seleccionado =
                      selectedProduct?.idProducto === producto.idProducto;
                    return (
                      <li key={producto.idProducto}>
                        <button
                          type="button"
                          onClick={() => seleccionarProducto(producto)}
                          className={`w-full px-3 py-2 text-left text-xs ${
                            seleccionado
                              ? 'bg-primary/15 text-gray-900'
                              : 'text-gray-700 hover:bg-gray-100'
                          }`}
                        >
                          <span className="block font-medium">
                            #{producto.idProducto} · {producto.nombre}
                          </span>
                          <span className="block text-[11px] text-gray-500">
                            {producto.categoria.nombre}
                            {producto.atributoPrincipal
                              ? ` · eje: ${producto.atributoPrincipal}`
                              : ' · sin atributo principal'}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            {selectedProduct ? (
              <div className="rounded-md border border-primary/40 bg-primary/10 p-2.5 text-xs text-gray-800">
                <p className="font-medium">
                  {mode === 'reference'
                    ? 'Producto de referencia seleccionado'
                    : 'Producto original seleccionado'}
                  : #{selectedProduct.idProducto} · {selectedProduct.nombre}
                </p>
                <p className="mt-0.5 text-gray-600">
                  {selectedProduct.categoria.nombre} · slug {selectedProduct.slug}
                  {selectedProduct.atributoPrincipal
                    ? ` · eje ${selectedProduct.atributoPrincipal}`
                    : ' · sin atributo principal'}
                </p>
                <p className="mt-1 text-gray-600">
                  {mode === 'reference'
                    ? 'Se creará un producto nuevo e independiente usando estos datos solo como referencia. El original no se modifica.'
                    : 'Se creará una copia editable local. El producto original no se modifica.'}
                </p>
              </div>
            ) : (
              <p className="text-xs text-gray-600">
                {mode === 'reference'
                  ? 'Selecciona un producto activo como referencia para el producto nuevo.'
                  : 'Selecciona un producto activo para crear una copia editable local.'}
              </p>
            )}
          </div>
        ) : null}

        <Input
          label="Nombre provisional"
          value={name}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setName(event.target.value)}
          placeholder={
            mode === 'existing-copy'
              ? 'Ej.: Globo látex rojo (copia)'
              : 'Ej.: Vasos descartables 200 ml'
          }
          required
          maxLength={150}
        />
        <Textarea
          label="Mensaje inicial"
          value={initialMessage}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setInitialMessage(event.target.value)}
          placeholder={
            mode === 'reference'
              ? 'Ej.: Crea un producto similar al producto seleccionado, pero con colores diferentes.'
              : mode === 'existing-copy'
                ? 'Ej.: Conserva las variantes y cambia solo la descripción.'
                : 'Ej.: Quiero completar este producto. Tengo fotos de referencia y quiero manejar color y capacidad.'
          }
          rows={4}
          maxLength={5000}
        />
        {localError ? <Alert type="danger">{localError}</Alert> : null}
        <p className="text-xs text-gray-500">
          El borrador se guarda en disco. Ningún modo publica ni modifica el catálogo definitivo.
        </p>
      </div>
    </Modal>
  );
}

function DetalleBorrador({
  draft,
  status,
  onDeleted,
  onStartOpenCode,
  onStopOpenCode,
  onRestartOpenCode,
  openCodeBusy,
}: {
  draft: Borrador;
  status: OpenCodeStatus;
  onDeleted: () => void;
  onStartOpenCode: () => void;
  onStopOpenCode: () => void;
  onRestartOpenCode: () => void;
  openCodeBusy: boolean;
}) {
  const navigate = useNavigate();
  const actualizar = useActualizarBorrador();
  const subir = useSubirAdjunto();
  const eliminarAdjunto = useEliminarAdjunto();
  const crearSesion = useCrearSesion();
  const enviar = useEnviarMensaje();
  const cancelar = useCancelarOperacion();

  const [nombre, setNombre] = useState(draft.name);
  const [mensajeInicial, setMensajeInicial] = useState(draft.initialMessage);
  const [texto, setTexto] = useState('');
  const [seleccionados, setSeleccionados] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [vista, setVista] = useState<'chat' | 'propuesta' | 'actual'>('chat');
  const [confirmDeleteAttachment, setConfirmDeleteAttachment] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const savedRef = useRef({ name: draft.name, initialMessage: draft.initialMessage });
  const revisionRef = useRef(draft.revision);

  useEffect(() => {
    revisionRef.current = draft.revision;
  }, [draft.revision]);

  useEffect(() => {
    const limpioNombre = nombre.trim();
    if (!limpioNombre) return;
    if (limpioNombre === savedRef.current.name && mensajeInicial === savedRef.current.initialMessage) {
      return;
    }
    const timer = setTimeout(() => {
      actualizar.mutate(
        {
          id: draft.id,
          body: {
            name: limpioNombre,
            initialMessage: mensajeInicial,
            revision: revisionRef.current,
          },
        },
        {
          onSuccess: (guardado) => {
            savedRef.current = { name: guardado.name, initialMessage: guardado.initialMessage };
            revisionRef.current = guardado.revision;
            setError(null);
          },
          onError: (mutationError) => setError(mensajeErrorApi(mutationError, 'No se pudo guardar el borrador.')),
        },
      );
    }, 800);
    return () => clearTimeout(timer);
  }, [nombre, mensajeInicial, draft.id, actualizar]);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
  }, [draft.messages.length, draft.status]);

  const enviarMensaje = (text: string) => {
    const limpio = text.trim();
    if (!limpio) return;
    setError(null);
    enviar.mutate(
      {
        id: draft.id,
        body: { text: limpio, attachmentIds: seleccionados },
      },
      {
        onSuccess: () => {
          setTexto('');
          setSeleccionados([]);
        },
        onError: (mutationError) =>
          setError(mensajeErrorApi(mutationError, 'No se pudo enviar el mensaje a OpenCode.')),
      },
    );
  };

  const subirArchivo = (file: File) => {
    setError(null);
    if (!TIPOS_PERMITIDOS.includes(file.type)) {
      setError('La imagen debe ser JPEG, PNG o WebP.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('La imagen supera el máximo de 10 MB.');
      return;
    }
    const existentes = new Set(draft.attachments.map((attachment) => attachment.id));
    subir.mutate(
      { id: draft.id, file },
      {
        onSuccess: (actualizado) => {
          const nuevo = actualizado.attachments.find((attachment) => !existentes.has(attachment.id));
          if (nuevo) setSeleccionados((prev) => [...prev, nuevo.id]);
        },
        onError: (mutationError) =>
          setError(mensajeErrorApi(mutationError, 'No se pudo adjuntar la imagen.')),
      },
    );
  };

  const eliminar = () => {
    onDeleted();
  };

  const puedeEnviar =
    status.connected &&
    status.modelAvailable &&
    draft.status !== 'thinking' &&
    texto.trim().length > 0 &&
    (!seleccionados.length || status.vision);

  const workMode = draft.workMode ?? 'new';
  const selectedProduct =
    workMode === 'reference'
      ? draft.referenceProduct
      : workMode === 'existing-copy'
        ? draft.originalProduct
        : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            size="sm"
            variant="gray"
            icon={HiArrowLeft}
            onClick={() => navigate('/admin/importador')}
            className="lg:hidden"
          >
            Volver
          </Button>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-gray-100">{draft.name}</h2>
            <p className="text-xs text-gray-400">
              Creado {formatoFecha(draft.createdAt)} · Actualizado {formatoFecha(draft.updatedAt)} · Revisión {draft.revision}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={draft.status === 'thinking' ? 'warning' : draft.status === 'error' ? 'danger' : 'success'}>
            {draft.status === 'thinking' ? 'Procesando' : draft.status === 'error' ? 'Error' : 'Listo'}
          </Badge>
          <Button size="sm" variant="danger" icon={HiTrash} onClick={eliminar}>
            Eliminar
          </Button>
        </div>
      </div>

      <div className="rounded-md border border-gray-700 bg-gray-800 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={workMode === 'new' ? 'gray' : 'info'} size="sm">
            Modo: {etiquetaModoTrabajo(workMode)}
          </Badge>
          {workMode === 'new' ? (
            <span className="text-xs text-gray-400">
              Producto nuevo sin producto de referencia u original.
            </span>
          ) : selectedProduct ? (
            <span className="text-xs text-gray-300">
              {workMode === 'reference' ? 'Producto de referencia' : 'Producto original'}:
              {' '}
              <span className="font-medium text-gray-100">
                #{selectedProduct.idProducto} · {selectedProduct.nombre}
              </span>
            </span>
          ) : (
            <span className="text-xs text-amber-300">
              No hay snapshot de producto seleccionado en este borrador.
            </span>
          )}
        </div>
        {selectedProduct ? (
          <p className="mt-1.5 text-xs text-gray-400">
            {selectedProduct.categoria
              ? `Categoría: ${selectedProduct.categoria.nombre} · `
              : ''}
            {selectedProduct.atributoPrincipal
              ? `Atributo principal: ${selectedProduct.atributoPrincipal.nombre} · `
              : 'Sin atributo principal · '}
            {workMode === 'existing-copy'
              ? 'Copia local editable; el producto original no se modifica.'
              : 'Referencia de solo lectura; el producto original no se modifica.'}
          </p>
        ) : null}
        {selectedProduct ? (
          <Button
            size="sm"
            variant="gray"
            className="mt-2"
            onClick={() => setVista('actual')}
          >
            Ver estado actual del producto
          </Button>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Nombre provisional"
          value={nombre}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setNombre(event.target.value)}
          dark
          maxLength={150}
          helperText="Se guarda automáticamente."
        />
        <div className="rounded-md border border-gray-700 bg-gray-800 p-3">
          <p className="text-xs font-medium text-gray-300">Sesión de OpenCode</p>
          <p className="mt-1 truncate text-xs text-gray-400">
            {draft.sessionId ? draft.sessionId : 'Todavía no se creó una sesión.'}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {!draft.sessionId ? (
              <Button
                size="sm"
                variant="gray"
                icon={HiChatAlt2}
                onClick={() => crearSesion.mutate(draft.id, {
                  onError: (mutationError) => setError(mensajeErrorApi(mutationError, 'No se pudo crear la sesión.')),
                })}
                loading={crearSesion.isPending}
                disabled={!status.connected}
              >
                Iniciar sesión
              </Button>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
                <HiStatusOnline className="h-4 w-4" /> Sesión activa
              </span>
            )}
          </div>
        </div>
      </div>

      <Textarea
        label="Mensaje inicial del borrador"
        value={mensajeInicial}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setMensajeInicial(event.target.value)}
        dark
        rows={2}
        maxLength={5000}
      />
      <p className="-mt-2 text-xs text-gray-500">
        Contexto de partida; puedes enviarlo o escribir otro mensaje.
      </p>

      {error ? (
        <Alert type="danger" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      ) : null}
      {draft.lastError ? (
        <Alert type="warning" onDismiss={() => undefined}>
          {draft.lastError}
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-700 pb-2">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setVista('chat')}
            className={`rounded-md px-3 py-2 text-sm font-medium ${
              vista === 'chat'
                ? 'bg-primary/20 text-primary-light'
                : 'text-gray-400 hover:bg-gray-700/50 hover:text-gray-200'
            }`}
          >
            Conversación
          </button>
          <button
            type="button"
            onClick={() => setVista('propuesta')}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${
              vista === 'propuesta'
                ? 'bg-primary/20 text-primary-light'
                : 'text-gray-400 hover:bg-gray-700/50 hover:text-gray-200'
            }`}
          >
            <HiSparkles className="h-4 w-4" />
            Propuesta
            {draft.structuredProposal ? (
              <span className="rounded-full bg-gray-700 px-1.5 text-[11px] text-gray-200">
                {draft.structuredProposal.attributes.length +
                  draft.structuredProposal.variants.length +
                  draft.structuredProposal.presentations.length}
              </span>
            ) : null}
          </button>
          {selectedProduct ? (
            <button
              type="button"
              onClick={() => setVista('actual')}
              className={`rounded-md px-3 py-2 text-sm font-medium ${
                vista === 'actual'
                  ? 'bg-primary/20 text-primary-light'
                  : 'text-gray-400 hover:bg-gray-700/50 hover:text-gray-200'
              }`}
            >
              Estado actual
            </button>
          ) : null}
        </div>
        {draft.structuredProposal && vista === 'chat' ? (
          <Button size="sm" variant="gray" icon={HiSparkles} onClick={() => setVista('propuesta')}>
            Revisar propuesta
          </Button>
        ) : null}
      </div>

      {vista === 'chat' ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-gray-700 bg-gray-900">
        <div ref={scrollRef} className="min-h-[220px] flex-1 space-y-3 overflow-y-auto p-3">
          {draft.messages.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-700 bg-gray-800/60 p-4">
              <p className="text-sm font-medium text-gray-200">Conversación sin iniciar</p>
              <p className="mt-1 text-sm text-gray-400">
                {draft.initialMessage || 'Escribe un mensaje o carga el mensaje inicial del borrador.'}
              </p>
              {draft.initialMessage ? (
                <Button
                  size="sm"
                  className="mt-3"
                  icon={HiPlay}
                  onClick={() => enviarMensaje(draft.initialMessage)}
                  loading={enviar.isPending}
                  disabled={!status.connected || !status.modelAvailable}
                >
                  Enviar mensaje inicial
                </Button>
              ) : null}
            </div>
          ) : (
            draft.messages.map((mensaje) => (
              <Mensaje key={mensaje.id} mensaje={mensaje} />
            ))
          )}
          {draft.status === 'thinking' ? (
            <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm text-gray-200">
              <Loader size="sm" showText={false} />
              <span>OpenCode está trabajando…</span>
              <Button
                size="sm"
                variant="danger"
                icon={HiXCircle}
                onClick={() => cancelar.mutate(draft.id, {
                  onError: (mutationError) => setError(mensajeErrorApi(mutationError, 'No se pudo cancelar.')),
                })}
                loading={cancelar.isPending}
              >
                Cancelar
              </Button>
            </div>
          ) : null}
        </div>

        <div className="border-t border-gray-700 bg-gray-800 p-3">
          {draft.attachments.length > 0 ? (
            <div className="mb-3">
              <p className="mb-2 flex items-center gap-2 text-xs font-medium text-gray-300">
                <HiPhotograph className="h-4 w-4" /> Fotos del borrador
                <span className="text-gray-500">({draft.attachments.length})</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {draft.attachments.map((attachment) => (
                  <AttachmentThumb
                    key={attachment.id}
                    draftId={draft.id}
                    attachment={attachment}
                    selected={seleccionados.includes(attachment.id)}
                    onToggle={() =>
                      setSeleccionados((prev) =>
                        prev.includes(attachment.id)
                          ? prev.filter((id) => id !== attachment.id)
                          : [...prev, attachment.id],
                      )
                    }
                    removable
                    onRemove={() => setConfirmDeleteAttachment(attachment.id)}
                  />
                ))}
              </div>
              <p className="mt-1 text-[11px] text-gray-500">
                Toca una foto para incluirla en el próximo mensaje.
              </p>
            </div>
          ) : null}

          <div className="flex items-end gap-2">
            <Textarea
              value={texto}
              onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setTexto(event.target.value)}
              placeholder={
                status.connected
                  ? 'Escribe la información del producto o una pregunta…'
                  : 'OpenCode no está conectado. Puedes seguir editando el borrador.'
              }
              rows={2}
              dark
              disabled={!status.connected}
              onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  if (puedeEnviar) enviarMensaje(texto);
                }
              }}
            />
            <input
              ref={fileRef}
              type="file"
              accept={TIPOS_PERMITIDOS.join(',')}
              className="hidden"
              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                const file = event.target.files?.[0];
                if (file) subirArchivo(file);
                event.target.value = '';
              }}
            />
            <Button
              variant="gray"
              size="icon"
              icon={HiPaperClip}
              aria-label="Adjuntar fotografía"
              title="Adjuntar fotografía"
              onClick={() => fileRef.current?.click()}
              loading={subir.isPending}
            />
            <Button
              variant="primary"
              size="icon"
              icon={HiChatAlt2}
              aria-label="Enviar mensaje"
              title={puedeEnviar ? 'Enviar mensaje' : 'Completa el mensaje o espera'}
              onClick={() => enviarMensaje(texto)}
              loading={enviar.isPending}
              disabled={!puedeEnviar}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500">
            <span>
              {seleccionados.length > 0
                ? `${seleccionados.length} foto(s) se enviarán con el mensaje.`
                : 'Adjunta fotos JPEG, PNG o WebP (máx. 10 MB).'}
            </span>
            <span>{status.vision ? 'El modelo puede analizar imágenes.' : 'El modelo actual no acepta imágenes.'}</span>
          </div>
        </div>
      </div>
      ) : vista === 'actual' && selectedProduct ? (
        <EstadoProductoSnapshot
          snapshot={selectedProduct}
          role={workMode === 'reference' ? 'reference' : 'existing-copy'}
        />
      ) : (
        <PropuestaEditor draft={draft} opencode={status} />
      )}

      <OpenCodeCard
        status={status}
        onStart={onStartOpenCode}
        onStop={onStopOpenCode}
        onRestart={onRestartOpenCode}
        busy={openCodeBusy}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmDeleteAttachment)}
        title="Quitar fotografía"
        message="La fotografía se eliminará del borrador. No se borra nada del catálogo."
        onConfirm={() => {
          if (confirmDeleteAttachment) {
            const attachmentId = confirmDeleteAttachment;
            setSeleccionados((prev) => prev.filter((id) => id !== attachmentId));
            eliminarAdjunto.mutate(
              { id: draft.id, attachmentId },
              {
                onError: (mutationError) =>
                  setError(mensajeErrorApi(mutationError, 'No se pudo quitar la fotografía.')),
              },
            );
          }
          setConfirmDeleteAttachment(null);
        }}
        onCancel={() => setConfirmDeleteAttachment(null)}
      />
    </div>
  );
}

export default function ImportadorPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { data: status, isLoading: statusLoading } = useOpenCodeStatus();
  const { data: borradores = [], isLoading: listLoading, isError: listError } = useBorradores();
  const { data: draft, isLoading: draftLoading, isError: draftError } = useBorrador(id ?? null);
  const crear = useCrearBorrador();
  const eliminar = useEliminarBorrador();
  const iniciar = useIniciarOpenCode();
  const detener = useDetenerOpenCode();
  const reiniciar = useReiniciarOpenCode();

  const [nuevoOpen, setNuevoOpen] = useState(false);
  const [eliminarId, setEliminarId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openCodeBusy = iniciar.isPending || detener.isPending || reiniciar.isPending;

  const onStart = () => {
    setError(null);
    iniciar.mutate(undefined, {
      onError: (mutationError) => setError(mensajeErrorApi(mutationError, 'No se pudo iniciar OpenCode.')),
    });
  };
  const onStop = () => {
    setError(null);
    detener.mutate(undefined, {
      onError: (mutationError) => setError(mensajeErrorApi(mutationError, 'No se pudo detener OpenCode.')),
    });
  };
  const onRestart = () => {
    setError(null);
    reiniciar.mutate(undefined, {
      onError: (mutationError) => setError(mensajeErrorApi(mutationError, 'No se pudo reiniciar OpenCode.')),
    });
  };

  const crearNuevo = (body: CrearBorradorBody) => {
    setError(null);
    crear.mutate(
      body,
      {
        onSuccess: (nuevo) => {
          setNuevoOpen(false);
          navigate(`/admin/importador/${nuevo.id}`);
        },
        onError: (mutationError) => setError(mensajeErrorApi(mutationError, 'No se pudo crear el borrador.')),
      },
    );
  };

  const confirmarEliminar = () => {
    if (!eliminarId) return;
    setError(null);
    eliminar.mutate(eliminarId, {
      onSuccess: () => {
        if (id === eliminarId) navigate('/admin/importador');
        setEliminarId(null);
      },
      onError: (mutationError) => {
        setError(mensajeErrorApi(mutationError, 'No se pudo eliminar el borrador.'));
        setEliminarId(null);
      },
    });
  };

  return (
    <div className="min-h-full bg-gray-900 text-gray-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">Importador de productos</p>
            <h1 className="mt-1 text-2xl font-bold text-gray-100">Borradores locales + OpenCode</h1>
            <p className="mt-1 max-w-2xl text-sm text-gray-400">
              Conversa con el agente, adjunta fotografías y conserva el contexto. Nada se inserta en el catálogo todavía.
            </p>
          </div>
          <Button icon={HiPlus} onClick={() => setNuevoOpen(true)}>
            Nuevo borrador
          </Button>
        </header>

        {error ? (
          <Alert type="danger" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        ) : null}

        {statusLoading || !status ? (
          <div className="rounded-lg border border-gray-700 bg-gray-800 p-4">
            <Loader size="sm" text="Consultando OpenCode…" />
          </div>
        ) : (
          <OpenCodeCard
            status={status}
            onStart={onStart}
            onStop={onStop}
            onRestart={onRestart}
            busy={openCodeBusy}
          />
        )}

        <div className="grid min-h-[520px] gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="flex min-h-0 flex-col rounded-lg border border-gray-700 bg-gray-800">
            <div className="flex items-center justify-between border-b border-gray-700 px-3 py-2">
              <h2 className="text-sm font-semibold text-gray-200">Borradores</h2>
              <span className="text-xs text-gray-500">{borradores.length}</span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {listLoading ? (
                <Loader size="sm" text="Cargando borradores…" />
              ) : listError ? (
                <p className="p-2 text-sm text-red-300">No se pudieron cargar los borradores.</p>
              ) : borradores.length === 0 ? (
                <div className="rounded-md border border-dashed border-gray-700 p-4 text-center">
                  <HiChatAlt2 className="mx-auto h-8 w-8 text-gray-600" />
                  <p className="mt-2 text-sm text-gray-400">Todavía no hay borradores.</p>
                  <Button size="sm" className="mt-3" icon={HiPlus} onClick={() => setNuevoOpen(true)}>
                    Crear el primero
                  </Button>
                </div>
              ) : (
                <ul className="space-y-1">
                  {borradores.map((item) => {
                    const activo = item.id === id;
                    const estado = estadoBorrador(item.status);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/importador/${item.id}`)}
                          className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${
                            activo
                              ? 'border-primary/60 bg-primary/20'
                              : 'border-transparent hover:border-gray-600 hover:bg-gray-700/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-100">{item.name}</span>
                            <Badge variant={estado.variant} size="sm">
                              {estado.label}
                            </Badge>
                          </div>
                          <p className="mt-1 flex items-center gap-2 text-[11px] text-gray-400">
                            <span>{formatoFecha(item.updatedAt)}</span>
                            <span>·</span>
                            <span>{item.messageCount} msg</span>
                            {item.attachmentCount > 0 ? (
                              <>
                                <span>·</span>
                                <span>{item.attachmentCount} foto(s)</span>
                              </>
                            ) : null}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="border-t border-gray-700 p-2">
              <Button
                variant="gray"
                size="sm"
                className="w-full"
                icon={HiPlus}
                onClick={() => setNuevoOpen(true)}
              >
                Nuevo borrador
              </Button>
            </div>
          </aside>

          <section className="flex min-h-0 flex-col rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
            {!id ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-gray-700 p-8 text-center">
                <HiChatAlt2 className="h-10 w-10 text-gray-600" />
                <h2 className="mt-3 text-lg font-semibold text-gray-200">Selecciona o crea un borrador</h2>
                <p className="mt-1 max-w-md text-sm text-gray-400">
                  Cada borrador conserva su conversación, sus fotos y su sesión de OpenCode en disco.
                </p>
                <Button className="mt-4" icon={HiPlus} onClick={() => setNuevoOpen(true)}>
                  Nuevo borrador
                </Button>
              </div>
            ) : draftLoading ? (
              <Loader text="Cargando borrador…" />
            ) : draftError || !draft ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <HiExclamationCircle className="h-10 w-10 text-red-400" />
                <p className="mt-2 text-sm text-gray-300">No se encontró el borrador.</p>
                <Button className="mt-4" variant="gray" icon={HiArrowLeft} onClick={() => navigate('/admin/importador')}>
                  Volver a la lista
                </Button>
              </div>
            ) : (
              <DetalleBorrador
                key={draft.id}
                draft={draft}
                status={status ?? {
                  enabled: false,
                  managed: false,
                  connected: false,
                  starting: false,
                  version: null,
                  agent: '',
                  model: '',
                  modelAvailable: false,
                  vision: false,
                  workspaceName: '',
                  lastError: 'OpenCode no está disponible.',
                }}
                onDeleted={() => setEliminarId(draft.id)}
                onStartOpenCode={onStart}
                onStopOpenCode={onStop}
                onRestartOpenCode={onRestart}
                openCodeBusy={openCodeBusy}
              />
            )}
          </section>
        </div>

        {borradores.length > 0 && id && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setEliminarId(id)}
              className="inline-flex items-center gap-1 text-xs text-red-300 hover:text-red-200"
            >
              <HiTrash className="h-3.5 w-3.5" /> Eliminar este borrador
            </button>
          </div>
        )}
      </div>

      {nuevoOpen ? (
        <NuevoBorradorModal
          open={nuevoOpen}
          onClose={() => setNuevoOpen(false)}
          onCreate={crearNuevo}
          loading={crear.isPending}
        />
      ) : null}

      <ConfirmDialog
        isOpen={Boolean(eliminarId)}
        title="Eliminar borrador"
        message="Se eliminarán el borrador, su conversación y sus fotos temporales. Esta acción no se puede deshacer."
        onConfirm={confirmarEliminar}
        onCancel={() => setEliminarId(null)}
      />
    </div>
  );
}
