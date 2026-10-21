// Listado de pedidos en el panel admin con filtro por estado, paginación
// y detalle expandido (GET /pedidos/:id).

import { useState } from 'react';
import { HiChevronDown, HiChevronRight, HiCheckCircle } from 'react-icons/hi';
import {
  usePedidosAdmin,
  usePedidoAdmin,
  useConfirmarPedido,
  useEntregarPedido,
  useCancelarPedido,
} from '../../hooks/admin/usePedidosAdmin';
import type {
  EstadoPedido,
  MetodoEntregaPedido,
  PedidoAdminDetalle,
  PedidoAdminResumen,
  PedidoDetalleAdmin,
} from '../../services/admin/pedido.api';
import { mensajeErrorApi } from '../../utils/apiError';
import ItemPedidoRow from '../../components/pedidos/ItemPedidoRow';
import Badge from '../../components/ui/Badge/Badge';
import Button from '../../components/ui/Button/Button';
import Loader from '../../components/ui/Loader/Loader';
import Table from '../../components/ui/Table/Table';
import TableHead from '../../components/ui/Table/TableHead';
import TableBody from '../../components/ui/Table/TableBody';
import TableRow from '../../components/ui/Table/TableRow';
import TableCell from '../../components/ui/Table/TableCell';
import TableHeadCell from '../../components/ui/Table/TableHeadCell';
import Alert from '../../components/ui/Alert/Alert';
import Modal from '../../components/ui/Modal/Modal';

const LIMITE = 20;

const FILTROS: { key: EstadoPedido | 'TODOS'; label: string }[] = [
  { key: 'TODOS', label: 'Todos' },
  { key: 'PENDIENTE', label: 'Pendiente' },
  { key: 'CONFIRMADO', label: 'Confirmado' },
  { key: 'ENTREGADO', label: 'Entregado' },
  { key: 'CANCELADO', label: 'Cancelado' },
];

const colorEstado: Record<EstadoPedido, string> = {
  PENDIENTE: 'warning',
  CONFIRMADO: 'success',
  ENTREGADO: 'info',
  CANCELADO: 'danger',
};

function estadoLabel(estado: EstadoPedido) {
  switch (estado) {
    case 'CONFIRMADO':
      return 'Confirmado';
    case 'ENTREGADO':
      return 'Entregado';
    case 'CANCELADO':
      return 'Cancelado';
    default:
      return 'Pendiente';
  }
}

const metodoEntregaLabel: Record<MetodoEntregaPedido, string> = {
  PUNTO_ENTREGA: 'Punto de entrega',
  RECOJO_TIENDA: 'Recojo en tienda',
  DELIVERY: 'Delivery',
};

const metodoEntregaVariant: Record<MetodoEntregaPedido, string> = {
  PUNTO_ENTREGA: 'info',
  RECOJO_TIENDA: 'primary',
  DELIVERY: 'success',
};

function MetodoEntregaBadge({ metodoEntrega }: { metodoEntrega?: MetodoEntregaPedido | null }) {
  if (!metodoEntrega) {
    return <Badge variant="gray">Anterior</Badge>;
  }

  return (
    <Badge variant={metodoEntregaVariant[metodoEntrega]}>
      {metodoEntregaLabel[metodoEntrega]}
    </Badge>
  );
}

