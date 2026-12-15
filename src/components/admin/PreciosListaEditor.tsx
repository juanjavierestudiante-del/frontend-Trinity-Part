import { useState, type ChangeEvent, type FormEvent } from 'react'
import Decimal from 'decimal.js'
import { HiCheck, HiPlus, HiX } from 'react-icons/hi'
import {
  useActualizarPrecioPresentacion,
  useCambiarEstadoPrecioPresentacion,
  useCrearPrecioPresentacion,
  usePreciosPresentacionAdmin,
} from '../../hooks/admin/useListasPrecioAdmin'
import { usePresentacionesAdmin } from '../../hooks/admin/usePresentacionesAdmin'
import type {
  ListaPrecioAdmin,
  PrecioPresentacionAdmin,
} from '../../services/admin/listaPrecio.api'
import type { PresentacionAdmin } from '../../services/admin/presentacion.api'
import { mensajeErrorApi } from '../../utils/apiError'
import { formatearBs } from '../../utils/dinero'
import { precioPositivoValido } from '../../utils/precio'
import {
  calcularPrecioComercial,
  clasificarPresentacion,
  obtenerPrecioUnitarioEquivalente,
} from '../../utils/presentacionVenta'
import Badge from '../ui/Badge/Badge'
import Button from '../ui/Button/Button'
import Input from '../ui/Input/Input'
import Label from '../ui/Label/Label'
import Loader from '../ui/Loader/Loader'

interface Props {
  idProducto: number
  lista: ListaPrecioAdmin
  onError: (mensaje: string | null) => void
}

const etiquetaPrecio = (presentacion: PresentacionAdmin): string =>
  clasificarPresentacion(presentacion) === 'PACK' ? 'Bs por paquete' : 'Bs por unidad'

const valorComercialInicial = (
  precioUnitario: string,
  presentacion: PresentacionAdmin,
): string =>
  clasificarPresentacion(presentacion) === 'PACK'
    ? calcularPrecioComercial(precioUnitario, presentacion).toString()
    : precioUnitario

const convertirPrecio = (
  precioComercial: string,
  presentacion: PresentacionAdmin,
): { ok: true; precioUnitario: string } | { ok: false; motivo: string } => {
  if (!precioPositivoValido(precioComercial)) {
    return {
      ok: false,
      motivo: 'El precio debe ser un decimal positivo con hasta 8 enteros y 4 decimales.',
    }
  }
  if (clasificarPresentacion(presentacion) !== 'PACK') {
    return { ok: true, precioUnitario: precioComercial.trim() }
  }
  const conversion = obtenerPrecioUnitarioEquivalente(
    precioComercial,
    presentacion.unidadesReferencia,
  )
  return conversion.ok
    ? { ok: true, precioUnitario: conversion.precioUnitario }
    : { ok: false, motivo: conversion.motivo }
}

