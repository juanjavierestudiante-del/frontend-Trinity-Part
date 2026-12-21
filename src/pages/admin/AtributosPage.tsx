// Gestión de atributos y sus valores en el admin.
// Los valores se listan paginados aparte (no embebidos). EMPLEADO solo lee.

import { Fragment, useState } from 'react';
import { HiCheck, HiChevronDown, HiChevronRight } from 'react-icons/hi';
import { useAuthStore } from '../../store/auth.store';
import {
  useAtributosAdmin,
  useValoresAtributoAdmin,
  useCrearAtributoAdmin,
  useActualizarAtributoAdmin,
  useCambiarEstadoAtributoAdmin,
  useCrearValorAtributoAdmin,
  useActualizarValorAtributoAdmin,
  useCambiarEstadoValorAtributoAdmin,
} from '../../hooks/admin/useAtributosAdmin';
import { mensajeErrorApi } from '../../utils/apiError';
import type {
  AtributoAdmin,
  TipoAtributo,
  TipoVisualizacionAtributo,
  ValorAtributoAdmin,
} from '../../services/admin/atributoAdmin.api';
import Badge from '../../components/ui/Badge/Badge';
import Button from '../../components/ui/Button/Button';
import Loader from '../../components/ui/Loader/Loader';
import Modal from '../../components/ui/Modal/Modal';
import Input from '../../components/ui/Input/Input';
import Label from '../../components/ui/Label/Label';
import Alert from '../../components/ui/Alert/Alert';
import Select from '../../components/ui/Select/Select';
import BotonMostrarDesactivados from '../../components/admin/BotonMostrarDesactivados';

const ETIQUETAS_TIPO: Record<TipoAtributo, string> = {
  TEXTO: 'Texto',
  NUMERO: 'Número',
  BOOLEANO: 'Booleano',
};

const ETIQUETAS_VISUAL: Record<TipoVisualizacionAtributo, string> = {
  text: 'Texto',
  color: 'Color',
  image: 'Imagen',
};

const ES_HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const PALETA_COLORES: Array<{ nombre: string; hex: string }> = [
  { nombre: 'Blanco', hex: '#FFFFFF' },
  { nombre: 'Negro', hex: '#000000' },
  { nombre: 'Gris', hex: '#6B7280' },
  { nombre: 'Plateado', hex: '#C0C0C0' },
  { nombre: 'Beige', hex: '#D6C7A1' },
  { nombre: 'Rojo', hex: '#EF4444' },
  { nombre: 'Coral', hex: '#FB7185' },
  { nombre: 'Naranja', hex: '#F97316' },
  { nombre: 'Amarillo', hex: '#FACC15' },
  { nombre: 'Lima', hex: '#84CC16' },
  { nombre: 'Verde', hex: '#22C55E' },
  { nombre: 'Menta', hex: '#6EE7B7' },
  { nombre: 'Turquesa', hex: '#14B8A6' },
  { nombre: 'Celeste', hex: '#38BDF8' },
  { nombre: 'Azul', hex: '#3B82F6' },
  { nombre: 'Índigo', hex: '#6366F1' },
  { nombre: 'Violeta', hex: '#8B5CF6' },
  { nombre: 'Lavanda', hex: '#C4B5FD' },
  { nombre: 'Fucsia', hex: '#D946EF' },
  { nombre: 'Rosa', hex: '#EC4899' },
  { nombre: 'Café', hex: '#78350F' },
  { nombre: 'Marrón', hex: '#B45309' },
  { nombre: 'Oliva', hex: '#808000' },
  { nombre: 'Dorado', hex: '#D4AF37' },
];

function hexCompleto(valor: string): string | null {
  const limpio = valor.trim();
  if (!ES_HEX.test(limpio)) return null;
  const hex = limpio.slice(1);
  const expandido = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  return `#${expandido.toUpperCase()}`;
}

