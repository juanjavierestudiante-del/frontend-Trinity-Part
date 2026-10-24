// Puntos de entrega y configuración de delivery (admin).
// Estado vía PATCH /:id/estado. EMPLEADO solo lee.

import { useState, type ChangeEvent } from 'react';
import { HiPencil, HiPlus, HiRefresh } from 'react-icons/hi';
import { useAuthStore } from '../../store/auth.store';
import Alert from '../../components/ui/Alert/Alert';
import Badge from '../../components/ui/Badge/Badge';
import Button from '../../components/ui/Button/Button';
import Card from '../../components/ui/Card/Card';
import Input from '../../components/ui/Input/Input';
import Loader from '../../components/ui/Loader/Loader';
import Select from '../../components/ui/Select/Select';
import Textarea from '../../components/ui/Textarea/Textarea';
import {
  useActualizarConfiguracionEntrega,
  useActualizarPuntoEntrega,
  useCambiarEstadoPuntoEntrega,
  useConfiguracionEntregaAdmin,
  useCrearPuntoEntrega,
  usePuntosEntregaAdmin,
} from '../../hooks/admin/useEntregasAdmin';
import { mensajeErrorApi } from '../../utils/apiError';
import type {
  ConfiguracionEntregaAdmin,
  EstadoGenerico,
  PuntoEntregaAdmin,
  PuntoEntregaPayload,
  TipoPuntoEntrega,
} from '../../services/admin/entrega.api';

const vacio: PuntoEntregaPayload = {
  nombre: '',
  descripcion: null,
  referencia: null,
  tipo: 'PUNTO_ENTREGA',
  orden: 0,
};

const tipoLegible: Record<TipoPuntoEntrega, string> = {
  PUNTO_ENTREGA: 'Punto de entrega',
  RECOJO_TIENDA: 'Recojo en tienda',
};

type FiltroTipo = 'TODOS' | TipoPuntoEntrega;
type FiltroEstado = 'TODOS' | EstadoGenerico;

