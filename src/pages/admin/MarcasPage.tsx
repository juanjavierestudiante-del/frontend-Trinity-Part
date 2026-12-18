// Listado de marcas en el panel admin: paginación, alta/edición de nombre
// y activación/desactivación. EMPLEADO solo lee.

import { useState } from 'react';
import { HiCheckCircle } from 'react-icons/hi';
import { useAuthStore } from '../../store/auth.store';
import {
  useMarcasAdmin,
  useCrearMarca,
  useActualizarMarca,
  useCambiarEstadoMarca,
} from '../../hooks/admin/useMarcasAdmin';
import { mensajeErrorApi } from '../../utils/apiError';
import type { MarcaAdmin } from '../../services/admin/marca.api';
import Badge from '../../components/ui/Badge/Badge';
import Button from '../../components/ui/Button/Button';
import Loader from '../../components/ui/Loader/Loader';
import Modal from '../../components/ui/Modal/Modal';
import Input from '../../components/ui/Input/Input';
import Label from '../../components/ui/Label/Label';
import Alert from '../../components/ui/Alert/Alert';
import Table from '../../components/ui/Table/Table';
import TableHead from '../../components/ui/Table/TableHead';
import TableBody from '../../components/ui/Table/TableBody';
import TableRow from '../../components/ui/Table/TableRow';
import TableCell from '../../components/ui/Table/TableCell';
import TableHeadCell from '../../components/ui/Table/TableHeadCell';
import BotonMostrarDesactivados from '../../components/admin/BotonMostrarDesactivados';