export default function PreciosListaEditor({ idProducto, lista, onError }: Props) {
  const presentaciones = usePresentacionesAdmin(idProducto)
  const precios = usePreciosPresentacionAdmin(idProducto, lista.idListaPrecio)
  const crear = useCrearPrecioPresentacion(idProducto, lista.idListaPrecio)

  const [idPresentacion, setIdPresentacion] = useState('')
  const [precioNuevo, setPrecioNuevo] = useState('')

  if (presentaciones.isLoading || precios.isLoading) {
    return <Loader size="sm" showText={false} />
  }

  if (presentaciones.error || precios.error) {
    return (
      <p className="mt-3 text-sm text-red-300">
        No se pudieron cargar los precios de esta lista.
      </p>
    )
  }

  const listaPresentaciones = presentaciones.data ?? []
  const filas = precios.data ?? []

  if (listaPresentaciones.length === 0) {
    return (
      <p className="mt-3 rounded-lg border border-gray-700 bg-gray-900/30 p-4 text-sm text-gray-400">
        Este producto todavía no tiene presentaciones. Crea una en la pestaña
        «Presentaciones» para asignarle precios.
      </p>
    )
  }

  const porPresentacion = new Map(
    filas.map((fila) => [fila.idPresentacion, fila]),
  )

  const seleccionada =
    listaPresentaciones.find(
      (presentacion) => String(presentacion.idPresentacion) === idPresentacion,
    ) ?? null
  const conversionNueva =
    seleccionada !== null && precioNuevo.trim() !== ''
      ? convertirPrecio(precioNuevo, seleccionada)
      : null

  const asignar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onError(null)
    if (!seleccionada) {
      onError('Selecciona una presentación.')
      return
    }
    const conversion = convertirPrecio(precioNuevo, seleccionada)
    if (!conversion.ok) {
      onError(conversion.motivo)
      return
    }
    crear.mutate(
      {
        idPresentacion: seleccionada.idPresentacion,
        precioUnitario: conversion.precioUnitario,
      },
      {
        onSuccess: () => {
          setPrecioNuevo('')
          setIdPresentacion('')
        },
        onError: (err) =>
          onError(mensajeErrorApi(err, 'No se pudo asignar el precio.')),
      },
    )
  }

  return (
    <div className="mt-3 space-y-3">
      <form
        onSubmit={asignar}
        className="rounded-lg border border-gray-700 bg-gray-900/40 p-4"
      >
        <h3 className="text-sm font-semibold text-gray-100">Asignar precio</h3>
        <p className="mt-1 text-xs text-gray-400">
          El precio se guarda por unidad física. En los paquetes, captura el precio comercial.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_170px_auto] sm:items-end">
          <div>
            <Label htmlFor={`precio-presentacion-${lista.idListaPrecio}`} dark>
              Presentación
            </Label>
            <select
              id={`precio-presentacion-${lista.idListaPrecio}`}
              value={idPresentacion}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                setIdPresentacion(event.target.value)
              }
              className="mt-1 w-full rounded-md border border-gray-600 bg-gray-700 px-3 py-2 text-sm text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="">Selecciona una presentación</option>
              {listaPresentaciones.map((presentacion) => (
                <option
                  key={presentacion.idPresentacion}
                  value={presentacion.idPresentacion}
                >
                  {presentacion.nombre} ({presentacion.estado})
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor={`precio-nuevo-${lista.idListaPrecio}`} dark>
              {seleccionada ? etiquetaPrecio(seleccionada) : 'Precio (Bs)'}
            </Label>
            <Input
              id={`precio-nuevo-${lista.idListaPrecio}`}
              dark
              inputMode="decimal"
              value={precioNuevo}
              placeholder={seleccionada && clasificarPresentacion(seleccionada) === 'PACK' ? 'Ej. 68.00' : 'Ej. 0.6800'}
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                setPrecioNuevo(event.target.value)
              }
            />
          </div>
          <Button type="submit" size="sm" icon={HiPlus} loading={crear.isPending}>
            Asignar precio
          </Button>
        </div>
        {seleccionada && clasificarPresentacion(seleccionada) === 'PACK' && (
          <p className="mt-2 text-xs text-gray-400">
            {seleccionada.nombre}: {seleccionada.unidadesReferencia} unidades por paquete.
            {conversionNueva?.ok
              ? ` Precio unitario equivalente: ${formatearBs(conversionNueva.precioUnitario)}.`
              : conversionNueva
                ? ` ${conversionNueva.motivo}`
                : ''}
          </p>
        )}
      </form>

      <div className="divide-y divide-gray-700 rounded-lg border border-gray-700 bg-gray-900/30">
        {listaPresentaciones.map((presentacion) => {
          const precio = porPresentacion.get(presentacion.idPresentacion)
          if (!precio) {
            return (
              <div
                key={`sin-precio-${presentacion.idPresentacion}`}
                data-precio-presentacion={presentacion.idPresentacion}
                className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-medium text-gray-100">{presentacion.nombre}</p>
                  <p className="mt-1 text-xs text-gray-400">
                    Presentación{' '}
                    <Badge
                      variant={presentacion.estado === 'Activo' ? 'success' : 'gray'}
                    >
                      {presentacion.estado}
                    </Badge>
                  </p>
                </div>
                <Badge variant="warning">Sin precio</Badge>
              </div>
            )
          }

          return (
            <FilaPrecio
              key={`${precio.idPrecio}-${precio.precioUnitario}-${precio.estado}`}
              idProducto={idProducto}
              lista={lista}
              presentacion={presentacion}
              precio={precio}
              onError={onError}
            />
          )
        })}
      </div>
    </div>
  )
}

interface FilaPrecioProps {
  idProducto: number
  lista: ListaPrecioAdmin
  presentacion: PresentacionAdmin
  precio: PrecioPresentacionAdmin
  onError: (mensaje: string | null) => void
}

