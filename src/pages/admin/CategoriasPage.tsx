// Listado de categorías en panel admin con vista de árbol indentado.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HiPlus, HiPencil, HiEyeOff, HiEye } from 'react-icons/hi';
import {
  useCategoriasAdmin,
  useCambiarEstadoCategoria,
} from '../../hooks/admin/useCategoriasAdmin';
import { useAuthStore } from '../../store/auth.store';
import Button from '../../components/ui/Button/Button';
import Badge from '../../components/ui/Badge/Badge';
import Loader from '../../components/ui/Loader/Loader';
import ConfirmDialog from '../../components/ui/ConfirmDialog/ConfirmDialog';
import Alert from '../../components/ui/Alert/Alert';
import { mensajeErrorApi } from '../../utils/apiError';
import type { CategoriaAdmin } from '../../types/catalogo.types';
import Card from '../../components/ui/Card/Card';
import { cloudinaryUrl } from '../../utils/cloudinary';
import BotonMostrarDesactivados from '../../components/admin/BotonMostrarDesactivados';

// ── Fila de categoría en el árbol ──────────────────────────────────

function FilaCategoria({
  categoria,
  nivel,
  expanded,
  onToggle,
  onInactivar,
  onReactivar,
  isAdmin,
}: {
  categoria: CategoriaAdmin;
  nivel: number;
  expanded: Set<number>;
  onToggle: (id: number) => void;
  onInactivar: (cat: CategoriaAdmin, numHijos: number) => void;
  onReactivar: (cat: CategoriaAdmin) => void;
  isAdmin: boolean;
}) {
  const navigate = useNavigate();
  const tieneHijos = categoria.subcategorias && categoria.subcategorias.length > 0;
  const estaExpandido = expanded.has(categoria.idCategoria);
  const esInactivo = categoria.estado === 'Inactivo';

  return (
    <>
      <div
        className={`flex items-center gap-2 py-2 px-2 border-b border-gray-700/50 transition-colors hover:bg-gray-800/50 ${
          esInactivo ? 'opacity-50' : ''
        }`}
        style={{ paddingLeft: `${nivel * 1.5 + 0.5}rem` }}
      >
        {/* Toggle expand/collapse */}
        {tieneHijos ? (
          <button
            type="button"
            aria-label={estaExpandido ? `Contraer ${categoria.nombre}` : `Expandir ${categoria.nombre}`}
            aria-expanded={estaExpandido}
            onClick={() => onToggle(categoria.idCategoria)}
            className="flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center sm:h-8 sm:w-8 text-gray-400 hover:text-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {estaExpandido ? '▾' : '▸'}
          </button>
        ) : (
          <span className="h-11 w-11 shrink-0 sm:h-5 sm:w-5" />
        )}

        {/* Imagen miniatura */}
        {categoria.imagenUrl ? (
          <img
            src={cloudinaryUrl(categoria.imagenUrl, 'w_160,q_auto,f_auto')}
            alt={categoria.nombre}
            loading="lazy"
            decoding="async"
            className="w-8 h-8 rounded object-cover shrink-0"
          />
        ) : (
          <div className="w-8 h-8 rounded bg-gray-700 flex items-center justify-center text-gray-500 text-xs shrink-0">
            —
          </div>
        )}

        {/* Nombre */}
        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium text-gray-100 truncate block">
            {categoria.nombre}
          </span>
          <span className="hidden sm:inline text-xs text-gray-500">{categoria.slug}</span>
        </div>

        {/* Badge de estado */}
        <Badge variant={esInactivo ? 'gray' : 'success'} size="sm">
          {esInactivo ? 'Inactivo' : 'Activo'}
        </Badge>

        {/* Subcategorías count */}
        {tieneHijos && (
          <span className="hidden sm:inline text-xs text-gray-500 whitespace-nowrap">
            {categoria.subcategorias.length} sub
          </span>
        )}

        {/* Acciones */}
        <div className="flex gap-1 shrink-0">
          {isAdmin && (
            <Button
              size="icon"
              variant="light"
              aria-label={`Editar ${categoria.nombre}`}
              className="min-h-11 min-w-11 sm:h-8 sm:w-8 sm:min-h-0 sm:min-w-0"
              onClick={() => navigate(`/admin/categorias/${categoria.idCategoria}/editar`)}
              title="Editar"
            >
              <HiPencil className="w-3 h-3" />
            </Button>
          )}

          {isAdmin && (esInactivo ? (
            <Button
              size="icon"
              variant="success"
              aria-label={`Reactivar ${categoria.nombre}`}
              className="min-h-11 min-w-11 sm:h-8 sm:w-8 sm:min-h-0 sm:min-w-0"
              onClick={() => onReactivar(categoria)}
              title="Reactivar"
            >
              <HiEye className="w-3 h-3" />
            </Button>
          ) : (
            <Button
              size="icon"
              variant="danger"
              aria-label={`Inactivar ${categoria.nombre}`}
              className="min-h-11 min-w-11 sm:h-8 sm:w-8 sm:min-h-0 sm:min-w-0"
              onClick={() => onInactivar(categoria, categoria.subcategorias?.length || 0)}
              title="Inactivar"
            >
              <HiEyeOff className="w-3 h-3" />
            </Button>
          ))}
        </div>
      </div>

      {/* Hijos expandibles */}
      {tieneHijos && estaExpandido && (
        <div>
              {categoria.subcategorias.map((hija) => (
                <FilaCategoria
                  key={hija.idCategoria}
                  categoria={hija}
                  nivel={nivel + 1}
                  expanded={expanded}
                  onToggle={onToggle}
                  onInactivar={onInactivar}
                  onReactivar={onReactivar}
                  isAdmin={isAdmin}
                />
          ))}
        </div>
      )}
    </>
  );
}

