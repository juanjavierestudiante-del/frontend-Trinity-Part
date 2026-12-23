import { useEffect, useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import { HiSearch } from 'react-icons/hi';
import Alert from '../../components/ui/Alert/Alert';
import Button from '../../components/ui/Button/Button';
import Input from '../../components/ui/Input/Input';
import Label from '../../components/ui/Label/Label';
import Loader from '../../components/ui/Loader/Loader';
import Select from '../../components/ui/Select/Select';
import BotonMostrarDesactivados from '../../components/admin/BotonMostrarDesactivados';
import ModalImagenesObjetivo from '../../components/admin/imagenes/ModalImagenesObjetivo';
import ResumenGaleriaImagenes from '../../components/admin/imagenes/ResumenGaleriaImagenes';
import TarjetaGaleriaProducto from '../../components/admin/imagenes/TarjetaGaleriaProducto';
import type { ObjetivoImagenGaleria } from '../../components/admin/imagenes/galeriaImagenes.utils';
import { useCategoriasAdmin } from '../../hooks/admin/useCategoriasAdmin';
import { useGaleriaImagenes } from '../../hooks/admin/useGaleriaImagenes';
import type { FiltroGaleriaImagenes } from '../../services/admin/galeriaImagenes.api';
import type { EstadoProductoAdmin } from '../../services/admin/producto.api';
import type { CategoriaAdmin } from '../../types/catalogo.types';
import { mensajeErrorApi } from '../../utils/apiError';

const LIMITE = 8;

const PAGINAS_FILTRO: { value: FiltroGaleriaImagenes; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'faltantes', label: 'Faltan imágenes' },
  { value: 'producto-sin-imagen', label: 'Producto sin imagen' },
  { value: 'variantes-sin-imagen', label: 'Variantes sin imagen propia' },
  { value: 'completos', label: 'Completos' },
];

const aplanarCategorias = (
  categorias: CategoriaAdmin[],
  nivel = 0,
): { categoria: CategoriaAdmin; nivel: number }[] => {
  const resultado: { categoria: CategoriaAdmin; nivel: number }[] = [];
  for (const categoria of categorias) {
    resultado.push({ categoria, nivel });
    resultado.push(...aplanarCategorias(categoria.subcategorias ?? [], nivel + 1));
  }
  return resultado;
};