function FilaPrecio({
  idProducto,
  lista,
  presentacion,
  precio,
  onError,
}: FilaPrecioProps) {
  const tipo = clasificarPresentacion(presentacion)
  const valorInicial = valorComercialInicial(precio.precioUnitario, presentacion)
  const [valor, setValor] = useState(valorInicial)
  const [valorOriginal] = useState(valorInicial)
  const actualizar = useActualizarPrecioPresentacion(idProducto, lista.idListaPrecio)
  const cambiarEstado = useCambiarEstadoPrecioPresentacion(
    idProducto,
    lista.idListaPrecio,
  )

  const conversion =
    tipo === 'PACK' && precioPositivoValido(valor)
      ? obtenerPrecioUnitarioEquivalente(valor, presentacion.unidadesReferencia)
      : null

  const guardar = () => {
    onError(null)
    if (valor.trim() === '') {
      onError('El precio es obligatorio.')
      return
    }
    if (!precioPositivoValido(valor)) {
      onError('El precio debe ser un decimal positivo con hasta 8 enteros y 4 decimales.')
      return
    }
    if (new Decimal(valor.trim()).eq(new Decimal(valorOriginal.trim()))) {
      return
    }
    const conversionPrecio = convertirPrecio(valor, presentacion)
    if (!conversionPrecio.ok) {
      onError(conversionPrecio.motivo)
      return
    }
    actualizar.mutate(
      {
        idPrecio: precio.idPrecio,
        body: { precioUnitario: conversionPrecio.precioUnitario },
      },
      {
        onError: (err) =>
          onError(mensajeErrorApi(err, 'No se pudo actualizar el precio.')),
      },
    )
  }

  const alternarEstado = () => {
    onError(null)
    const estado = precio.estado === 'Activo' ? 'Inactivo' : 'Activo'
    cambiarEstado.mutate(
      { idPrecio: precio.idPrecio, body: { estado } },
      {
        onError: (err) =>
          onError(
            mensajeErrorApi(err, 'No se pudo cambiar el estado del precio.'),
          ),
      },
    )
  }

  return (
    <div
      data-precio-id={precio.idPrecio}
      data-precio-presentacion={presentacion.idPresentacion}
      className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_170px_auto] sm:items-end"
    >
      <div className="min-w-0">
        <p className="font-medium text-gray-100">{presentacion.nombre}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <Badge variant={precio.estado === 'Activo' ? 'success' : 'gray'}>
            {precio.estado}
          </Badge>
          <Badge variant={tipo === 'PACK' ? 'primary' : tipo === 'TIER' ? 'warning' : 'gray'}>
            {tipo}
          </Badge>
          {tipo === 'PACK' && (
            <span className="text-xs text-gray-400">
              {presentacion.unidadesReferencia} unidades por paquete
            </span>
          )}
          {tipo === 'TIER' && (
            <span className="text-xs text-gray-400">
              Desde {presentacion.minimo} unidades
            </span>
          )}
          {lista.esPrincipal && (
            <span className="text-xs text-gray-400">
              Lista principal: no se puede quitar el precio de una presentación activa.
            </span>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor={`precio-${precio.idPrecio}`} dark>
          {etiquetaPrecio(presentacion)}
        </Label>
        <Input
          id={`precio-${precio.idPrecio}`}
          dark
          inputMode="decimal"
          value={valor}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            setValor(event.target.value)
          }
        />
        {tipo === 'PACK' && conversion?.ok && (
          <p className="mt-1 text-xs text-gray-400">
            Unitario: {formatearBs(conversion.precioUnitario)}
          </p>
        )}
        {tipo === 'PACK' && conversion && !conversion.ok && (
          <p className="mt-1 text-xs text-amber-300">{conversion.motivo}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          loading={actualizar.isPending}
          onClick={guardar}
        >
          Guardar
        </Button>
        <Button
          size="sm"
          variant={precio.estado === 'Activo' ? 'danger' : 'success'}
          icon={precio.estado === 'Activo' ? HiX : HiCheck}
          loading={cambiarEstado.isPending}
          onClick={alternarEstado}
        >
          {precio.estado === 'Activo' ? 'Desactivar' : 'Activar'}
        </Button>
      </div>
    </div>
  )
}