function FormularioConfiguracionDelivery({
  configuracion,
  isAdmin,
  onFeedback,
  onError,
}: {
  configuracion: ConfiguracionEntregaAdmin;
  isAdmin: boolean;
  onFeedback: (mensaje: string) => void;
  onError: (mensaje: string) => void;
}) {
  const [form, setForm] = useState(() => ({
    deliveryHabilitado: configuracion.deliveryHabilitado,
    montoMinimoDelivery: configuracion.montoMinimoDelivery,
    mensajeDelivery: configuracion.mensajeDelivery || '',
  }));
  const actualizarConfiguracion = useActualizarConfiguracionEntrega();

  const guardar = (event: React.FormEvent) => {
    event.preventDefault();
    const montoTexto = form.montoMinimoDelivery.trim();
    const monto = Number(montoTexto);
    if (!montoTexto || !Number.isFinite(monto) || monto < 0) {
      onError('El monto mínimo debe ser cero o mayor.');
      return;
    }
    onError('');
    actualizarConfiguracion.mutate(
      {
        deliveryHabilitado: form.deliveryHabilitado,
        montoMinimoDelivery: monto,
        mensajeDelivery: form.mensajeDelivery.trim() || null,
      },
      {
        onSuccess: (data) => {
          setForm({
            deliveryHabilitado: data.deliveryHabilitado,
            montoMinimoDelivery: data.montoMinimoDelivery,
            mensajeDelivery: data.mensajeDelivery || '',
          });
          onFeedback('Configuración de delivery guardada.');
        },
        onError: (err: unknown) => onError(mensajeErrorApi(err, 'No se pudo guardar la configuración.')),
      },
    );
  };

  return (
    <Card variant="admin" padding="lg">
      <h2 className="text-lg font-bold text-gray-100">Configuración de delivery</h2>
      <form className="mt-5 space-y-5" onSubmit={guardar}>
        <label
          className={`flex items-center gap-3 rounded-lg border border-gray-700 p-3 text-sm text-gray-200 ${
            isAdmin ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          <input
            type="checkbox"
            checked={form.deliveryHabilitado}
            disabled={!isAdmin}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              setForm((actual) => ({ ...actual, deliveryHabilitado: e.target.checked }))
            }
            className="h-5 w-5 accent-primary"
          />
          Delivery habilitado
        </label>
        <Input
          dark
          label="Monto mínimo para delivery"
          name="montoMinimoDelivery"
          type="number"
          min="0"
          step="0.01"
          disabled={!isAdmin}
          value={form.montoMinimoDelivery}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            setForm((actual) => ({ ...actual, montoMinimoDelivery: e.target.value }))
          }
          endAdornment={<span className="text-xs text-gray-400">Bs.</span>}
          required
        />
        <Textarea
          dark
          label="Mensaje de delivery (opcional)"
          name="mensajeDelivery"
          rows={3}
          maxLength={255}
          disabled={!isAdmin}
          value={form.mensajeDelivery}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
            setForm((actual) => ({ ...actual, mensajeDelivery: e.target.value }))
          }
          placeholder="Mensaje visible cuando delivery no esté disponible"
        />
        {isAdmin && (
          <Button type="submit" loading={actualizarConfiguracion.isPending} className="w-full">
            Guardar configuración
          </Button>
        )}
      </form>
    </Card>
  );
}

export default function EntregasPage() {
  const usuario = useAuthStore((state) => state.user);
  const isAdmin = usuario?.rol === 'ADMIN';

  const [pagina, setPagina] = useState(1);
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>('TODOS');
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('TODOS');

  const puntos = usePuntosEntregaAdmin({
    page: pagina,
    ...(filtroTipo !== 'TODOS' ? { tipo: filtroTipo } : {}),
    ...(filtroEstado !== 'TODOS' ? { estado: filtroEstado } : {}),
  });
  const configuracion = useConfiguracionEntregaAdmin();
  const crear = useCrearPuntoEntrega();
  const actualizar = useActualizarPuntoEntrega();
  const cambiarEstado = useCambiarEstadoPuntoEntrega();
  const accionEnCurso = crear.isPending || actualizar.isPending || cambiarEstado.isPending;

  const [editing, setEditing] = useState<PuntoEntregaAdmin | null | 'nuevo'>(null);
  const [form, setForm] = useState<PuntoEntregaPayload>(vacio);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const lista = puntos.data?.data ?? [];
  const total = puntos.data?.meta.total ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / 20));

  const cambiarFiltroTipo = (value: FiltroTipo) => {
    setFiltroTipo(value);
    setPagina(1);
  };
  const cambiarFiltroEstado = (value: FiltroEstado) => {
    setFiltroEstado(value);
    setPagina(1);
  };

  const abrir = (punto?: PuntoEntregaAdmin) => {
    setError('');
    setFeedback('');
    setEditing(punto || 'nuevo');
    setForm(
      punto
        ? {
            nombre: punto.nombre,
            descripcion: punto.descripcion,
            referencia: punto.referencia,
            tipo: punto.tipo,
            orden: punto.orden,
          }
        : { ...vacio, orden: total + 1 },
    );
  };

  const guardarPunto = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.nombre.trim()) {
      setError('El nombre es obligatorio.');
      return;
    }
    setError('');
    const body: PuntoEntregaPayload = {
      ...form,
      nombre: form.nombre.trim(),
      descripcion: form.descripcion?.trim() || null,
      referencia: form.referencia?.trim() || null,
      orden: Number.isFinite(Number(form.orden)) ? Number(form.orden) : 0,
    };
    const done = () => {
      setEditing(null);
      setFeedback(editing === 'nuevo' ? 'Punto de entrega creado.' : 'Punto de entrega actualizado.');
    };
    const fail = (err: unknown) => setError(mensajeErrorApi(err, 'No se pudo guardar el punto.'));
    if (editing === 'nuevo') {
      crear.mutate(body, { onSuccess: done, onError: fail });
    } else if (editing) {
      actualizar.mutate({ id: editing.idPuntoEntrega, body }, { onSuccess: done, onError: fail });
    }
  };

  const toggleEstado = (punto: PuntoEntregaAdmin) => {
    setError('');
    cambiarEstado.mutate(
      { id: punto.idPuntoEntrega, estado: punto.estado === 'Activo' ? 'Inactivo' : 'Activo' },
      {
        onSuccess: () =>
          setFeedback(punto.estado === 'Activo' ? 'Punto desactivado.' : 'Punto activado.'),
        onError: (err: unknown) =>
          setError(mensajeErrorApi(err, 'No se pudo cambiar el estado del punto.')),
      },
    );
  };

  const cargando = puntos.isLoading || configuracion.isLoading;
  if (cargando) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader size="xl" showText={false} />
      </div>
    );
  }
  if (puntos.isError || configuracion.isError) {
    return (
      <Card variant="admin" padding="lg">
        <Alert type="danger">
          {mensajeErrorApi(
            puntos.error ?? configuracion.error,
            'No se pudo cargar la configuración de entregas.',
          )}
        </Alert>
        <Button
          className="mt-4"
          onClick={() => {
            void puntos.refetch();
            void configuracion.refetch();
          }}
        >
          <HiRefresh aria-hidden="true" />
          Reintentar
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Entregas</h1>
          <p className="mt-1 text-sm text-gray-400">Gestioná puntos de entrega y condiciones de delivery.</p>
        </div>
        {isAdmin && (
          <Button onClick={() => abrir()} disabled={accionEnCurso}>
            <HiPlus aria-hidden="true" />
            Agregar punto
          </Button>
        )}
      </div>

      {feedback ? <Alert type="success" onDismiss={() => setFeedback('')}>{feedback}</Alert> : null}
      {error ? <Alert type="danger" onDismiss={() => setError('')}>{error}</Alert> : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card variant="admin" padding="lg">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por tipo">
              {([['TODOS', 'Todos'], ['PUNTO_ENTREGA', 'Puntos'], ['RECOJO_TIENDA', 'Recojo']] as const).map(
                ([key, label]) => (
                  <Button
                    key={key}
                    size="sm"
                    variant={filtroTipo === key ? 'primary' : 'gray'}
                    onClick={() => cambiarFiltroTipo(key)}
                  >
                    {label}
                  </Button>
                ),
              )}
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
              {([['TODOS', 'Todos'], ['Activo', 'Activos'], ['Inactivo', 'Inactivos']] as const).map(
                ([key, label]) => (
                  <Button
                    key={key}
                    size="sm"
                    variant={filtroEstado === key ? 'primary' : 'gray'}
                    onClick={() => cambiarFiltroEstado(key)}
                  >
                    {label}
                  </Button>
                ),
              )}
            </div>
          </div>

          <div className="space-y-3">
            {lista.map((punto) => (
              <div
                key={punto.idPuntoEntrega}
                className={`rounded-lg border border-gray-700 p-4 ${
                  punto.estado === 'Activo' ? 'bg-gray-800/60' : 'bg-gray-900/60 opacity-75'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-gray-100">{punto.nombre}</h2>
                    {punto.descripcion ? (
                      <p className="mt-1 text-sm text-gray-400">{punto.descripcion}</p>
                    ) : null}
                    {punto.referencia ? (
                      <p className="mt-1 text-sm text-gray-400">Referencia: {punto.referencia}</p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge variant={punto.tipo === 'PUNTO_ENTREGA' ? 'info' : 'primary'}>
                        {tipoLegible[punto.tipo]}
                      </Badge>
                      <Badge variant={punto.estado === 'Activo' ? 'success' : 'gray'}>
                        {punto.estado}
                      </Badge>
                      <span className="text-xs text-gray-500">Orden {punto.orden}</span>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="light"
                        onClick={() => abrir(punto)}
                        title={`Editar ${punto.nombre}`}
                        disabled={accionEnCurso}
                      >
                        <HiPencil aria-hidden="true" />
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant={punto.estado === 'Activo' ? 'danger' : 'success'}
                        disabled={accionEnCurso}
                        onClick={() => toggleEstado(punto)}
                      >
                        {punto.estado === 'Activo' ? 'Desactivar' : 'Activar'}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {!lista.length ? (
            <p className="py-8 text-center text-gray-400">No hay puntos para este filtro.</p>
          ) : null}

          {total > 20 && (
            <nav
              className="mt-6 flex flex-wrap items-center justify-between gap-3"
              aria-label="Paginación de puntos de entrega"
            >
              <p className="text-sm text-gray-400">
                Página {pagina} de {totalPaginas} ({total} total)
              </p>
              <div className="flex gap-2">
                <Button
                  variant="light"
                  size="sm"
                  disabled={pagina <= 1 || puntos.isFetching}
                  onClick={() => setPagina((p) => Math.max(1, p - 1))}
                >
                  Anterior
                </Button>
                <Button
                  variant="light"
                  size="sm"
                  disabled={pagina >= totalPaginas || puntos.isFetching}
                  onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                >
                  Siguiente
                </Button>
              </div>
            </nav>
          )}
        </Card>

        {configuracion.data ? (
          <FormularioConfiguracionDelivery
            configuracion={configuracion.data}
            isAdmin={isAdmin}
            onFeedback={setFeedback}
            onError={setError}
          />
        ) : null}
      </div>

      {editing ? (
        <Card variant="admin" padding="lg">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-100">
              {editing === 'nuevo' ? 'Agregar punto' : 'Editar punto'}
            </h2>
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={accionEnCurso}>
              Cancelar
            </Button>
          </div>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={guardarPunto}>
            <Input
              dark
              label="Nombre"
              name="nombre"
              value={form.nombre}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, nombre: e.target.value }))}
              required
              maxLength={150}
            />
            <Select
              dark
              label="Tipo"
              name="tipo"
              value={form.tipo}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setForm((f) => ({ ...f, tipo: e.target.value as TipoPuntoEntrega }))
              }
            >
              <option value="PUNTO_ENTREGA">Punto de entrega</option>
              <option value="RECOJO_TIENDA">Recojo en tienda</option>
            </Select>
            <Input
              dark
              label="Orden"
              name="orden"
              type="number"
              min="0"
              value={form.orden}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setForm((f) => ({ ...f, orden: Number(e.target.value) }))
              }
              required
            />
            <Textarea
              dark
              label="Descripción (opcional)"
              name="descripcion"
              rows={3}
              value={form.descripcion || ''}
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                setForm((f) => ({ ...f, descripcion: e.target.value }))
              }
              maxLength={500}
            />
            <Input
              dark
              label="Referencia (opcional)"
              name="referencia"
              value={form.referencia || ''}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setForm((f) => ({ ...f, referencia: e.target.value }))
              }
              maxLength={255}
            />
            <div className="flex justify-end sm:col-span-2">
              <Button type="submit" loading={crear.isPending || actualizar.isPending}>
                Guardar punto
              </Button>
            </div>
          </form>
        </Card>
      ) : null}
    </div>
  );
}
