// Formulario de crear/editar categoría.

import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { CategoriaAdmin } from '../../types/catalogo.types';

import {
  useCategoriaAdmin,
  useCrearCategoria,
  useActualizarCategoria,
  useCategoriasAdmin,
} from '../../hooks/admin/useCategoriasAdmin';
import {
  useSubirImagenCategoria,
  useEliminarImagenCategoria,
} from '../../hooks/admin/useImagenes';
import { useAuthStore } from '../../store/auth.store';
import ZonaSubidaImagenes from '../../components/admin/ZonaSubidaImagenes';

import Button from '../../components/ui/Button/Button';
import Input from '../../components/ui/Input/Input';
import Textarea from '../../components/ui/Textarea/Textarea';
import Label from '../../components/ui/Label/Label';
import Loader from '../../components/ui/Loader/Loader';
import SelectCategoriaJerarquico from '../../components/admin/SelectCategoriaJerarquico';
import Card from '../../components/ui/Card/Card';
import Alert from '../../components/ui/Alert/Alert';
import { mensajeErrorApi } from '../../utils/apiError';
import type { CategoriaPayload } from '../../services/admin/categoria.api';

interface CategoriaFormularioProps {
  id?: string;
  categoriaExistente?: CategoriaAdmin;
  categorias?: CategoriaAdmin[];
}

function CategoriaFormulario({ id, categoriaExistente, categorias }: CategoriaFormularioProps) {
  const navigate = useNavigate();
  const esEdicion = !!id;

  // ==============================
  // MUTATIONS
  // ==============================

  const {
    mutate: crear,
    isPending: creando,
  } = useCrearCategoria();

  const {
    mutate: actualizar,
    isPending: actualizando,
  } = useActualizarCategoria();

  const usuario = useAuthStore((state) => state.user);
  const isAdmin = usuario?.rol === 'ADMIN';
  const { mutateAsync: subirImagen } = useSubirImagenCategoria();
  const { mutate: eliminarImagen } = useEliminarImagenCategoria();

  // ==============================
  // FORM
  // ==============================

  const [error, setError] = useState('');

  const [form, setForm] = useState(() => ({
    nombre: categoriaExistente?.nombre ?? '',
    idCategoriaPadre: categoriaExistente?.idCategoriaPadre ?? null,
    descripcion: categoriaExistente?.descripcion || '',
    orden: categoriaExistente?.orden || 0,
  }));

  // ==============================
  // SUBMIT
  // ==============================

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    setError('');

    if (!form.nombre.trim()) {
      setError('El nombre es obligatorio');
      return;
    }

    const body: CategoriaPayload = {
      nombre: form.nombre.trim(),
      descripcion: form.descripcion || null,
      orden: form.orden,
    };

    if (form.idCategoriaPadre !== null) {
      body.idCategoriaPadre = form.idCategoriaPadre;
    }

    if (esEdicion) {
      actualizar(
        { id: Number(id), body },
        {
          onSuccess: () => navigate('/admin/categorias'),
          onError: (err: unknown) => {
            setError(mensajeErrorApi(err, 'Error al actualizar la categoría'));
          },
        }
      );
      return;
    }

    crear(body, {
      onSuccess: () => navigate('/admin/categorias'),
      onError: (err: unknown) => {
        setError(mensajeErrorApi(err, 'Error al crear la categoría'));
      },
    });
  };

  const isPending = creando || actualizando;

  // ==============================
  // UI
  // ==============================

  return (
    <div className="mx-auto w-full max-w-2xl">
      <Card variant="admin" padding={false} className="p-4 sm:p-6">

        <h1 className="mb-5 text-2xl font-bold text-white">
          {esEdicion ? 'Editar categoría' : 'Nueva categoría'}
        </h1>

        {error && (
          <Alert type="danger" className="mb-4 border-red-700 bg-red-900/50 text-red-300">
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">

          {/* NOMBRE */}
          <div>
            <Label htmlFor="nombre" dark required>Nombre</Label>
            <Input
              id="nombre"
              value={form.nombre}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setForm({ ...form, nombre: e.target.value })
              }
              required
              dark
            />
          </div>

          {/* CATEGORÍA PADRE */}
          <div>
            <Label dark>Categoría padre</Label>
            <SelectCategoriaJerarquico
              categorias={categorias || []}
              value={form.idCategoriaPadre}
              onChange={(val) => setForm({ ...form, idCategoriaPadre: val })}
              excludeId={esEdicion ? Number(id) : undefined}
              dark
            />
          </div>

          {/* DESCRIPCIÓN */}
          <div>
            <Label htmlFor="descripcion" dark>Descripción</Label>
            <Textarea
              id="descripcion"
              rows={3}
              value={form.descripcion}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setForm({ ...form, descripcion: e.target.value })
              }
              placeholder="Descripción opcional de la categoría"
              dark
            />
          </div>

          {/* ORDEN */}
          <div>
            <Label htmlFor="orden" dark>Orden</Label>
            <Input
              id="orden"
              type="number"
              value={form.orden}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setForm({ ...form, orden: Number(e.target.value) })
              }
              dark
            />
          </div>

          {/* IMAGEN DE CATEGORÍA */}
          {esEdicion && (
            <div>
              <Label dark>Imagen de la categoría</Label>
              <ZonaSubidaImagenes
                multiple={false}
                maxFiles={1}
                emptyMessage="Sin imagen"
                uploadLabel="Agregar imagen"
                existingImages={
                  categoriaExistente?.imagenUrl
                    ? [
                        {
                          id: categoriaExistente.idCategoria,
                          url: categoriaExistente.imagenUrl,
                        },
                      ]
                    : []
                }
                onUpload={async (files) => {
                  const archivo = files[0];
                  if (archivo) {
                    await subirImagen({ idCategoria: Number(id), archivo });
                  }
                }}
                onRemoveExisting={
                  isAdmin && categoriaExistente?.imagenUrl
                    ? () => eliminarImagen(Number(id))
                    : undefined
                }
              />
            </div>
          )}

          {/* BOTONES */}
          <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row">
            <Button className="w-full sm:w-auto" type="submit" disabled={isPending}>
              {isPending
                ? 'Guardando...'
                : esEdicion ? 'Guardar cambios' : 'Crear categoría'}
            </Button>
            <Button
              variant="gray"
              className="w-full sm:w-auto"
              type="button"
              onClick={() => navigate('/admin/categorias')}
              disabled={isPending}
            >
              Cancelar
            </Button>
          </div>

        </form>
      </Card>
    </div>
  );
}

export default function CategoriaFormPage() {
  const { id } = useParams<{ id: string }>();
  const esEdicion = !!id;
  const { data: categoriaExistente, isLoading: loadingCategoria } = useCategoriaAdmin(Number(id));
  const { data: categorias, isLoading: loadingCategorias } = useCategoriasAdmin();

  if ((esEdicion && loadingCategoria) || loadingCategorias) {
    return <div className="flex items-center justify-center min-h-screen"><Loader size="xl" showText={false} /></div>;
  }

  const claveFormulario = esEdicion
    ? categoriaExistente ? `editar:${categoriaExistente.idCategoria}` : `pendiente:${id}`
    : 'nueva';

  return <CategoriaFormulario key={claveFormulario} id={id} categoriaExistente={categoriaExistente} categorias={categorias} />;
}