// ── Página principal ───────────────────────────────────────────────

function filtrarCategoriasActivas(categorias: CategoriaAdmin[]): CategoriaAdmin[] {
  return categorias
    .filter((categoria) => categoria.estado !== 'Inactivo')
    .map((categoria) => ({
      ...categoria,
      subcategorias: filtrarCategoriasActivas(categoria.subcategorias ?? []),
    }));
}

export default function CategoriasPage() {
  const navigate = useNavigate();
  const usuario = useAuthStore((state) => state.user);
  const isAdmin = usuario?.rol === 'ADMIN';
  const { data: categorias, isLoading, isError } = useCategoriasAdmin();
  const { mutate: cambiarEstado } = useCambiarEstadoCategoria();

  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [mostrarDesactivados, setMostrarDesactivados] = useState(false);
  const [errorAccion, setErrorAccion] = useState('');
  const [dialog, setDialog] = useState<{
    open: boolean;
    titulo: string;
    mensaje: string;
    onConfirm: () => void;
  }>({ open: false, titulo: '', mensaje: '', onConfirm: () => {} });

  const toggleExpand = (id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const categoriasVisibles = mostrarDesactivados
    ? (categorias ?? [])
    : filtrarCategoriasActivas(categorias ?? []);

  // Expandir todo
  const expandirTodo = () => {
    const ids = new Set<number>();
    const collect = (cats: CategoriaAdmin[]) => {
      cats.forEach((c) => {
        if (c.subcategorias?.length) {
          ids.add(c.idCategoria);
          collect(c.subcategorias);
        }
      });
    };
    collect(categoriasVisibles);
    setExpanded(ids);
  };

  const handleInactivar = (cat: CategoriaAdmin, numHijos: number) => {
    const mensajeHijos = numHijos > 0
      ? `\n\nEsto también inactivará ${numHijos} subcategoría(s) hija(s) en cascada.`
      : '';

    setErrorAccion('');
    setDialog({
      open: true,
      titulo: 'Inactivar categoría',
      mensaje: `¿Inactivar "${cat.nombre}"?${mensajeHijos}`,
      onConfirm: () => {
        cambiarEstado(
          { id: cat.idCategoria, estado: 'Inactivo' },
          {
            onSuccess: (data) => {
              setDialog((d) => ({ ...d, open: false }));
              if (data.hijosInactivados > 0) {
                alert(`Se inactivaron ${data.hijosInactivados} subcategorías en cascada.`);
              }
            },
            onError: (err: unknown) => {
              setDialog((d) => ({ ...d, open: false }));
              setErrorAccion(mensajeErrorApi(err, 'No se pudo inactivar la categoría.'));
            },
          }
        );
      },
    });
  };

  const handleReactivar = (cat: CategoriaAdmin) => {
    setErrorAccion('');
    setDialog({
      open: true,
      titulo: 'Reactivar categoría',
      mensaje: `¿Reactivar "${cat.nombre}"?\n\nLas subcategorías hijas NO se reactivarán automáticamente.`,
      onConfirm: () => {
        cambiarEstado(
          { id: cat.idCategoria, estado: 'Activo' },
          {
            onSuccess: () => setDialog((d) => ({ ...d, open: false })),
            onError: (err: unknown) => {
              setDialog((d) => ({ ...d, open: false }));
              setErrorAccion(mensajeErrorApi(err, 'No se pudo reactivar la categoría.'));
            },
          }
        );
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader size="xl" showText={false} />
      </div>
    );
  }

  if (isError) {
    return <p className="text-red-500">Error al cargar categorías</p>;
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold text-gray-100">Categorías</h1>
        <div className="flex flex-wrap gap-2">
          <BotonMostrarDesactivados
            mostrar={mostrarDesactivados}
            onToggle={() => setMostrarDesactivados((prev) => !prev)}
          />
          <Button variant="gray" size="sm" onClick={expandirTodo}>
            <span className="hidden sm:inline">Expandir todo</span>
            <span className="sm:hidden">Expandir</span>
          </Button>
          {isAdmin && (
            <Button onClick={() => navigate('/admin/categorias/nueva')}>
              <HiPlus className="w-4 h-4" />
              Nueva categoría
            </Button>
          )}
        </div>
      </div>

      {errorAccion && (
        <Alert type="danger" className="mb-4" onDismiss={() => setErrorAccion('')}>
          {errorAccion}
        </Alert>
      )}

      {/* Árbol de categorías */}
      <Card variant="admin" padding="none" className="overflow-hidden">
        {categoriasVisibles.map((cat) => (
          <FilaCategoria
            key={cat.idCategoria}
            categoria={cat}
            nivel={0}
            expanded={expanded}
            onToggle={toggleExpand}
            onInactivar={handleInactivar}
            onReactivar={handleReactivar}
            isAdmin={isAdmin}
          />
        ))}
      </Card>

      {categoriasVisibles.length === 0 && (
        <p className="py-12 text-center text-gray-500">
          {mostrarDesactivados
            ? 'No hay categorías todavía.'
            : 'No hay categorías activas. Usa "Mostrar desactivados" para ver todas.'}
        </p>
      )}

      {/* Diálogo de confirmación */}
      <ConfirmDialog
        isOpen={dialog.open}
        title={dialog.titulo}
        message={dialog.mensaje}
        onConfirm={dialog.onConfirm}
        onCancel={() => setDialog((d) => ({ ...d, open: false }))}
      />
    </div>
  );
}
