import { Fragment, useState } from 'react'
import { HiCheck, HiPencil, HiPlus, HiX } from 'react-icons/hi'
import { useMarcas } from '../../hooks/admin/useAuxiliares'
import { useValoresAtributoAdmin } from '../../hooks/admin/useAtributosAdmin'
import { useListasPrecioAdmin } from '../../hooks/admin/useListasPrecioAdmin'
import {
  useActualizarVarianteAdmin,
  useCambiarEstadoVarianteAdmin,
  useCrearVarianteAdmin,
  useVariantesAdmin,
} from '../../hooks/admin/useVariantes'
import type { TipoVisualizacionAtributo } from '../../types/catalogo.types'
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
import VarianteFormulario from './VarianteFormulario'
import VarianteImagenes from './VarianteImagenes'
import VarianteStock from './VarianteStock'

interface Props {
  idProducto: number
  idAtributoPrincipal: number | null
  tipoVisualizacion: TipoVisualizacionAtributo | null
}

const HEX = /^#(?:[\da-fA-F]{3}|[\da-fA-F]{6})$/

function ColorVariante({
  valor,
  visualValue,
  conSwatch,
}: {
  valor: string | null
  visualValue: string | null
  conSwatch: boolean
}) {
  if (valor === null) {
    return <span className="text-gray-400">Presentación única</span>
  }
  return (
    <span className="inline-flex items-center gap-2">
      {conSwatch && visualValue && HEX.test(visualValue) && (
        <span
          className="h-4 w-4 shrink-0 rounded-full border border-gray-500"
          style={{ backgroundColor: visualValue }}
          aria-hidden="true"
        />
      )}
      <span>{valor}</span>
    </span>
  )
}

