import { useState, type ChangeEvent, type FormEvent } from 'react'
import { HiCheck, HiCheckCircle, HiRefresh, HiStatusOnline, HiX, HiXCircle } from 'react-icons/hi'
import { useCategoriaAdmin } from '../../hooks/admin/useCategoriasAdmin'
import { useListasPrecioAdmin } from '../../hooks/admin/useListasPrecioAdmin'
import { usePresentacionesAdmin } from '../../hooks/admin/usePresentacionesAdmin'
import { useCambiarEstadoProducto } from '../../hooks/admin/useProductosAdmin'
import { useVariantesAdmin } from '../../hooks/admin/useVariantes'
import type {
  EstadoProductoAdmin,
  ProductoAdminDetalle,
} from '../../services/admin/producto.api'
import { useAuthStore } from '../../store/auth.store'
import { mensajeErrorApi } from '../../utils/apiError'
import Alert from '../ui/Alert/Alert'
import Badge from '../ui/Badge/Badge'
import Button from '../ui/Button/Button'
import Input from '../ui/Input/Input'
import Loader from '../ui/Loader/Loader'

interface Props {
  producto: ProductoAdminDetalle
}

const COLOR_ESTADO: Record<EstadoProductoAdmin, string> = {
  Activo: 'success',
  Inactivo: 'warning',
  Borrador: 'gray',
  Descontinuado: 'danger',
}