export default function ImagenesPage() {
  const [pagina, setPagina] = useState(1);
  const [estado, setEstado] = useState('');
  const [mostrarDesactivados, setMostrarDesactivados] = useState(false);
  const [idCategoria, setIdCategoria] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [filtro, setFiltro] = useState<FiltroGaleriaImagenes>('todos');
  const [objetivo, setObjetivo] = useState<ObjetivoImagenGaleria | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setBusquedaAplicada(busqueda.trim());
      setPagina(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [busqueda]);

  const { data: categoriasRes } = useCategoriasAdmin();
  const categorias = useMemo(
    () => aplanarCategorias(categoriasRes ?? []),
    [categoriasRes],
  );

  const params = useMemo(
    () => ({
      page: pagina,
      limit: LIMITE,
      estado: (estado || undefined) as EstadoProductoAdmin | undefined,
      idCategoria: idCategoria ? Number(idCategoria) : undefined,
      busqueda: busquedaAplicada || undefined,
      mostrarDesactivados,
      filtro,
    }),
    [pagina, estado, idCategoria, busquedaAplicada, mostrarDesactivados, filtro],
  );

  const { data, isLoading, isError, isFetching, error } = useGaleriaImagenes(params);

  const productos = data?.data ?? [];
  const meta = data?.meta ?? { page: 1, limit: LIMITE, total: 0 };
  const totalPaginas = Math.max(1, Math.ceil(meta.total / Math.max(meta.limit, 1)));

  const toggleMostrarDesactivados = () => {
    const siguiente = !mostrarDesactivados;
    setMostrarDesactivados(siguiente);
    if (!siguiente && (estado === 'Inactivo' || estado === 'Descontinuado')) {
      setEstado('');
    }
    setPagina(1);
  };

  return (
    <div className="min-w-0">
      <header className="mb-5">
        <h1 className="text-2xl font-bold text-gray-100">Imágenes de productos y variantes</h1>
        <p className="mt-1 text-sm text-gray-400">
          Revisa la cobertura de imágenes del catálogo y carga las que falten a cada producto o
          variante.
        </p>
      </header>

      {data ? <ResumenGaleriaImagenes resumen={data.resumen} /> : null}

      <section
        aria-label="Filtros de la galería de imágenes"
        className="mb-5 rounded-card border border-white/10 bg-gray-800/60 p-4"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <Label htmlFor="galeria-busqueda" className="mb-1 block text-xs" dark>
              Buscar
            </Label>
            <Input
              id="galeria-busqueda"
              type="search"
              value={busqueda}
              dark
              placeholder="Nombre, slug o SKU"
              maxLength={100}
              icon={<HiSearch className="h-4 w-4" />}
              onChange={(event: ChangeEvent<HTMLInputElement>) => setBusqueda(event.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="galeria-categoria" className="mb-1 block text-xs" dark>
              Categoría
            </Label>
            <Select
              id="galeria-categoria"
              value={idCategoria}
              dark
              onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                setIdCategoria(event.target.value);
                setPagina(1);
              }}
            >
              <option value="">Todas</option>
              {categorias.map(({ categoria, nivel }) => (
                <option key={categoria.idCategoria} value={categoria.idCategoria}>
                  {'\u00A0'.repeat(nivel * 3)}
                  {categoria.nombre}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label htmlFor="galeria-estado" className="mb-1 block text-xs" dark>
              Estado
            </Label>
            <Select
              id="galeria-estado"
              value={estado}
              dark
              onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                const valor = event.target.value;
                setEstado(valor);
                if (valor === 'Inactivo' || valor === 'Descontinuado') {
                  setMostrarDesactivados(true);
                }
                setPagina(1);
              }}
            >
              <option value="">Todos</option>
              <option value="Activo">Activo</option>
              <option value="Borrador">Borrador</option>
              <option value="Inactivo">Inactivo</option>
              <option value="Descontinuado">Descontinuado</option>
            </Select>
          </div>

          <div className="flex items-end">
            <BotonMostrarDesactivados
              mostrar={mostrarDesactivados}
              onToggle={toggleMostrarDesactivados}
              className="w-full sm:w-auto"
            />
          </div>
        </div>

        <div
          className="mt-4 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filtro rápido por cobertura de imágenes"
        >
          {PAGINAS_FILTRO.map((opcion) => {
            const activo = filtro === opcion.value;
            return (
              <Button
                key={opcion.value}
                size="sm"
                variant={activo ? 'primary' : 'gray'}
                aria-pressed={activo}
                onClick={() => {
                  setFiltro(opcion.value);
                  setPagina(1);
                }}
              >
                {opcion.label}
              </Button>
            );
          })}
        </div>
      </section>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader size="xl" text="Cargando galería de imágenes…" />
        </div>
      ) : isError ? (
        <Alert type="danger">
          {mensajeErrorApi(error, 'No se pudo cargar la galería de imágenes.')}
        </Alert>
      ) : (
        <section
          aria-label="Galería de productos y variantes"
          aria-busy={isFetching}
          className={isFetching ? 'opacity-60 transition-opacity' : 'transition-opacity'}
        >
          {productos.length === 0 ? (
            <div className="rounded-card border border-white/10 bg-gray-800/60 py-12 text-center">
              <p className="text-gray-300">No hay productos que coincidan con los filtros.</p>
              <p className="mt-1 text-sm text-gray-500">
                Prueba a cambiar el filtro de cobertura, la categoría o la búsqueda.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {productos.map((producto) => (
                <TarjetaGaleriaProducto
                  key={producto.idProducto}
                  producto={producto}
                  onPonerImagen={setObjetivo}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {!isLoading && !isError && meta.total > 0 && (
        <div className="mt-4 flex flex-col gap-3 rounded-card border border-white/10 bg-gray-800/60 p-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-gray-400">
            Página {meta.page} de {totalPaginas} · {meta.total} producto
            {meta.total === 1 ? '' : 's'}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={pagina <= 1 || isFetching}
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
            >
              Anterior
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={pagina >= totalPaginas || isFetching}
              onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}

      {objetivo ? (
        <ModalImagenesObjetivo
          key={
            objetivo.tipo === 'producto'
              ? `producto-${objetivo.idProducto}`
              : `variante-${objetivo.idVariante}`
          }
          objetivo={objetivo}
          onClose={() => setObjetivo(null)}
        />
      ) : null}
    </div>
  );
}
