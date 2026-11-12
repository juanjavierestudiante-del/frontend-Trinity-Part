import { Fragment, useState } from 'react'
import { HiCheck, HiPencil, HiPlus, HiX } from 'react-icons/hi'
import type { Producto } from '../../types/catalogo.types'
import { useAtributosAdmin } from '../../hooks/admin/useAtributosAdmin'
import {
  useActualizarAtributoProductoAdmin,
  useCambiarEstadoAtributoProductoAdmin,
  useCrearAtributoProductoAdmin,
  useProductoAtributosAdmin,
} from '../../hooks/admin/useProductoAtributosAdmin'
import type { ProductoAtributoAdmin } from '../../services/admin/productoAtributo.api'
import { useAuthStore } from '../../store/auth.store'
import { mensajeErrorApi } from '../../utils/apiError'
import Alert from '../ui/Alert/Alert'
import Badge from '../ui/Badge/Badge'
import Button from '../ui/Button/Button'
import Loader from '../ui/Loader/Loader'
import Table from '../ui/Table/Table'
import TableBody from '../ui/Table/TableBody'
import TableCell from '../ui/Table/TableCell'
import TableHead from '../ui/Table/TableHead'
import TableHeadCell from '../ui/Table/TableHeadCell'
import TableRow from '../ui/Table/TableRow'
import AtributoProductoFormulario from './AtributoProductoFormulario'

interface Props {
  producto: Producto
}

const ETIQUETA_TIPO = {
  TEXTO: 'Texto',
  NUMERO: 'Número',
  BOOLEANO: 'Booleano',
} as const

function formatearValor(fila: ProductoAtributoAdmin): string {
  switch (fila.atributo.tipo) {
    case 'TEXTO':
      return fila.valorTexto ?? '—'
    case 'NUMERO':
      if (fila.valorNumero === null) return '—'
      return fila.atributo.unidad
        ? `${fila.valorNumero} ${fila.atributo.unidad}`
        : fila.valorNumero
    case 'BOOLEANO':
      return fila.valorBooleano === null ? '—' : fila.valorBooleano ? 'Sí' : 'No'
  }
}