export default function EstadoProductoTab({ producto }: Props) {
  const esAdmin = useAuthStore((state) => state.user?.rol === 'ADMIN')

  const categoria = useCategoriaAdmin(producto.categoria.idCategoria)
  const listas = useListasPrecioAdmin(producto.idProducto)
  const variantes = useVariantesAdmin(producto.idProducto)
  const presentaciones = usePresentacionesAdmin(producto.idProducto)
  const cambiarEstado = useCambiarEstadoProducto()

  const [error, setError] = useState<string | null>(null)
  const [desactivando, setDesactivando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [errorMotivo, setErrorMotivo] = useState('')

  const cargando =
    categoria.isLoading ||
    listas.isLoading ||
    variantes.isLoading ||
    presentaciones.isLoading

  const listaPrincipal = (listas.data ?? []).find((lista) => lista.esPrincipal)
  const variantesActivas = (variantes.data ?? []).filter(
    (variante) => variante.estado === 'Activo',
  ).length
  const presentacionesValidas = (presentaciones.data ?? []).filter(
    (presentacion) =>
      presentacion.estado === 'Activo' &&
      presentacion.estadoPrecioPrincipal === 'Activo',
  ).length

  const requisitos = [
    {
      clave: 'categoria',
      etiqueta: 'Categoría activa',
      cumple: categoria.data?.estado === 'Activo',
      detalle: categoria.data?.nombre ?? 'Sin categoría',
    },
    {
      clave: 'lista',
      etiqueta: 'Lista principal activa',
      cumple: listaPrincipal?.estado === 'Activo',
      detalle: listaPrincipal?.nombre ?? 'Sin lista principal',
    },
    {
      clave: 'variante',
      etiqueta: 'Al menos una variante activa',
      cumple: variantesActivas > 0,
      detalle: `${variantesActivas} de ${variantes.data?.length ?? 0} activas`,
    },
    {
      clave: 'presentacion',
      etiqueta: 'Al menos una presentación activa con precio activo',
      cumple: presentacionesValidas > 0,
      detalle: `${presentacionesValidas} de ${presentaciones.data?.length ?? 0} válidas`,
    },
  ]

  const hijosInactivos = [
    {
      nombre: 'Variantes',
      total: variantes.data?.length ?? 0,
      inactivos: (variantes.data ?? []).filter((v) => v.estado === 'Inactivo').length,
    },
    {
      nombre: 'Presentaciones',
      total: presentaciones.data?.length ?? 0,
      inactivos: (presentaciones.data ?? []).filter((p) => p.estado === 'Inactivo').length,
    },
    {
      nombre: 'Listas de precios',
      total: listas.data?.length ?? 0,
      inactivos: (listas.data ?? []).filter((l) => l.estado === 'Inactivo').length,
    },
  ]

  const aplicarCambio = (estado: EstadoProductoAdmin, motivoTexto?: string) => {
    setError(null)
    cambiarEstado.mutate(
      {
        idProducto: producto.idProducto,
        body: { estado, motivo: motivoTexto ?? null },
      },
      {
        onSuccess: () => {
          setDesactivando(false)
          setMotivo('')
          setErrorMotivo('')
        },
        onError: (err) =>
          setError(
            mensajeErrorApi(err, 'No se pudo cambiar el estado del producto.'),
          ),
      },
    )
  }

  const confirmarDesactivacion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!motivo.trim()) {
      setErrorMotivo('Indica un motivo para desactivar el producto.')
      return
    }
    setErrorMotivo('')
    aplicarCambio('Inactivo', motivo.trim())
  }

  return (
    <section className="space-y-5" aria-labelledby="estado-producto-titulo">
      <div>
        <h2 id="estado-producto-titulo" className="text-lg font-semibold text-gray-100">
          Ciclo de vida del producto
        </h2>
        <p className="mt-1 text-sm text-gray-400">
          Activa, desactiva o devuelve a borrador el producto y revisa los requisitos.
        </p>
      </div>

      {!esAdmin && (
        <p className="rounded-lg border border-gray-700 bg-gray-900/30 p-4 text-sm text-gray-400">
          Solo un administrador puede cambiar el estado del producto.
        </p>
      )}

      {error && (
        <Alert type="danger" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      <div className="rounded-lg border border-gray-700 bg-gray-900/40 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <HiStatusOnline className="h-5 w-5 text-primary-light" aria-hidden="true" />
            <span className="text-sm text-gray-300">Estado actual</span>
            <Badge variant={COLOR_ESTADO[producto.estado]}>{producto.estado}</Badge>
          </div>

          {esAdmin && producto.estado === 'Borrador' && (
            <Button
              variant="success"
              icon={HiCheck}
              loading={cambiarEstado.isPending}
              disabled={cargando}
              onClick={() => aplicarCambio('Activo')}
            >
              Activar producto
            </Button>
          )}

          {esAdmin && producto.estado === 'Activo' && !desactivando && (
            <Button
              variant="warning"
              icon={HiX}
              onClick={() => {
                setError(null)
                setErrorMotivo('')
                setDesactivando(true)
              }}
            >
              Desactivar
            </Button>
          )}

          {esAdmin &&
            (producto.estado === 'Inactivo' || producto.estado === 'Descontinuado') && (
              <Button
                variant="secondary"
                icon={HiRefresh}
                loading={cambiarEstado.isPending}
                onClick={() => aplicarCambio('Borrador')}
              >
                Volver a Borrador
              </Button>
            )}
        </div>

        {producto.estado === 'Activo' && producto.fechaPublicacion && (
          <p className="mt-3 text-xs text-gray-500">
            Publicado el {new Date(producto.fechaPublicacion).toLocaleString('es-ES')}
          </p>
        )}

        {producto.estado !== 'Activo' &&
          producto.estado !== 'Borrador' &&
          producto.motivoDesactivacion && (
            <p className="mt-3 text-sm text-gray-300">
              Motivo de desactivación: {producto.motivoDesactivacion}
            </p>
          )}
      </div>

      {esAdmin && desactivando && (
        <form
          onSubmit={confirmarDesactivacion}
          className="rounded-lg border border-gray-700 bg-gray-900/40 p-4"
        >
          <p className="text-sm text-gray-300">
            El producto dejará de mostrarse en la tienda y sus hijos (variantes,
            presentaciones, listas y atributos) se desactivarán en cascada.
          </p>
          <div className="mt-3">
            <Input
              id="estado-motivo"
              label="Motivo de la desactivación"
              dark
              required
              maxLength={255}
              value={motivo}
              placeholder="Ej. Sin stock del proveedor"
              onChange={(event: ChangeEvent<HTMLInputElement>) => setMotivo(event.target.value)}
            />
            <p className="mt-1 text-right text-xs text-gray-500">{motivo.length}/255</p>
          </div>
          {errorMotivo && (
            <p role="alert" className="mt-2 text-sm text-red-300">
              {errorMotivo}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="submit"
              size="sm"
              variant="danger"
              loading={cambiarEstado.isPending}
            >
              Confirmar desactivación
            </Button>
            <Button
              type="button"
              size="sm"
              variant="gray"
              onClick={() => {
                setDesactivando(false)
                setMotivo('')
                setErrorMotivo('')
              }}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {(producto.estado === 'Inactivo' || producto.estado === 'Descontinuado') && (
        <Alert type="warning">
          Los hijos no se reactivan automáticamente al volver a Borrador. Reactiva uno a
          uno la lista principal, las variantes y las presentaciones (con su precio) antes
          de activar el producto.
          <ul className="mt-2 list-inside list-disc text-sm">
            {hijosInactivos.map((hijo) => (
              <li key={hijo.nombre}>
                {hijo.nombre}: {hijo.inactivos} de {hijo.total} inactivos
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <div className="rounded-lg border border-gray-700 bg-gray-900/30 p-4">
        <h3 className="text-sm font-semibold text-gray-100">Requisitos para activar</h3>
        {cargando ? (
          <div className="flex justify-center py-4">
            <Loader size="md" showText={false} />
          </div>
        ) : (
          <ul className="mt-3 space-y-2" aria-label="Requisitos para activar el producto">
            {requisitos.map((requisito) => (
              <li
                key={requisito.clave}
                className="flex items-start gap-2 text-sm"
              >
                {requisito.cumple ? (
                  <HiCheckCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-green-400"
                    aria-hidden="true"
                  />
                ) : (
                  <HiXCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-red-400"
                    aria-hidden="true"
                  />
                )}
                <span className={requisito.cumple ? 'text-gray-200' : 'text-red-300'}>
                  {requisito.etiqueta}
                  <span className="ml-2 text-xs text-gray-500">{requisito.detalle}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
