import { useState, type ChangeEvent, type FormEvent } from 'react'
import {
  HiCheck,
  HiChevronDown,
  HiChevronUp,
  HiPencil,
  HiPlus,
  HiX,
} from 'react-icons/hi'
import {
  useActualizarListaPrecio,
  useCambiarEstadoListaPrecio,
  useCrearListaPrecio,
  useListasPrecioAdmin,
} from '../../hooks/admin/useListasPrecioAdmin'
import type { ListaPrecioAdmin } from '../../services/admin/listaPrecio.api'
import { mensajeErrorApi } from '../../utils/apiError'
import Alert from '../ui/Alert/Alert'
import Badge from '../ui/Badge/Badge'
import Button from '../ui/Button/Button'
import Input from '../ui/Input/Input'
import Label from '../ui/Label/Label'
import Loader from '../ui/Loader/Loader'
import PreciosListaEditor from './PreciosListaEditor'

interface Props {
  idProducto: number
}

interface FormularioLista {
  nombre: string
  orden: string
}

const formularioVacio = (): FormularioLista => ({ nombre: '', orden: '0' })

const ordenValido = (valor: string) => {
  const numero = Number(valor)
  return Number.isInteger(numero) && numero >= 0
}

export default function ListaPrecioEditor({ idProducto }: Props) {
  const { data: listas = [], isLoading } = useListasPrecioAdmin(idProducto)
  const crear = useCrearListaPrecio(idProducto)
  const actualizar = useActualizarListaPrecio(idProducto)
  const cambiarEstado = useCambiarEstadoListaPrecio(idProducto)

  const [error, setError] = useState<string | null>(null)
  const [creando, setCreando] = useState(false)
  const [nueva, setNueva] = useState<FormularioLista>(formularioVacio())
  const [idEditando, setIdEditando] = useState<number | null>(null)
  const [edicion, setEdicion] = useState<FormularioLista>(formularioVacio())
  const [idExpandida, setIdExpandida] = useState<number | null>(null)

  const validar = (formulario: FormularioLista): string | null => {
    if (!formulario.nombre.trim()) {
      return 'El nombre de la lista es obligatorio.'
    }
    if (formulario.nombre.trim().length > 100) {
      return 'El nombre de la lista no puede superar los 100 caracteres.'
    }
    if (!ordenValido(formulario.orden)) {
      return 'El orden debe ser un entero mayor o igual que 0.'
    }
    return null
  }

  const crearLista = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const problema = validar(nueva)
    if (problema) {
      setError(problema)
      return
    }
    crear.mutate(
      { nombre: nueva.nombre.trim(), orden: Number(nueva.orden) },
      {
        onSuccess: () => {
          setNueva(formularioVacio())
          setCreando(false)
        },
        onError: (err) =>
          setError(mensajeErrorApi(err, 'No se pudo crear la lista de precios.')),
      },
    )
  }

  const abrirEdicion = (lista: ListaPrecioAdmin) => {
    setError(null)
    setIdEditando(lista.idListaPrecio)
    setEdicion({ nombre: lista.nombre, orden: String(lista.orden) })
  }

  const guardarEdicion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (idEditando === null) return
    const lista = listas.find((fila) => fila.idListaPrecio === idEditando)
    if (!lista) return
    const problema = validar(edicion)
    if (problema) {
      setError(problema)
      return
    }
    const body = lista.esPrincipal
      ? { orden: Number(edicion.orden) }
      : { nombre: edicion.nombre.trim(), orden: Number(edicion.orden) }
    actualizar.mutate(
      { idListaPrecio: idEditando, body },
      {
        onSuccess: () => setIdEditando(null),
        onError: (err) =>
          setError(mensajeErrorApi(err, 'No se pudo guardar la lista de precios.')),
      },
    )
  }

  const alternarEstado = (lista: ListaPrecioAdmin) => {
    setError(null)
    cambiarEstado.mutate(
      {
        idListaPrecio: lista.idListaPrecio,
        body: { estado: lista.estado === 'Activo' ? 'Inactivo' : 'Activo' },
      },
      {
        onError: (err) =>
          setError(
            mensajeErrorApi(err, 'No se pudo cambiar el estado de la lista de precios.'),
          ),
      },
    )
  }

  if (isLoading) return <Loader size="md" showText={false} />

  return (
    <div className="mt-4 space-y-4">
      {error && (
        <Alert type="danger" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      {listas.length === 0 ? (
        <p className="rounded-lg border border-gray-700 bg-gray-900/30 p-4 text-sm text-gray-400">
          Este producto todavía no tiene listas de precio.
        </p>
      ) : (
        <div className="space-y-3">
          {listas.map((lista) => {
            const expandida = idExpandida === lista.idListaPrecio
            const editando = idEditando === lista.idListaPrecio
            return (
              <div
                key={lista.idListaPrecio}
                data-lista-precio-id={lista.idListaPrecio}
                className="rounded-lg border border-gray-700 bg-gray-900/30"
              >
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-gray-100">{lista.nombre}</span>
                      {lista.esPrincipal && <Badge variant="primary">Principal</Badge>}
                      <Badge variant={lista.estado === 'Activo' ? 'success' : 'gray'}>
                        {lista.estado}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-gray-400">Orden {lista.orden}</p>
                    {lista.esPrincipal && (
                      <p className="mt-1 text-xs text-amber-300">
                        La lista principal no se puede renombrar. Para desactivarla, el
                        producto debe estar Inactivo.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="light"
                      icon={expandida ? HiChevronUp : HiChevronDown}
                      onClick={() =>
                        setIdExpandida(expandida ? null : lista.idListaPrecio)
                      }
                    >
                      {expandida ? 'Ocultar precios' : 'Ver precios'}
                    </Button>
                    <Button
                      size="sm"
                      variant="light"
                      icon={HiPencil}
                      onClick={() =>
                        editando ? setIdEditando(null) : abrirEdicion(lista)
                      }
                    >
                      {editando ? 'Cerrar' : 'Editar'}
                    </Button>
                    <Button
                      size="sm"
                      variant={lista.estado === 'Activo' ? 'danger' : 'success'}
                      icon={lista.estado === 'Activo' ? HiX : HiCheck}
                      loading={
                        cambiarEstado.isPending &&
                        cambiarEstado.variables?.idListaPrecio === lista.idListaPrecio
                      }
                      onClick={() => alternarEstado(lista)}
                    >
                      {lista.estado === 'Activo' ? 'Desactivar' : 'Activar'}
                    </Button>
                  </div>
                </div>

                {editando && (
                  <form
                    onSubmit={guardarEdicion}
                    className="border-t border-gray-700 p-4"
                  >
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px_auto_auto] sm:items-end">
                      <div>
                        <Label htmlFor={`lista-nombre-${lista.idListaPrecio}`} dark>
                          Nombre
                        </Label>
                        <Input
                          id={`lista-nombre-${lista.idListaPrecio}`}
                          dark
                          maxLength={100}
                          readOnly={lista.esPrincipal}
                          value={edicion.nombre}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            setEdicion((prev) => ({
                              ...prev,
                              nombre: event.target.value,
                            }))
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor={`lista-orden-${lista.idListaPrecio}`} dark>
                          Orden
                        </Label>
                        <Input
                          id={`lista-orden-${lista.idListaPrecio}`}
                          dark
                          type="number"
                          min={0}
                          value={edicion.orden}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            setEdicion((prev) => ({
                              ...prev,
                              orden: event.target.value,
                            }))
                          }
                        />
                      </div>
                      <Button type="submit" size="sm" loading={actualizar.isPending}>
                        Guardar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="gray"
                        onClick={() => setIdEditando(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                    {lista.esPrincipal && (
                      <p className="mt-2 text-xs text-gray-500">
                        Solo puedes cambiar el orden de la lista principal.
                      </p>
                    )}
                  </form>
                )}

                {expandida && (
                  <div className="border-t border-gray-700 p-4">
                    <PreciosListaEditor
                      idProducto={idProducto}
                      lista={lista}
                      onError={setError}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {!creando ? (
        <Button
          size="sm"
          icon={HiPlus}
          onClick={() => {
            setCreando(true)
            setError(null)
          }}
        >
          Nueva lista
        </Button>
      ) : (
        <form
          onSubmit={crearLista}
          className="space-y-4 rounded-lg border border-gray-700 bg-gray-900/40 p-4"
        >
          <h3 className="text-sm font-semibold text-gray-100">Nueva lista de precios</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="lista-nueva-nombre" dark>
                Nombre <span className="text-red-400">*</span>
              </Label>
              <Input
                id="lista-nueva-nombre"
                dark
                maxLength={100}
                value={nueva.nombre}
                placeholder="Ej. Mayorista"
                onChange={(event: ChangeEvent<HTMLInputElement>) =>
                  setNueva((prev) => ({ ...prev, nombre: event.target.value }))
                }
              />
            </div>
            <div>
              <Label htmlFor="lista-nueva-orden" dark>
                Orden
              </Label>
              <Input
                id="lista-nueva-orden"
                dark
                type="number"
                min={0}
                value={nueva.orden}
                onChange={(event: ChangeEvent<HTMLInputElement>) =>
                  setNueva((prev) => ({ ...prev, orden: event.target.value }))
                }
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" loading={crear.isPending}>
              Crear lista
            </Button>
            <Button
              type="button"
              size="sm"
              variant="gray"
              onClick={() => {
                setCreando(false)
                setNueva(formularioVacio())
                setError(null)
              }}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