export default function AtributosProductoTab({ producto }: Props) {
  const esAdmin = useAuthStore((state) => state.user?.rol === 'ADMIN')
  const {
    data: atributosProducto = [],
    isLoading,
    isError,
  } = useProductoAtributosAdmin(producto.idProducto)
  const { data: catalogo } = useAtributosAdmin(1, 50)

  const crear = useCrearAtributoProductoAdmin(producto.idProducto)
  const actualizar = useActualizarAtributoProductoAdmin(producto.idProducto)
  const cambiarEstado = useCambiarEstadoAtributoProductoAdmin(producto.idProducto)

  const [error, setError] = useState<string | null>(null)
  const [creando, setCreando] = useState(false)
  const [idEditando, setIdEditando] = useState<number | null>(null)

  const atributosActivos = (catalogo?.data ?? []).filter(
    (atributo) => atributo.estado === 'Activo',
  )
  const idsUsados = atributosProducto.map((fila) => fila.idAtributo)

  if (isLoading) return <Loader size="md" showText={false} />

  if (isError) {
    return (
      <Alert type="danger">No se pudieron cargar los atributos del producto.</Alert>
    )
  }

  const alternarEstado = (fila: ProductoAtributoAdmin) => {
    setError(null)
    cambiarEstado.mutate(
      {
        idAtributo: fila.idAtributo,
        estado: fila.estado === 'Activo' ? 'Inactivo' : 'Activo',
      },
      {
        onError: (err) =>
          setError(mensajeErrorApi(err, 'No se pudo cambiar el estado del atributo.')),
      },
    )
  }

  return (
    <section className="space-y-4" aria-labelledby="atributos-producto-titulo">
      <div>
        <h2 id="atributos-producto-titulo" className="text-lg font-semibold text-gray-100">
          Atributos del producto
        </h2>
        <p className="mt-1 text-sm text-gray-400">
          Atributos secundarios con su valor según el tipo. El atributo principal no puede
          repetirse.
        </p>
      </div>

      {!esAdmin && (
        <p className="rounded-lg border border-gray-700 bg-gray-900/30 p-4 text-sm text-gray-400">
          Solo un administrador puede crear o modificar atributos del producto.
        </p>
      )}

      {error && (
        <Alert type="danger" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      {esAdmin && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-gray-300">
            Atributos ({atributosProducto.length})
          </p>
          <Button
            size="sm"
            icon={HiPlus}
            onClick={() => {
              setError(null)
              setIdEditando(null)
              setCreando((prev) => !prev)
            }}
          >
            {creando ? 'Cerrar formulario' : 'Nuevo atributo'}
          </Button>
        </div>
      )}

      {esAdmin && creando && (
        <AtributoProductoFormulario
          modo="crear"
          atributos={atributosActivos}
          idAtributoPrincipal={producto.idAtributoPrincipal}
          idsUsados={idsUsados}
          guardando={crear.isPending}
          onCancelar={() => setCreando(false)}
          onGuardar={(body) => {
            setError(null)
            crear.mutate(body, {
              onSuccess: () => setCreando(false),
              onError: (err) =>
                setError(mensajeErrorApi(err, 'No se pudo añadir el atributo.')),
            })
          }}
        />
      )}

      {atributosProducto.length === 0 ? (
        <p className="rounded-lg border border-gray-700 bg-gray-900/30 p-4 text-sm text-gray-400">
          Sin atributos secundarios todavía.
        </p>
      ) : (
        <Table dark>
          <TableHead dark>
            <TableRow dark>
              <TableHeadCell>Atributo</TableHeadCell>
              <TableHeadCell className="hidden sm:table-cell">Tipo</TableHeadCell>
              <TableHeadCell>Valor</TableHeadCell>
              <TableHeadCell className="hidden md:table-cell">Orden</TableHeadCell>
              <TableHeadCell>Estado</TableHeadCell>
              {esAdmin && <TableHeadCell>Acciones</TableHeadCell>}
            </TableRow>
          </TableHead>
          <TableBody dark>
            {atributosProducto.map((fila) => {
              const editando = idEditando === fila.idAtributo
              return (
                <Fragment key={fila.idAtributo}>
                  <TableRow dark>
                    <TableCell dark className="font-medium">
                      {fila.atributo.nombre}
                    </TableCell>
                    <TableCell dark className="hidden sm:table-cell">
                      {ETIQUETA_TIPO[fila.atributo.tipo]}
                    </TableCell>
                    <TableCell dark>{formatearValor(fila)}</TableCell>
                    <TableCell dark className="hidden md:table-cell">
                      {fila.orden}
                    </TableCell>
                    <TableCell dark>
                      <Badge variant={fila.estado === 'Activo' ? 'success' : 'gray'}>
                        {fila.estado}
                      </Badge>
                    </TableCell>
                    {esAdmin && (
                      <TableCell dark>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="xs"
                            variant="light"
                            icon={HiPencil}
                            onClick={() => {
                              setError(null)
                              setCreando(false)
                              setIdEditando(editando ? null : fila.idAtributo)
                            }}
                          >
                            {editando ? 'Cerrar' : 'Editar'}
                          </Button>
                          <Button
                            size="xs"
                            variant={fila.estado === 'Activo' ? 'danger' : 'success'}
                            icon={fila.estado === 'Activo' ? HiX : HiCheck}
                            loading={
                              cambiarEstado.isPending &&
                              cambiarEstado.variables?.idAtributo === fila.idAtributo
                            }
                            onClick={() => alternarEstado(fila)}
                          >
                            {fila.estado === 'Activo' ? 'Desactivar' : 'Activar'}
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>

                  {editando && (
                    <tr>
                      <td colSpan={esAdmin ? 6 : 5} className="bg-gray-900/40 px-4 py-4">
                        <AtributoProductoFormulario
                          modo="editar"
                          atributoProducto={fila}
                          atributos={atributosActivos}
                          idAtributoPrincipal={producto.idAtributoPrincipal}
                          idsUsados={idsUsados}
                          guardando={actualizar.isPending}
                          onCancelar={() => setIdEditando(null)}
                          onGuardar={(body) => {
                            setError(null)
                            actualizar.mutate(
                              { idAtributo: fila.idAtributo, body },
                              {
                                onSuccess: () => setIdEditando(null),
                                onError: (err) =>
                                  setError(
                                    mensajeErrorApi(
                                      err,
                                      'No se pudo guardar el atributo.',
                                    ),
                                  ),
                              },
                            )
                          }}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </TableBody>
        </Table>
      )}
    </section>
  )
}
