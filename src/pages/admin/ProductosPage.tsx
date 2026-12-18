import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { HiPlus, HiPencil, HiCheck, HiX, HiRefresh, HiSearch } from 'react-icons/hi'
import {
  useProductosAdmin,
  useCambiarEstadoProducto,
} from '../../hooks/admin/useProductosAdmin'
import { useCategoriasAdmin } from '../../hooks/admin/useCategoriasAdmin'
import { useAuthStore } from '../../store/auth.store'
import type { CategoriaAdmin } from '../../types/catalogo.types'
import type {
  EstadoProductoAdmin,
  ProductoAdminListadoItem,
} from '../../services/admin/producto.api'
import type { ApiErrorBody } from '../../types/api.types'
import Table from '../../components/ui/Table/Table'
import TableHead from '../../components/ui/Table/TableHead'
import TableBody from '../../components/ui/Table/TableBody'
import TableRow from '../../components/ui/Table/TableRow'
import TableCell from '../../components/ui/Table/TableCell'
import TableHeadCell from '../../components/ui/Table/TableHeadCell'
import Badge from '../../components/ui/Badge/Badge'
import Button from '../../components/ui/Button/Button'
import Loader from '../../components/ui/Loader/Loader'
import Input from '../../components/ui/Input/Input'
import Select from '../../components/ui/Select/Select'
import Label from '../../components/ui/Label/Label'
import Modal from '../../components/ui/Modal/Modal'
import Alert from '../../components/ui/Alert/Alert'
import BotonMostrarDesactivados from '../../components/admin/BotonMostrarDesactivados'

const LIMITE = 10

const colorEstado: Record<EstadoProductoAdmin, string> = {
  Activo: 'success',
  Inactivo: 'warning',
  Borrador: 'gray',
  Descontinuado: 'danger',
}

const aplanarCategorias = (
  categorias: CategoriaAdmin[],
  nivel = 0,
): { categoria: CategoriaAdmin; nivel: number }[] => {
  const resultado: { categoria: CategoriaAdmin; nivel: number }[] = []
  for (const cat of categorias) {
    resultado.push({ categoria: cat, nivel })
    resultado.push(...aplanarCategorias(cat.subcategorias ?? [], nivel + 1))
  }
  return resultado
}

const mensajeDeError = (error: unknown): string => {
  if (isAxiosError<ApiErrorBody>(error)) {
    const mensaje = error.response?.data?.message
    if (Array.isArray(mensaje)) return mensaje.join('. ')
    if (typeof mensaje === 'string' && mensaje) return mensaje
    return error.message
  }
  if (error instanceof Error && error.message) return error.message
  return 'No se pudo completar la operación'
}