function DetalleEntrega({ pedido }: { pedido: PedidoAdminDetalle }) {
  const punto = (
    <>
      <p className="text-sm text-gray-200 break-words">
        <span className="font-medium text-gray-400">Punto: </span>
        {pedido.puntoEntregaNombre || 'Punto no registrado'}
      </p>
      {pedido.puntoEntregaReferencia ? (
        <p className="mt-1 text-sm text-gray-200 break-words">
          <span className="font-medium text-gray-400">Referencia: </span>
          {pedido.puntoEntregaReferencia}
        </p>
      ) : null}
    </>
  );

  if (pedido.metodoEntrega === 'PUNTO_ENTREGA' || pedido.metodoEntrega === 'RECOJO_TIENDA') {
    return (
      <div>
        <p className="mb-2 text-sm text-gray-200">
          <span className="font-medium text-gray-400">Método: </span>
          {metodoEntregaLabel[pedido.metodoEntrega]}
        </p>
        {punto}
      </div>
    );
  }

  if (pedido.metodoEntrega === 'DELIVERY') {
    return (
      <div>
        <p className="mb-2 text-sm text-gray-200">
          <span className="font-medium text-gray-400">Método: </span>
          Delivery
        </p>
        <p className="text-sm text-gray-200 break-words">
          <span className="font-medium text-gray-400">Zona: </span>
          {pedido.deliveryZona || 'No registrada'}
        </p>
        <p className="text-sm text-gray-200 break-words">
          <span className="font-medium text-gray-400">Dirección: </span>
          {pedido.deliveryDireccion || 'No registrada'}
        </p>
        {pedido.deliveryReferencia ? (
          <p className="text-sm text-gray-200 break-words">
            <span className="font-medium text-gray-400">Referencia: </span>
            {pedido.deliveryReferencia}
          </p>
        ) : null}
        <p className="mt-1 text-sm text-gray-200">
          <span className="font-medium text-gray-400">Teléfono: </span>
          {pedido.telefonoContacto}
        </p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-gray-200">Entrega anterior / método no registrado</p>
      {pedido.direccionEntrega ? (
        <p className="mt-1 text-sm text-gray-200 break-words">
          <span className="font-medium text-gray-400">Dirección registrada anteriormente: </span>
          {pedido.direccionEntrega}
        </p>
      ) : null}
      <p className="mt-1 text-sm text-gray-200">
        <span className="font-medium text-gray-400">Teléfono: </span>
        {pedido.telefonoContacto}
      </p>
    </div>
  );
}

function DetallePedidoExpandido({ idPedido }: { idPedido: number }) {
  const { data, isLoading, isError, error } = usePedidoAdmin(idPedido);

  if (isLoading) {
    return (
      <div className="flex justify-center py-4">
        <Loader size="md" showText={false} />
      </div>
    );
  }

  if (isError) {
    return (
      <p className="text-sm text-red-400">
        {mensajeErrorApi(error, 'No se pudo cargar el detalle del pedido.')}
      </p>
    );
  }

  if (!data) return null;

  const items = data.items ?? [];

  return (
    <div className="sticky left-0 w-[calc(100vw-4rem)] max-w-[56rem] space-y-4">
      <div>
        <h4 className="mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wide">
          Productos
        </h4>
        {items.length > 0 ? (
          <div className="space-y-3">
            {items.map((det: PedidoDetalleAdmin) => (
              <ItemPedidoRow key={det.idDetalle} detalle={det} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">Sin productos.</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="min-w-0 !whitespace-normal">
          <h4 className="mb-1 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            Entrega
          </h4>
          <DetalleEntrega pedido={data} />
        </div>
        <div className="min-w-0 !whitespace-normal">
          <h4 className="mb-1 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            Notas
          </h4>
          <p className="text-sm text-gray-200 break-words">
            {data.notas ? data.notas : '—'}
          </p>
          {data.motivoCancelacion ? (
            <p className="mt-2 text-sm text-gray-200 break-words">
              <span className="font-medium text-gray-400">Motivo de cancelación: </span>
              {data.motivoCancelacion}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex justify-end text-sm">
        <span className="font-semibold text-gray-400">Total: </span>
        <span className="ml-2 font-bold text-gray-100">
          Bs. {(Number(data.total) || 0).toFixed(2)}
        </span>
      </div>
    </div>
  );
}

export default function PedidosPage() {
  const [filtro, setFiltro] = useState<EstadoPedido | 'TODOS'>('TODOS');
  const [pagina, setPagina] = useState(1);
  const [expandido, setExpandido] = useState<Set<number>>(new Set());
  const [feedback, setFeedback] = useState<string | null>(null);
  const [accionError, setAccionError] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState<number | null>(null);
  const [motivo, setMotivo] = useState('');

  const confirmarMutation = useConfirmarPedido();
  const entregarMutation = useEntregarPedido();
  const cancelarMutation = useCancelarPedido();
  const accionEnCurso =
    confirmarMutation.isPending || entregarMutation.isPending || cancelarMutation.isPending;

  const { data, isLoading, isError, error } = usePedidosAdmin(
    pagina,
    filtro === 'TODOS' ? undefined : filtro,
  );

  const pedidos = data?.data ?? [];
  const total = data?.meta.total ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / LIMITE));

  const cambiarFiltro = (siguiente: EstadoPedido | 'TODOS') => {
    setFiltro(siguiente);
    setPagina(1);
    setFeedback(null);
    setAccionError(null);
  };

  const toggleExpandir = (id: number) => {
    setExpandido((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleConfirmar = (idPedido: number) => {
    setAccionError(null);
    confirmarMutation.mutate(idPedido, {
      onSuccess: () => setFeedback(`Pedido #${idPedido} confirmado.`),
      onError: (err) => setAccionError(mensajeErrorApi(err, 'No se pudo confirmar el pedido.')),
    });
  };

  const handleEntregar = (idPedido: number) => {
    setAccionError(null);
    entregarMutation.mutate(idPedido, {
      onSuccess: () => setFeedback(`Pedido #${idPedido} marcado como entregado.`),
      onError: (err) => setAccionError(mensajeErrorApi(err, 'No se pudo entregar el pedido.')),
    });
  };

  const abrirCancelacion = (idPedido: number) => {
    setAccionError(null);
    setMotivo('');
    setCancelando(idPedido);
  };

  const confirmarCancelacion = () => {
    if (cancelando === null) return;
    const idPedido = cancelando;
    const motivoLimpio = motivo.trim() || undefined;
    setAccionError(null);
    cancelarMutation.mutate(
      { idPedido, motivo: motivoLimpio },
      {
        onSuccess: () => {
          setCancelando(null);
          setMotivo('');
          setFeedback(`Pedido #${idPedido} cancelado.`);
        },
        onError: (err) => {
          setCancelando(null);
          setMotivo('');
          setAccionError(mensajeErrorApi(err, 'No se pudo cancelar el pedido.'));
        },
      },
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader size="xl" showText={false} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="w-full min-w-0 max-w-full">
        <h1 className="mb-6 text-2xl font-bold text-gray-100">Pedidos</h1>
        <Alert type="danger">{mensajeErrorApi(error, 'Error al cargar pedidos.')}</Alert>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 max-w-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold text-gray-100">Pedidos</h1>
        <p className="text-sm text-gray-400">{total} pedido(s)</p>
      </div>

      {/* Tabs de filtro por estado (server-side) */}
      <div className="flex flex-wrap gap-2 mb-6">
        {FILTROS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => cambiarFiltro(f.key)}
            className={`min-w-0 max-w-full rounded-md border px-3 py-1.5 text-center text-sm font-medium leading-5 transition-colors ${
              filtro === f.key
                ? 'bg-primary text-white border-primary'
                : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {feedback && (
        <Alert
          type="success"
          className="mb-4"
          icon={<HiCheckCircle className="h-5 w-5" />}
          onDismiss={() => setFeedback(null)}
        >
          {feedback}
        </Alert>
      )}

      {accionError && (
        <Alert type="danger" className="mb-4" onDismiss={() => setAccionError(null)}>
          {accionError}
        </Alert>
      )}

      {/*
        Contenedor con scroll horizontal (funciona con el dedo en móvil).
        - w-full + max-w-full + min-w-0: no se estira con el contenido.
        - [&_table]:w-max: la tabla toma el ancho de su contenido y el
          contenedor hace scroll, en lugar de comprimir las columnas.
      */}
      <div
        className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-lg border border-gray-700 [-webkit-overflow-scrolling:touch] [touch-action:pan-x_pan-y]"
      >
        <div className="w-full sm:w-max sm:min-w-full [&_table]:w-full [&_table]:table-fixed sm:[&_table]:w-max sm:[&_table]:min-w-full [&_th]:whitespace-nowrap [&_th]:px-2 [&_td]:px-2 sm:[&_th]:px-4 sm:[&_td]:px-4 sm:[&_td]:whitespace-nowrap">
          <Table dark>
            <TableHead dark>
              <TableRow dark>
                <TableHeadCell className="w-[10%] px-1 lg:w-auto">{''}</TableHeadCell>
                <TableHeadCell className="hidden lg:table-cell">N° Pedido</TableHeadCell>
                <TableHeadCell className="w-[40%] px-1 lg:w-auto lg:px-4">Cliente</TableHeadCell>
                <TableHeadCell className="hidden lg:table-cell">Fecha</TableHeadCell>
                <TableHeadCell className="w-[23%] px-1 lg:w-auto lg:px-4">Total</TableHeadCell>
                <TableHeadCell className="hidden lg:table-cell">Entrega</TableHeadCell>
                <TableHeadCell className="w-[27%] px-1 lg:w-auto lg:px-4">Estado</TableHeadCell>
              </TableRow>
            </TableHead>

            <TableBody dark>
              {pedidos.map((pedido: PedidoAdminResumen) => {
                const estaExpandido = expandido.has(pedido.idPedido);
                return (
                  <FragmentPedido
                    key={pedido.idPedido}
                    pedido={pedido}
                    estaExpandido={estaExpandido}
                    onToggle={() => toggleExpandir(pedido.idPedido)}
                    onConfirmar={handleConfirmar}
                    onEntregar={handleEntregar}
                    onCancelar={abrirCancelacion}
                    accionEnCurso={accionEnCurso}
                    confirmarPendiente={confirmarMutation.isPending}
                    entregarPendiente={entregarMutation.isPending}
                    cancelarPendiente={cancelarMutation.isPending}
                  />
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {pedidos.length === 0 && (
        <p className="py-12 text-center text-gray-500">
          {filtro === 'TODOS' ? 'No hay pedidos todavía.' : 'No hay pedidos con este estado.'}
        </p>
      )}

      {total > LIMITE && (
        <nav className="mt-6 flex flex-wrap items-center justify-between gap-3" aria-label="Paginación de pedidos">
          <p className="text-sm text-gray-400">
            Página {pagina} de {totalPaginas}
          </p>
          <div className="flex gap-2">
            <Button
              variant="light"
              size="sm"
              disabled={pagina <= 1}
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
            >
              Anterior
            </Button>
            <Button
              variant="light"
              size="sm"
              disabled={pagina >= totalPaginas}
              onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
            >
              Siguiente
            </Button>
          </div>
        </nav>
      )}

      <Modal
        isOpen={cancelando !== null}
        onClose={() => (accionEnCurso ? undefined : setCancelando(null))}
        title={cancelando !== null ? `Cancelar pedido #${cancelando}` : 'Cancelar pedido'}
        footer={
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setCancelando(null)} disabled={accionEnCurso}>
              Volver
            </Button>
            <Button
              variant="danger"
              onClick={confirmarCancelacion}
              loading={cancelarMutation.isPending}
              disabled={accionEnCurso}
            >
              Cancelar pedido
            </Button>
          </div>
        }
      >
        <label htmlFor="motivo-cancelacion" className="mb-1 block text-sm font-medium text-gray-700">
          Motivo (opcional)
        </label>
        <textarea
          id="motivo-cancelacion"
          rows={3}
          maxLength={255}
          value={motivo}
          onChange={(event) => setMotivo(event.target.value)}
          placeholder="Ej.: Cliente solicitó la anulación"
          className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
        <p className="mt-1 text-right text-xs text-gray-500">{motivo.length}/255</p>
      </Modal>
    </div>
  );
}

function FragmentPedido({
  pedido,
  estaExpandido,
  onToggle,
  onConfirmar,
  onEntregar,
  onCancelar,
  accionEnCurso,
  confirmarPendiente,
  entregarPendiente,
  cancelarPendiente,
}: {
  pedido: PedidoAdminResumen;
  estaExpandido: boolean;
  onToggle: () => void;
  onConfirmar: (idPedido: number) => void;
  onEntregar: (idPedido: number) => void;
  onCancelar: (idPedido: number) => void;
  accionEnCurso: boolean;
  confirmarPendiente: boolean;
  entregarPendiente: boolean;
  cancelarPendiente: boolean;
}) {
  const items = pedido.items ?? [];
  return (
    <>
      <TableRow dark hoverable>
        <TableCell dark className="w-8 px-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={onToggle}
            className="text-gray-400 p-1"
            title={estaExpandido ? 'Ocultar detalle' : 'Ver detalle'}
          >
            {estaExpandido ? (
              <HiChevronDown className="w-4 h-4" />
            ) : (
              <HiChevronRight className="w-4 h-4" />
            )}
          </Button>
        </TableCell>

        <TableCell dark className="hidden lg:table-cell">
          <div className="font-medium text-gray-100">#{pedido.idPedido}</div>
        </TableCell>

        <TableCell dark>
          <div className="text-gray-100">{pedido.nombreContacto}</div>
        </TableCell>

        <TableCell dark className="hidden lg:table-cell">
          <span className="text-gray-300 whitespace-nowrap">
            {new Date(pedido.fechaCreacion).toLocaleDateString('es-BO')}
          </span>
          <div className="text-xs text-gray-500">
            {new Date(pedido.fechaCreacion).toLocaleTimeString('es-BO', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </div>
        </TableCell>

        {/* Total + cantidad de items en una sola columna */}
        <TableCell dark>
          <div className="font-semibold text-gray-100 whitespace-nowrap">
            Bs. {(Number(pedido.total) || 0).toFixed(2)}
          </div>
          <div className="text-xs text-gray-500">{items.length} item(s)</div>
        </TableCell>

        <TableCell dark className="hidden lg:table-cell">
          <MetodoEntregaBadge metodoEntrega={pedido.metodoEntrega} />
        </TableCell>

        <TableCell dark>
          <div className="flex flex-col gap-1.5 xl:min-w-[9rem]">
            <div>
              <Badge variant={colorEstado[pedido.estado] || 'gray'}>
                {estadoLabel(pedido.estado)}
              </Badge>
            </div>
            {pedido.estado === 'PENDIENTE' && (
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => onConfirmar(pedido.idPedido)}
                  disabled={accionEnCurso}
                  loading={confirmarPendiente}
                >
                  Confirmar
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => onCancelar(pedido.idPedido)}
                  disabled={accionEnCurso}
                  loading={cancelarPendiente}
                >
                  Cancelar
                </Button>
              </div>
            )}
            {pedido.estado === 'CONFIRMADO' && (
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => onEntregar(pedido.idPedido)}
                  disabled={accionEnCurso}
                  loading={entregarPendiente}
                >
                  Entregar
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => onCancelar(pedido.idPedido)}
                  disabled={accionEnCurso}
                  loading={cancelarPendiente}
                >
                  Cancelar
                </Button>
              </div>
            )}
          </div>
        </TableCell>
      </TableRow>

      {estaExpandido && (
        <tr className="bg-gray-900/50">
          <td colSpan={7} className="px-4 py-3 !whitespace-normal">
            <DetallePedidoExpandido idPedido={pedido.idPedido} />
          </td>
        </tr>
      )}
    </>
  );
}