export default function VarianteEditor({
  idProducto,
  idAtributoPrincipal,
  tipoVisualizacion,
}: Props) {
  const esAdmin = useAuthStore((state) => state.user?.rol === 'ADMIN')

  const { data: variantes = [], isLoading, isError } = useVariantesAdmin(idProducto)
  const { data: listasRespuesta } = useListasPrecioAdmin(idProducto)
  const { data: valoresRespuesta } = useValoresAtributoAdmin(
    idAtributoPrincipal ?? 0,
    1,
    50,
  )
  const { data: marcas = [] } = useMarcas()

  const crear = useCrearVarianteAdmin(idProducto)
  const actualizar = useActualizarVarianteAdmin(idProducto)
  const cambiarEstado = useCambiarEstadoVarianteAdmin(idProducto)

  const [error, setError] = useState<string | null>(null)
  const [creando, setCreando] = useState(false)
  const [idEditando, setIdEditando] = useState<number | null>(null)

  const listas = listasRespuesta ?? []
  const valores = valoresRespuesta?.data ?? []
  const visualPorValor = new Map(valores.map((valor) => [valor.idValor, valor.visualValue]))
  const conSwatch = tipoVisualizacion === 'color'

  if (isLoading) return <Loader size="md" showText={false} />

  if (isError) {
    return (
      <Alert type="danger">
        No se pudieron cargar las variantes del producto.
      </Alert>
    )
  }

  const alternarEstado = (idVariante: number, estadoActual: 'Activo' | 'Inactivo') => {
    setError(null)
    cambiarEstado.mutate(
      {
        idVariante,
        body: { estado: estadoActual === 'Activo' ? 'Inactivo' : 'Activo' },
      },
      {
        onError: (err) =>
          setError(mensajeErrorApi(err, 'No se pudo cambiar el estado de la variante.')),
      },
    )
  }

  return (
    <section className="space-y-4">
      {error && (
        <Alert type="danger" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-medium text-gray-300">
          Variantes ({variantes.length})
        </p>
        {esAdmin && idAtributoPrincipal !== null && (
          <Button
            size="sm"
            icon={HiPlus}
            onClick={() => {
              setError(null)
              setIdEditando(null)
              setCreando((prev) => !prev)
            }}
          >
            {creando ? 'Cerrar formulario' : 'Nueva variante'}
          </Button>
        )}
      </div>

      {esAdmin && idAtributoPrincipal === null && (
        <p className="rounded-lg border border-gray-700 bg-gray-900/30 p-4 text-sm text-gray-400">
          Este producto no tiene atributo principal: solo existe la variante única
          creada automáticamente por el sistema.
        </p>
      )}

      {esAdmin && creando && idAtributoPrincipal !== null && (
        <VarianteFormulario
          modo="crear"
          listas={listas}
          valores={valores}
          marcas={marcas}
          guardando={crear.isPending}
          onCancelar={() => setCreando(false)}
          onGuardar={(body) => {
            setError(null)
            crear.mutate(body, {
              onSuccess: () => setCreando(false),
              onError: (err) =>
                setError(mensajeErrorApi(err, 'No se pudo crear la variante.')),
            })
          }}
        />
      )}

      {variantes.length === 0 ? (
        <p className="rounded-lg border border-gray-700 bg-gray-900/30 p-4 text-sm text-gray-400">
          Sin variantes todavía.
        </p>
      ) : (
        <Table dark>
          <TableHead dark>
            <TableRow dark>
              <TableHeadCell>Color</TableHeadCell>
              <TableHeadCell>SKU</TableHeadCell>
              <TableHeadCell className="hidden md:table-cell">Lista de precios</TableHeadCell>
              <TableHeadCell className="hidden md:table-cell">Marca</TableHeadCell>
              <TableHeadCell>Stock</TableHeadCell>
              <TableHeadCell>Estado</TableHeadCell>
              <TableHeadCell>Acciones</TableHeadCell>
            </TableRow>
          </TableHead>
          <TableBody dark>
            {variantes.map((variante) => {
              const editando = idEditando === variante.idVariante
              return (
                <Fragment key={variante.idVariante}>
                  <TableRow dark>
                    <TableCell dark>
                      <ColorVariante
                        valor={variante.valor}
                        visualValue={
                          variante.idValor === null
                            ? null
                            : (visualPorValor.get(variante.idValor) ?? null)
                        }
                        conSwatch={conSwatch}
                      />
                    </TableCell>
                    <TableCell dark className="font-mono text-xs">
                      {variante.sku}
                    </TableCell>
                    <TableCell dark className="hidden md:table-cell">
                      {variante.listaPrecioNombre}
                    </TableCell>
                    <TableCell dark className="hidden md:table-cell">
                      {variante.marcaNombre ?? '—'}
                    </TableCell>
                    <TableCell dark>
                      <VarianteStock
                        idVariante={variante.idVariante}
                        puedeEditar={esAdmin}
                      />
                    </TableCell>
                    <TableCell dark>
                      <Badge variant={variante.estado === 'Activo' ? 'success' : 'gray'}>
                        {variante.estado}
                      </Badge>
                    </TableCell>
                    <TableCell dark>
                      {esAdmin && (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="xs"
                            variant="light"
                            icon={HiPencil}
                            onClick={() => {
                              setError(null)
                              setCreando(false)
                              setIdEditando(editando ? null : variante.idVariante)
                            }}
                          >
                            {editando ? 'Cerrar' : 'Editar'}
                          </Button>
                          <Button
                            size="xs"
                            variant={variante.estado === 'Activo' ? 'danger' : 'success'}
                            icon={variante.estado === 'Activo' ? HiX : HiCheck}
                            loading={
                              cambiarEstado.isPending &&
                              cambiarEstado.variables?.idVariante === variante.idVariante
                            }
                            onClick={() => alternarEstado(variante.idVariante, variante.estado)}
                          >
                            {variante.estado === 'Activo' ? 'Desactivar' : 'Activar'}
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>

                  {editando && (
                    <tr>
                      <td colSpan={7} className="bg-gray-900/40 px-4 py-4">
                        <VarianteFormulario
                          modo="editar"
                          variante={variante}
                          listas={listas}
                          valores={valores}
                          marcas={marcas}
                          guardando={actualizar.isPending}
                          onCancelar={() => setIdEditando(null)}
                          onGuardar={(body) => {
                            setError(null)
                            actualizar.mutate(
                              { idVariante: variante.idVariante, body },
                              {
                                onSuccess: () => setIdEditando(null),
                                onError: (err) =>
                                  setError(
                                    mensajeErrorApi(err, 'No se pudo guardar la variante.'),
                                  ),
                              },
                            )
                          }}
                        />
                        <VarianteImagenes
                          idVariante={variante.idVariante}
                          idProducto={idProducto}
                          imagenes={variante.imagenes ?? []}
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