export default function ProductosPage() {
  const navigate = useNavigate()
  const usuario = useAuthStore((state) => state.user)
  const isAdmin = usuario?.rol === 'ADMIN'

  const [pagina, setPagina] = useState(1)
  const [estado, setEstado] = useState('')
  const [mostrarDesactivados, setMostrarDesactivados] = useState(false)
  const [idCategoria, setIdCategoria] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [busquedaAplicada, setBusquedaAplicada] = useState('')

  const [productoSeleccionado, setProductoSeleccionado] =
    useState<ProductoAdminListadoItem | null>(null)
  const [modalDesactivar, setModalDesactivar] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [accionEnCurso, setAccionEnCurso] = useState<number | null>(null)

  const toggleMostrarDesactivados = () => {
    const siguiente = !mostrarDesactivados
    setMostrarDesactivados(siguiente)
    if (!siguiente && (estado === 'Inactivo' || estado === 'Descontinuado')) {
      setEstado('')
    }
    setPagina(1)
  }

  const { data: categoriasRes } = useCategoriasAdmin()
  const categorias = aplanarCategorias(categoriasRes ?? [])

  const { data, isLoading, isError, isFetching } = useProductosAdmin({
    page: pagina,
    limit: LIMITE,
    estado: (estado || undefined) as EstadoProductoAdmin | undefined,
    idCategoria: idCategoria ? Number(idCategoria) : undefined,
    busqueda: busquedaAplicada || undefined,
    mostrarDesactivados,
  })

  const productos = data?.data ?? []
  const meta = data?.meta ?? { page: 1, limit: LIMITE, total: 0 }
  const totalPaginas = Math.max(1, Math.ceil(meta.total / Math.max(meta.limit, 1)))

  const { mutate: cambiarEstado, isPending: cambiandoEstado } = useCambiarEstadoProducto()

  const aplicarCambioEstado = (
    producto: ProductoAdminListadoItem,
    nuevoEstado: EstadoProductoAdmin,
    motivoTexto?: string,
  ) => {
    setErrorAccion(null)
    setAccionEnCurso(producto.idProducto)
    cambiarEstado(
      {
        idProducto: producto.idProducto,
        body: {
          estado: nuevoEstado,
          motivo: motivoTexto?.trim() ? motivoTexto.trim() : null,
        },
      },
      {
        onSuccess: () => {
          setModalDesactivar(false)
          setMotivo('')
          setProductoSeleccionado(null)
        },
        onError: (error) => setErrorAccion(mensajeDeError(error)),
        onSettled: () => setAccionEnCurso(null),
      },
    )
  }

  const abrirDesactivar = (producto: ProductoAdminListadoItem) => {
    setErrorAccion(null)
    setProductoSeleccionado(producto)
    setMotivo('')
    setModalDesactivar(true)
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Productos</h1>
          <p className="text-sm text-gray-400">
            {isLoading ? 'Cargando…' : `${meta.total} producto${meta.total === 1 ? '' : 's'} en total`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BotonMostrarDesactivados
            mostrar={mostrarDesactivados}
            onToggle={toggleMostrarDesactivados}
          />
          {isAdmin && (
            <Button size="md" icon={HiPlus} onClick={() => navigate('/admin/productos/nuevo')}>
              Nuevo producto
            </Button>
          )}
        </div>
      </div>

      {!isAdmin && (
        <div className="mb-4">
          <Alert type="info">
            Tu rol es de solo lectura: puedes consultar el catálogo, pero no modificar su estado.
          </Alert>
        </div>
      )}

      {errorAccion && (
        <div className="mb-4">
          <Alert type="danger" onDismiss={() => setErrorAccion(null)}>
            {errorAccion}
          </Alert>
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 rounded-card border border-white/10 bg-gray-800/60 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label htmlFor="filtro-estado" className="mb-1 block text-xs" dark>
            Estado
          </Label>
          <Select
            id="filtro-estado"
            value={estado}
            dark
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
              const valor = e.target.value
              setEstado(valor)
              if (valor === 'Inactivo' || valor === 'Descontinuado') {
                setMostrarDesactivados(true)
              }
              setPagina(1)
            }}
          >
            <option value="">Todos</option>
            <option value="Borrador">Borrador</option>
            <option value="Activo">Activo</option>
            <option value="Inactivo">Inactivo</option>
            <option value="Descontinuado">Descontinuado</option>
          </Select>
        </div>

        <div>
          <Label htmlFor="filtro-categoria" className="mb-1 block text-xs" dark>
            Categoría
          </Label>
          <Select
            id="filtro-categoria"
            value={idCategoria}
            dark
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
              setIdCategoria(e.target.value)
              setPagina(1)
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

        <div className="sm:col-span-2">
          <Label htmlFor="filtro-busqueda" className="mb-1 block text-xs" dark>
            Buscar por nombre o slug
          </Label>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              setBusquedaAplicada(busqueda.trim())
              setPagina(1)
            }}
          >
            <Input
              id="filtro-busqueda"
              value={busqueda}
              dark
              placeholder="Ej. alambre"
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBusqueda(e.target.value)}
            />
            <Button type="submit" size="md" icon={HiSearch} aria-label="Buscar">
              Buscar
            </Button>
          </form>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader size="xl" showText={false} />
        </div>
      ) : isError ? (
        <div className="py-12">
          <Alert type="danger">No se pudo cargar el listado de productos.</Alert>
        </div>
      ) : productos.length === 0 ? (
        <div className="rounded-card border border-white/10 bg-gray-800/60 py-12 text-center">
          <p className="text-gray-300">No hay productos que coincidan con los filtros.</p>
          <p className="mt-1 text-sm text-gray-500">Prueba a limpiar el estado o la categoría.</p>
        </div>
      ) : (
        <div className={isFetching ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <Table dark>
            <TableHead dark>
              <TableRow dark>
                <TableHeadCell>Producto</TableHeadCell>
                <TableHeadCell className="hidden md:table-cell">Categoría</TableHeadCell>
                <TableHeadCell className="hidden lg:table-cell">Atributo principal</TableHeadCell>
                <TableHeadCell>Estado</TableHeadCell>
                <TableHeadCell>Acciones</TableHeadCell>
              </TableRow>
            </TableHead>

            <TableBody dark>
              {productos.map((producto) => (
                <TableRow key={producto.idProducto} dark hoverable>
                  <TableCell dark className="font-medium">
                    <div className="max-w-[12rem] truncate text-gray-100 sm:max-w-none">
                      {producto.nombre}
                    </div>
                    <div className="hidden text-xs text-gray-500 sm:block">{producto.slug}</div>
                    <div className="mt-1 text-xs text-gray-400 md:hidden">
                      {producto.categoria.nombre}
                    </div>
                  </TableCell>

                  <TableCell dark className="hidden md:table-cell">
                    {producto.categoria.nombre}
                  </TableCell>

                  <TableCell dark className="hidden lg:table-cell">
                    {producto.atributoPrincipal?.nombre ?? '—'}
                  </TableCell>

                  <TableCell dark>
                    <Badge variant={colorEstado[producto.estado]}>
                      {producto.estado}
                    </Badge>
                    {producto.estado === 'Inactivo' && producto.motivoDesactivacion && (
                      <p className="mt-1 max-w-[14rem] truncate text-xs text-gray-400">
                        {producto.motivoDesactivacion}
                      </p>
                    )}
                  </TableCell>

                  <TableCell dark>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant="light"
                        icon={HiPencil}
                        onClick={() => navigate(`/admin/productos/${producto.idProducto}/editar`)}
                        aria-label={`Editar ${producto.nombre}`}
                      >
                        Editar
                      </Button>

                      {isAdmin && producto.estado === 'Borrador' && (
                        <Button
                          size="sm"
                          variant="success"
                          icon={HiCheck}
                          loading={cambiandoEstado && accionEnCurso === producto.idProducto}
                          onClick={() => aplicarCambioEstado(producto, 'Activo')}
                        >
                          Activar
                        </Button>
                      )}

                      {isAdmin && producto.estado === 'Activo' && (
                        <Button
                          size="sm"
                          variant="warning"
                          icon={HiX}
                          onClick={() => abrirDesactivar(producto)}
                        >
                          Desactivar
                        </Button>
                      )}

                      {isAdmin &&
                        (producto.estado === 'Inactivo' || producto.estado === 'Descontinuado') && (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={HiRefresh}
                            loading={cambiandoEstado && accionEnCurso === producto.idProducto}
                            onClick={() => aplicarCambioEstado(producto, 'Borrador')}
                          >
                            Reactivar
                          </Button>
                        )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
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

      <Modal
        isOpen={modalDesactivar}
        onClose={() => {
          setModalDesactivar(false)
          setMotivo('')
          setProductoSeleccionado(null)
        }}
        title={`Desactivar ${productoSeleccionado?.nombre ?? ''}`}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setModalDesactivar(false)
                setMotivo('')
                setProductoSeleccionado(null)
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              loading={cambiandoEstado}
              onClick={() => {
                if (productoSeleccionado) {
                  aplicarCambioEstado(productoSeleccionado, 'Inactivo', motivo)
                }
              }}
            >
              Desactivar
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-700">
            El producto dejará de mostrarse en la tienda. El motivo es opcional (máximo 255
            caracteres).
          </p>
          <div>
            <Label htmlFor="motivo-desactivacion" className="mb-1 block text-sm">
              Motivo
            </Label>
            <Input
              id="motivo-desactivacion"
              value={motivo}
              maxLength={255}
              placeholder="Ej. Sin stock del proveedor"
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMotivo(e.target.value)}
            />
            <p className="mt-1 text-right text-xs text-gray-500">{motivo.length}/255</p>
          </div>
        </div>
      </Modal>
    </div>
  )
}