function esColorClaro(hex: string): boolean {
  const completo = hexCompleto(hex);
  if (!completo) return false;
  const r = parseInt(completo.slice(1, 3), 16);
  const g = parseInt(completo.slice(3, 5), 16);
  const b = parseInt(completo.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
}

interface EstadoAccion {
  error: string;
  feedback: string;
}

// ── Modal de atributo ───────────────────────────────────────────────

function ModalAtributo({
  editing,
  onSaved,
  onClose,
}: {
  editing: { modo: 'crear' } | { modo: 'editar'; atributo: AtributoAdmin };
  onSaved: (mensaje: string) => void;
  onClose: () => void;
}) {
  const crear = useCrearAtributoAdmin();
  const actualizar = useActualizarAtributoAdmin();
  const accionEnCurso = crear.isPending || actualizar.isPending;

  const [nombre, setNombre] = useState(editing.modo === 'editar' ? editing.atributo.nombre : '');
  const [tipo, setTipo] = useState<TipoAtributo>(
    editing.modo === 'editar' ? editing.atributo.tipo : 'TEXTO',
  );
  const [unidad, setUnidad] = useState(
    editing.modo === 'editar' ? editing.atributo.unidad ?? '' : '',
  );
  const [tipoVisualizacion, setTipoVisualizacion] = useState<TipoVisualizacionAtributo>(
    editing.modo === 'editar' ? editing.atributo.tipoVisualizacion : 'text',
  );
  const [error, setError] = useState('');

  const esEdicion = editing.modo === 'editar';

  const guardar = () => {
    const limpio = nombre.trim();
    if (!limpio) {
      setError('El nombre es obligatorio');
      return;
    }
    setError('');
    const body = {
      nombre: limpio,
      tipo,
      tipoVisualizacion,
      ...(tipo === 'NUMERO' ? { unidad: unidad.trim() || null } : { unidad: null }),
    };
    if (esEdicion) {
      actualizar.mutate(
        { idAtributo: editing.atributo.idAtributo, body },
        {
          onSuccess: () => onSaved('Atributo actualizado.'),
          onError: (err: unknown) =>
            setError(mensajeErrorApi(err, 'No se pudo actualizar el atributo.')),
        },
      );
      return;
    }
    crear.mutate(body, {
      onSuccess: () => onSaved('Atributo creado.'),
      onError: (err: unknown) => setError(mensajeErrorApi(err, 'No se pudo crear el atributo.')),
    });
  };

  return (
    <Modal
      isOpen
      surface="dark"
      onClose={accionEnCurso ? undefined : onClose}
      title={esEdicion ? `Editar atributo #${editing.atributo.idAtributo}` : 'Nuevo atributo'}
      footer={
        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <Button variant="gray" onClick={onClose} disabled={accionEnCurso}>
            Cancelar
          </Button>
          <Button onClick={guardar} loading={accionEnCurso} disabled={accionEnCurso}>
            Guardar
          </Button>
        </div>
      }
    >
      {error && (
        <Alert type="danger" className="mb-4" onDismiss={() => setError('')}>
          {error}
        </Alert>
      )}
      <div className="space-y-4">
        <div>
          <Label htmlFor="nombre-atributo" dark>
            Nombre
          </Label>
          <Input
            id="nombre-atributo"
            dark
            value={nombre}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => setNombre(event.target.value)}
            maxLength={100}
            required
          />
        </div>
        <div>
          <Label htmlFor="tipo-atributo" dark>
            Tipo
          </Label>
          <Select
            id="tipo-atributo"
            dark
            value={tipo}
            onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
              setTipo(event.target.value as TipoAtributo)
            }
          >
            <option value="TEXTO">Texto</option>
            <option value="NUMERO">Número</option>
            <option value="BOOLEANO">Booleano</option>
          </Select>
        </div>
        {tipo === 'NUMERO' && (
          <div>
            <Label htmlFor="unidad-atributo" dark>
              Unidad (solo números)
            </Label>
            <Input
              id="unidad-atributo"
              dark
              value={unidad}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => setUnidad(event.target.value)}
              maxLength={20}
              placeholder="kg, cm, ml…"
            />
          </div>
        )}
        <div>
          <Label htmlFor="visual-atributo" dark>
            Visualización
          </Label>
          <Select
            id="visual-atributo"
            dark
            value={tipoVisualizacion}
            onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
              setTipoVisualizacion(event.target.value as TipoVisualizacionAtributo)
            }
          >
            <option value="text">Texto</option>
            <option value="color">Color</option>
            <option value="image">Imagen</option>
          </Select>
        </div>
      </div>
    </Modal>
  );
}