export default function MarcasPage() {
  const usuario = useAuthStore((state) => state.user);
  const isAdmin = usuario?.rol === 'ADMIN';

  const [pagina, setPagina] = useState(1);
  const [mostrarDesactivados, setMostrarDesactivados] = useState(false);
  const { data, isLoading, isError, error } = useMarcasAdmin(pagina, mostrarDesactivados);

  const crear = useCrearMarca();
  const actualizar = useActualizarMarca();
  const cambiarEstado = useCambiarEstadoMarca();
  const accionEnCurso = crear.isPending || actualizar.isPending || cambiarEstado.isPending;

  const [editing, setEditing] = useState<{ modo: 'crear' } | { modo: 'editar'; marca: MarcaAdmin } | null>(null);
  const [nombre, setNombre] = useState('');
  const [errorAccion, setErrorAccion] = useState('');
  const [feedback, setFeedback] = useState('');

  const marcas = data?.data ?? [];
  const total = data?.meta.total ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / 20));

  const toggleMostrarDesactivados = () => {
    setMostrarDesactivados((prev) => !prev);
    setPagina(1);
  };

  const abrirCrear = () => {
    setErrorAccion('');
    setNombre('');
    setEditing({ modo: 'crear' });
  };

  const abrirEditar = (marca: MarcaAdmin) => {
    setErrorAccion('');
    setNombre(marca.nombre);
    setEditing({ modo: 'editar', marca });
  };

  const guardar = () => {
    const limpio = nombre.trim();
    if (!limpio) {
      setErrorAccion('El nombre es obligatorio');
      return;
    }
    setErrorAccion('');
    if (editing?.modo === 'crear') {
      crear.mutate(limpio, {
        onSuccess: () => {
          setEditing(null);
          setFeedback('Marca creada.');
        },
        onError: (err: unknown) => setErrorAccion(mensajeErrorApi(err, 'No se pudo crear la marca.')),
      });
      return;
    }
    if (editing?.modo === 'editar') {
      actualizar.mutate(
        { idMarca: editing.marca.idMarca, nombre: limpio },
        {
          onSuccess: () => {
            setEditing(null);
            setFeedback('Marca actualizada.');
          },
          onError: (err: unknown) =>
            setErrorAccion(mensajeErrorApi(err, 'No se pudo actualizar la marca.')),
        },
      );
    }
  };

  const toggleEstado = (marca: MarcaAdmin) => {
    setErrorAccion('');
    cambiarEstado.mutate(
      { idMarca: marca.idMarca, estado: marca.estado === 'Activo' ? 'Inactivo' : 'Activo' },
      {
        onSuccess: () =>
          setFeedback(marca.estado === 'Activo' ? 'Marca desactivada.' : 'Marca activada.'),
        onError: (err: unknown) =>
          setErrorAccion(mensajeErrorApi(err, 'No se pudo cambiar el estado de la marca.')),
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
        <h1 className="text-2xl font-bold text-gray-100">Marcas</h1>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <p className="text-sm text-gray-400">{total} marca(s)</p>
          <BotonMostrarDesactivados
            mostrar={mostrarDesactivados}
            onToggle={toggleMostrarDesactivados}
          />
          {isAdmin && (
            <Button size="sm" onClick={abrirCrear} disabled={accionEnCurso}>
              Nueva marca
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <Alert
          type="success"
          className="mb-4"
          icon={<HiCheckCircle className="h-5 w-5" />}
          onDismiss={() => setFeedback('')}
        >
          {feedback}
        </Alert>
      )}

      {errorAccion && (
        <Alert type="danger" className="mb-4" onDismiss={() => setErrorAccion('')}>
          {errorAccion}
        </Alert>
      )}

      {isError && (
        <Alert type="danger" className="mb-4">
          {mensajeErrorApi(error, 'Error al cargar marcas.')}
        </Alert>
      )}

      <div className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-lg border border-gray-700">
        <div className="w-full [&_table]:w-full [&_table]:table-fixed [&_th]:whitespace-nowrap [&_th]:px-4 [&_td]:px-4">
          <Table dark>
            <TableHead dark>
              <TableRow dark>
                <TableHeadCell>Nombre</TableHeadCell>
                <TableHeadCell className="w-[22%]">Estado</TableHeadCell>
                {isAdmin && <TableHeadCell className="w-[30%]">Acciones</TableHeadCell>}
              </TableRow>
            </TableHead>
            <TableBody dark>
              {marcas.map((marca) => (
                <TableRow dark key={marca.idMarca}>
                  <TableCell dark>
                    <span className="font-medium text-gray-100">{marca.nombre}</span>
                  </TableCell>
                  <TableCell dark>
                    <Badge variant={marca.estado === 'Activo' ? 'success' : 'gray'} size="sm">
                      {marca.estado === 'Activo' ? 'Activa' : 'Inactiva'}
                    </Badge>
                  </TableCell>
                  {isAdmin && (
                    <TableCell dark>
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          size="sm"
                          variant="light"
                          onClick={() => abrirEditar(marca)}
                          disabled={accionEnCurso}
                        >
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant={marca.estado === 'Activo' ? 'danger' : 'success'}
                          onClick={() => toggleEstado(marca)}
                          disabled={accionEnCurso}
                          loading={cambiarEstado.isPending}
                        >
                          {marca.estado === 'Activo' ? 'Desactivar' : 'Activar'}
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {marcas.length === 0 && (
        <p className="py-12 text-center text-gray-500">
          {mostrarDesactivados
            ? 'No hay marcas todavía.'
            : 'No hay marcas activas. Usa "Mostrar desactivados" para ver todas.'}
        </p>
      )}

      {total > 20 && (
        <nav className="mt-6 flex flex-wrap items-center justify-between gap-3" aria-label="Paginación de marcas">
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
        isOpen={editing !== null}
        onClose={() => (accionEnCurso ? undefined : setEditing(null))}
        title={editing?.modo === 'editar' ? `Editar marca #${editing.marca.idMarca}` : 'Nueva marca'}
        footer={
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={accionEnCurso}>
              Cancelar
            </Button>
            <Button
              onClick={guardar}
              loading={crear.isPending || actualizar.isPending}
              disabled={accionEnCurso}
            >
              Guardar
            </Button>
          </div>
        }
      >
        <Label htmlFor="nombre-marca" dark>
          Nombre
        </Label>
        <Input
          id="nombre-marca"
          dark
          value={nombre}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => setNombre(event.target.value)}
          maxLength={100}
          required
        />
      </Modal>
    </div>
  );
}