// ── Modal de valor ──────────────────────────────────────────────────

function ModalValor({
  atributo,
  editingValor,
  onSaved,
  onClose,
}: {
  atributo: AtributoAdmin;
  editingValor: ValorAtributoAdmin | null;
  onSaved: (mensaje: string) => void;
  onClose: () => void;
}) {
  const crear = useCrearValorAtributoAdmin();
  const actualizar = useActualizarValorAtributoAdmin();
  const accionEnCurso = crear.isPending || actualizar.isPending;

  const [valor, setValor] = useState(editingValor?.valor ?? '');
  const [visualValue, setVisualValue] = useState(editingValor?.visualValue ?? '');
  const [usarNeutro, setUsarNeutro] = useState(editingValor ? editingValor.visualValue === null : true);
  const [error, setError] = useState('');

  const esEdicion = editingValor !== null;
  const esColor = atributo.tipoVisualizacion === 'color';
  const mostrarCampoVisual = esColor;

  const guardar = () => {
    const limpio = valor.trim();
    if (!limpio) {
      setError('El valor es obligatorio');
      return;
    }
    const colorLimpio = visualValue.trim();
    if (esColor && !usarNeutro) {
      if (!ES_HEX.test(colorLimpio)) {
        setError('El color debe ser un hex válido (#RGB o #RRGGBB).');
        return;
      }
    }
    setError('');
    const body = {
      valor: limpio,
      visualValue: esColor ? (usarNeutro ? null : colorLimpio.toUpperCase()) : null,
    };
    if (esEdicion) {
      actualizar.mutate(
        { idAtributo: atributo.idAtributo, idValor: editingValor.idValor, body },
        {
          onSuccess: () => onSaved('Valor actualizado.'),
          onError: (err: unknown) =>
            setError(mensajeErrorApi(err, 'No se pudo actualizar el valor.')),
        },
      );
      return;
    }
    crear.mutate(
      { idAtributo: atributo.idAtributo, body },
      {
        onSuccess: () => onSaved('Valor creado.'),
        onError: (err: unknown) => setError(mensajeErrorApi(err, 'No se pudo crear el valor.')),
      },
    );
  };

  return (
    <Modal
      isOpen
      surface="dark"
      onClose={accionEnCurso ? undefined : onClose}
      title={
        esEdicion
          ? `Editar valor #${editingValor.idValor} · ${atributo.nombre}`
          : `Nuevo valor · ${atributo.nombre}`
      }
      footer={
        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <Button variant="gray" onClick={onClose} disabled={accionEnCurso}>
            Cancelar
          </Button>
          <Button onClick={guardar} loading={accionEnCurso} disabled={accionEnCurso}>
            Guardar
          </Button>
        </div>
      }
    >
      {error && (
        <Alert type="danger" className="mb-4" onDismiss={() => setError('')}>
          {error}
        </Alert>
      )}
      <div className="space-y-4">
        <div>
          <Label htmlFor="valor-atributo" dark>
            Valor
          </Label>
          <Input
            id="valor-atributo"
            dark
            value={valor}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => setValor(event.target.value)}
            maxLength={100}
            required
          />
        </div>
        {mostrarCampoVisual && (
          <div>
            <div className="mb-2 flex items-center gap-2">
              <input
                id="valor-neutro"
                type="checkbox"
                checked={usarNeutro}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  setUsarNeutro(event.target.checked)
                }
                className="h-4 w-4 rounded border-gray-600 bg-gray-700 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900"
              />
              <Label htmlFor="valor-neutro" dark className="mb-0">
                Sin color (neutro)
              </Label>
            </div>
            {!usarNeutro && (
              <div>
                <Label htmlFor="color-valor" dark>
                  Color (hex #RGB o #RRGGBB)
                </Label>
                <div className="flex items-center gap-3">
                  <Input
                    id="color-valor"
                    dark
                    value={visualValue}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                      setVisualValue(event.target.value)
                    }
                    maxLength={255}
                    placeholder="#FF0000"
                  />
                  <span
                    aria-hidden="true"
                    className="h-8 w-8 shrink-0 rounded border border-gray-600"
                    style={
                      ES_HEX.test(visualValue.trim()) ? { backgroundColor: visualValue.trim() } : undefined
                    }
                  />
                </div>
                <div className="mt-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p id="paleta-color-label" className="text-sm font-medium text-gray-200">
                      Paleta de colores
                    </p>
                    <label className="relative inline-flex cursor-pointer items-center gap-2 rounded-md border border-gray-600 bg-gray-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-gray-600 focus-within:outline-none focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 focus-within:ring-offset-gray-900">
                      <span
                        aria-hidden="true"
                        className="h-4 w-4 rounded-full border border-gray-400"
                        style={{
                          backgroundColor: hexCompleto(visualValue) ?? undefined,
                        }}
                      />
                      Elegir otro color
                      <input
                        type="color"
                        aria-label="Elegir un color personalizado"
                        value={(hexCompleto(visualValue) ?? '#000000').toLowerCase()}
                        onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                          setVisualValue(event.target.value.toUpperCase())
                        }
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>
                  </div>
                  <div
                    role="group"
                    aria-labelledby="paleta-color-label"
                    className="grid grid-cols-6 gap-2 sm:grid-cols-12"
                  >
                    {PALETA_COLORES.map((color) => {
                      const seleccionado = hexCompleto(visualValue) === color.hex;
                      return (
                        <button
                          key={color.hex}
                          type="button"
                          aria-label={`${color.nombre} ${color.hex}`}
                          aria-pressed={seleccionado}
                          title={`${color.nombre} (${color.hex})`}
                          onClick={() => setVisualValue(color.hex)}
                          className={`relative flex aspect-square w-full items-center justify-center rounded-full border transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 ${
                            seleccionado
                              ? 'border-white ring-2 ring-primary ring-offset-2 ring-offset-gray-900'
                              : 'border-gray-600'
                          }`}
                          style={{ backgroundColor: color.hex }}
                        >
                          {seleccionado && (
                            <HiCheck
                              aria-hidden="true"
                              className={`h-4 w-4 ${
                                esColorClaro(color.hex) ? 'text-gray-900' : 'text-white'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

// ── Panel de valores de un atributo ─────────────────────────────────

function PanelValores({
  atributo,
  isAdmin,
  onFeedback,
  onError,
}: {
  atributo: AtributoAdmin;
  isAdmin: boolean;
  onFeedback: (mensaje: string) => void;
  onError: (mensaje: string) => void;
}) {
  const [pagina, setPagina] = useState(1);
  const [mostrarDesactivados, setMostrarDesactivados] = useState(false);
  const { data, isLoading } = useValoresAtributoAdmin(
    atributo.idAtributo,
    pagina,
    20,
    mostrarDesactivados,
  );
  const cambiarEstadoValor = useCambiarEstadoValorAtributoAdmin();
  const [editingValor, setEditingValor] = useState<ValorAtributoAdmin | null>(null);
  const [creandoValor, setCreandoValor] = useState(false);

  const valores = data?.data ?? [];
  const total = data?.meta.total ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / 20));

  const toggleEstadoValor = (valor: ValorAtributoAdmin) => {
    cambiarEstadoValor.mutate(
      {
        idAtributo: atributo.idAtributo,
        idValor: valor.idValor,
        estado: valor.estado === 'Activo' ? 'Inactivo' : 'Activo',
      },
      {
        onSuccess: () =>
          onFeedback(valor.estado === 'Activo' ? 'Valor desactivado.' : 'Valor activado.'),
        onError: (err: unknown) =>
          onError(mensajeErrorApi(err, 'No se pudo cambiar el estado del valor.')),
      },
    );
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-6">
        <Loader size="md" showText={false} />
      </div>
    );
  }

  return (
    <div className="rounded-b-lg border-t border-gray-700 bg-gray-900/40 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-gray-400">{total} valor(es)</p>
          <BotonMostrarDesactivados
            mostrar={mostrarDesactivados}
            onToggle={() => {
              setMostrarDesactivados((prev) => !prev);
              setPagina(1);
            }}
          />
        </div>
        {isAdmin && (
          <Button size="sm" onClick={() => setCreandoValor(true)}>
            Nuevo valor
          </Button>
        )}
      </div>

      {valores.length === 0 ? (
        <p className="py-4 text-center text-sm text-gray-500">
          {mostrarDesactivados
            ? 'Este atributo no tiene valores.'
            : 'Este atributo no tiene valores activos. Usa "Mostrar desactivados" para ver todos.'}
        </p>
      ) : (
        <ul className="space-y-2">
          {valores.map((valor) => (
            <li
              key={valor.idValor}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-700 bg-gray-800 px-3 py-2 ${
                valor.estado === 'Inactivo' ? 'opacity-60' : ''
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                {atributo.tipoVisualizacion === 'color' && (
                  <span
                    aria-hidden="true"
                    className="h-5 w-5 shrink-0 rounded border border-gray-600"
                    style={
                      valor.visualValue && ES_HEX.test(valor.visualValue)
                        ? { backgroundColor: valor.visualValue }
                        : undefined
                    }
                    title={valor.visualValue ?? 'Sin color (neutro)'}
                  />
                )}
                <span className="truncate text-sm text-gray-200">{valor.valor}</span>
                {valor.visualValue && atributo.tipoVisualizacion === 'color' && (
                  <code className="text-xs text-gray-500">{valor.visualValue}</code>
                )}
                <Badge variant={valor.estado === 'Activo' ? 'success' : 'gray'} size="sm">
                  {valor.estado}
                </Badge>
              </div>
              {isAdmin && (
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="light"
                    onClick={() => setEditingValor(valor)}
                    disabled={cambiarEstadoValor.isPending}
                  >
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant={valor.estado === 'Activo' ? 'danger' : 'success'}
                    onClick={() => toggleEstadoValor(valor)}
                    disabled={cambiarEstadoValor.isPending}
                  >
                    {valor.estado === 'Activo' ? 'Desactivar' : 'Activar'}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {total > 20 && (
        <nav
          className="mt-4 flex flex-wrap items-center justify-between gap-3"
          aria-label="Paginación de valores"
        >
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

      {(editingValor || creandoValor) && (
        <ModalValor
          atributo={atributo}
          editingValor={editingValor}
          onSaved={(mensaje) => {
            setEditingValor(null);
            setCreandoValor(false);
            onFeedback(mensaje);
          }}
          onClose={() => {
            setEditingValor(null);
            setCreandoValor(false);
          }}
        />
      )}
    </div>
  );
}

// ── Página principal ────────────────────────────────────────────────

export default function AtributosPage() {
  const usuario = useAuthStore((state) => state.user);
  const isAdmin = usuario?.rol === 'ADMIN';

  const [pagina, setPagina] = useState(1);
  const [mostrarDesactivados, setMostrarDesactivados] = useState(false);
  const { data, isLoading, isError, error } = useAtributosAdmin(
    pagina,
    20,
    mostrarDesactivados,
  );

  const cambiarEstado = useCambiarEstadoAtributoAdmin();
  const accionEnCurso = cambiarEstado.isPending;

  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [editing, setEditing] = useState<
    { modo: 'crear' } | { modo: 'editar'; atributo: AtributoAdmin } | null
  >(null);
  const [estado, setEstado] = useState<EstadoAccion>({ error: '', feedback: '' });

  const atributos = data?.data ?? [];
  const total = data?.meta.total ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / 20));

  const toggleMostrarDesactivados = () => {
    setMostrarDesactivados((prev) => !prev);
    setPagina(1);
  };

  const toggleExpanded = (idAtributo: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(idAtributo)) next.delete(idAtributo);
      else next.add(idAtributo);
      return next;
    });
  };

  const toggleEstado = (atributo: AtributoAdmin) => {
    setEstado({ error: '', feedback: '' });
    cambiarEstado.mutate(
      {
        idAtributo: atributo.idAtributo,
        estado: atributo.estado === 'Activo' ? 'Inactivo' : 'Activo',
      },
      {
        onSuccess: () =>
          setEstado({
            error: '',
            feedback:
              atributo.estado === 'Activo'
                ? 'Atributo desactivado.'
                : 'Atributo activado.',
          }),
        onError: (err: unknown) =>
          setEstado({
            error: mensajeErrorApi(err, 'No se pudo cambiar el estado del atributo.'),
            feedback: '',
          }),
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

  return (
    <div className="w-full min-w-0 max-w-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold text-gray-100">Atributos</h1>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <p className="text-sm text-gray-400">{total} atributo(s)</p>
          <BotonMostrarDesactivados
            mostrar={mostrarDesactivados}
            onToggle={toggleMostrarDesactivados}
          />
          {isAdmin && (
            <Button
              size="sm"
              onClick={() => setEditing({ modo: 'crear' })}
              disabled={accionEnCurso}
            >
              Nuevo atributo
            </Button>
          )}
        </div>
      </div>

      {estado.feedback && (
        <Alert
          type="success"
          className="mb-4"
          onDismiss={() => setEstado((e) => ({ ...e, feedback: '' }))}
        >
          {estado.feedback}
        </Alert>
      )}

      {estado.error && (
        <Alert type="danger" className="mb-4" onDismiss={() => setEstado((e) => ({ ...e, error: '' }))}>
          {estado.error}
        </Alert>
      )}

      {isError && (
        <Alert type="danger" className="mb-4">
          {mensajeErrorApi(error, 'Error al cargar atributos.')}
        </Alert>
      )}

      <div className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-lg border border-gray-700">
        <div className="w-full [&_table]:w-full [&_table]:table-fixed [&_th]:whitespace-nowrap [&_th]:px-4 [&_td]:px-4">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-800 text-xs uppercase text-gray-400">
              <tr>
                <th className="px-4 py-3">Nombre</th>
                <th className="w-[14%] px-4 py-3">Tipo</th>
                <th className="w-[14%] px-4 py-3">Unidad</th>
                <th className="w-[14%] px-4 py-3">Visualización</th>
                <th className="w-[12%] px-4 py-3">Estado</th>
                <th className="w-[16%] px-4 py-3">Valores</th>
                {isAdmin && <th className="w-[20%] px-4 py-3">Acciones</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {atributos.map((atributo) => (
                <Fragment key={atributo.idAtributo}>
                  <tr className="bg-gray-800/60">
                    <td className="px-4 py-3 font-medium text-gray-100">{atributo.nombre}</td>
                    <td className="px-4 py-3 text-gray-300">{ETIQUETAS_TIPO[atributo.tipo]}</td>
                    <td className="px-4 py-3 text-gray-300">{atributo.unidad ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-300">
                      {ETIQUETAS_VISUAL[atributo.tipoVisualizacion]}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={atributo.estado === 'Activo' ? 'success' : 'gray'} size="sm">
                        {atributo.estado}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant="light"
                        onClick={() => toggleExpanded(atributo.idAtributo)}
                        aria-expanded={expanded.has(atributo.idAtributo)}
                      >
                        {expanded.has(atributo.idAtributo) ? (
                          <HiChevronDown className="h-4 w-4" />
                        ) : (
                          <HiChevronRight className="h-4 w-4" />
                        )}
                        Ver valores
                      </Button>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <Button
                            size="sm"
                            variant="light"
                            onClick={() => setEditing({ modo: 'editar', atributo })}
                            disabled={accionEnCurso}
                          >
                            Editar
                          </Button>
                          <Button
                            size="sm"
                            variant={atributo.estado === 'Activo' ? 'danger' : 'success'}
                            onClick={() => toggleEstado(atributo)}
                            disabled={accionEnCurso}
                          >
                            {atributo.estado === 'Activo' ? 'Desactivar' : 'Activar'}
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                  {expanded.has(atributo.idAtributo) && (
                    <tr>
                      <td colSpan={isAdmin ? 7 : 6} className="p-0">
                        <PanelValores
                          atributo={atributo}
                          isAdmin={isAdmin}
                          onFeedback={(mensaje) => setEstado({ error: '', feedback: mensaje })}
                          onError={(mensaje) => setEstado({ error: mensaje, feedback: '' })}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {atributos.length === 0 && (
        <p className="py-12 text-center text-gray-500">
          {mostrarDesactivados
            ? 'No hay atributos todavía.'
            : 'No hay atributos activos. Usa "Mostrar desactivados" para ver todos.'}
        </p>
      )}

      {total > 20 && (
        <nav className="mt-6 flex flex-wrap items-center justify-between gap-3" aria-label="Paginación de atributos">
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

      {editing && (
        <ModalAtributo
          editing={editing}
          onSaved={(mensaje) => {
            setEditing(null);
            setEstado({ error: '', feedback: mensaje });
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
