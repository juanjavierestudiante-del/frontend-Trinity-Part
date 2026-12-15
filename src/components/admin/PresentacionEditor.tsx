import { useState } from 'react'
import Decimal from 'decimal.js'
import { HiPlus, HiPencil, HiCheck, HiX } from 'react-icons/hi'
import {
  usePresentacionesAdmin,
  useCrearPresentacion,
  useActualizarPresentacion,
  useCambiarEstadoPresentacion,
} from '../../hooks/admin/usePresentacionesAdmin'
import type { PresentacionAdmin } from '../../services/admin/presentacion.api'
import { formatearBs } from '../../utils/dinero'
import { precioPositivoValido } from '../../utils/precio'
import {
  calcularMinimoComercial,
  calcularPrecioComercial,
  calcularSaltoComercial,
  clasificarPresentacion,
  obtenerPrecioUnitarioEquivalente,
  validarCoherenciaPresentacion,
} from '../../utils/presentacionVenta'
import { mensajeErrorApi } from '../../utils/apiError'
import Badge from '../ui/Badge/Badge'
import Button from '../ui/Button/Button'
import Input from '../ui/Input/Input'
import Label from '../ui/Label/Label'
import Loader from '../ui/Loader/Loader'
import Modal from '../ui/Modal/Modal'
import Alert from '../ui/Alert/Alert'

interface Props {
  idProducto: number
}

type ModoVenta = 'PAQUETE' | 'UNIDAD'

interface Formulario {
  nombre: string
  modoVenta: ModoVenta
  unidadesReferencia: string
  minimoComercial: string
  saltoComercial: string
  precioComercial: string
  principal: boolean
  orden: string
}

const formVacio = (): Formulario => ({
  nombre: '',
  modoVenta: 'UNIDAD',
  unidadesReferencia: '1',
  minimoComercial: '1',
  saltoComercial: '1',
  precioComercial: '',
  principal: false,
  orden: '0',
})

const formDesde = (p: PresentacionAdmin): Formulario => {
  const tipo = clasificarPresentacion(p)
  return {
    nombre: p.nombre,
    modoVenta: tipo === 'PACK' ? 'PAQUETE' : 'UNIDAD',
    unidadesReferencia: String(p.unidadesReferencia),
    minimoComercial: String(calcularMinimoComercial(p)),
    saltoComercial: String(calcularSaltoComercial(p)),
    precioComercial:
      p.precioPrincipal === null
        ? ''
        : tipo === 'PACK'
          ? calcularPrecioComercial(p.precioPrincipal, p).toString()
          : p.precioPrincipal,
    principal: p.principal,
    orden: String(p.orden),
  }
}

const enteroValido = (valor: string, minimo = 1) => {
  const n = Number(valor)
  return Number.isInteger(n) && n >= minimo
}

const etiquetaCantidad = (tipo: 'PACK' | 'TIER' | 'UNIT', n: number) => {
  const unidad = tipo === 'PACK' ? 'paquete' : 'unidad'
  return `${n} ${unidad}${n === 1 ? '' : 's'}`
}

const precioComercialTexto = (p: PresentacionAdmin): string | null => {
  if (p.precioPrincipal === null) return null
  const tipo = clasificarPresentacion(p)
  const precio = calcularPrecioComercial(p.precioPrincipal, p)
  if (tipo === 'TIER') {
    return `${formatearBs(precio)} por unidad · desde ${p.minimo} unidades`
  }
  if (tipo === 'UNIT') {
    return `${formatearBs(precio)} por unidad`
  }
  return `${formatearBs(precio)} por ${p.nombre}`
}

export default function PresentacionEditor({ idProducto }: Props) {
  const { data: presentaciones = [], isLoading } = usePresentacionesAdmin(idProducto)
  const crear = useCrearPresentacion(idProducto)
  const actualizar = useActualizarPresentacion(idProducto)
  const cambiarEstado = useCambiarEstadoPresentacion(idProducto)

  const [modo, setModo] = useState<'crear' | 'editar' | null>(null)
  const [idEditando, setIdEditando] = useState<number | null>(null)
  const [form, setForm] = useState<Formulario>(formVacio())
  const [precioOriginalUnitario, setPrecioOriginalUnitario] = useState<string | null>(null)
  const [precioModificado, setPrecioModificado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errorForm, setErrorForm] = useState<string | null>(null)
  const [reactivar, setReactivar] = useState<PresentacionAdmin | null>(null)
  const [precioReactivar, setPrecioReactivar] = useState('')
  const [precioReactivarOriginal, setPrecioReactivarOriginal] = useState('')
  const [errorReactivar, setErrorReactivar] = useState<string | null>(null)

  const set = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) =>
    setForm((prev) => ({ ...prev, [campo]: valor }))

  const abrirCrear = () => {
    setModo('crear')
    setIdEditando(null)
    setForm(formVacio())
    setPrecioOriginalUnitario(null)
    setPrecioModificado(false)
    setErrorForm(null)
  }

  const abrirEditar = (p: PresentacionAdmin) => {
    setModo('editar')
    setIdEditando(p.idPresentacion)
    setForm(formDesde(p))
    setPrecioOriginalUnitario(p.precioPrincipal)
    setPrecioModificado(false)
    setErrorForm(null)
  }

  const cerrarFormulario = () => {
    setModo(null)
    setIdEditando(null)
    setPrecioOriginalUnitario(null)
    setPrecioModificado(false)
    setErrorForm(null)
  }

  const cambiarModo = (nuevo: ModoVenta) => {
    setForm((prev) => ({
      ...prev,
      modoVenta: nuevo,
      ...(nuevo === 'UNIDAD' && modo === 'crear' ? { unidadesReferencia: '1' } : {}),
    }))
  }

  const cambiarUnidadesReferencia = (valor: string) => {
    setForm((prev) => {
      const siguiente = { ...prev, unidadesReferencia: valor }
      const unidades = Number(valor)
      if (
        prev.modoVenta === 'PAQUETE' &&
        !precioModificado &&
        precioOriginalUnitario !== null &&
        Number.isInteger(unidades) &&
        unidades > 0
      ) {
        siguiente.precioComercial = new Decimal(precioOriginalUnitario)
          .times(unidades)
          .toString()
      }
      return siguiente
    })
  }

  const cambiarPrecio = (valor: string) => {
    setPrecioModificado(true)
    set('precioComercial', valor)
  }

  const precioUnitarioEquivalente = (() => {
    if (form.modoVenta !== 'PAQUETE') return null
    const unidades = Number(form.unidadesReferencia)
    const precio = form.precioComercial.trim()
    if (!Number.isInteger(unidades) || unidades < 2 || !precioPositivoValido(precio)) {
      return null
    }
    return obtenerPrecioUnitarioEquivalente(precio, unidades)
  })()

  const conversionReactivar =
    reactivar !== null &&
    clasificarPresentacion(reactivar) === 'PACK' &&
    precioPositivoValido(precioReactivar)
      ? obtenerPrecioUnitarioEquivalente(
          precioReactivar,
          reactivar.unidadesReferencia,
        )
      : null

  const totalMinimoUnidades = (() => {
    if (form.modoVenta !== 'UNIDAD') return null
    const minimo = Number(form.minimoComercial)
    if (
      !Number.isInteger(minimo) ||
      minimo <= 1 ||
      !precioPositivoValido(form.precioComercial)
    ) {
      return null
    }
    return new Decimal(form.precioComercial).times(minimo)
  })()

  const validar = (requierePrecio: boolean): string | null => {
    if (!form.nombre.trim()) return 'El nombre de la presentación es obligatorio.'

    if (form.modoVenta === 'PAQUETE') {
      const unidades = Number(form.unidadesReferencia)
      if (!Number.isInteger(unidades) || unidades < 2) {
        return 'Las unidades por paquete deben ser un entero mayor que 1.'
      }
      if (!enteroValido(form.minimoComercial)) {
        return 'El mínimo en paquetes debe ser un entero mayor que 0.'
      }
      if (!enteroValido(form.saltoComercial)) {
        return 'El salto en paquetes debe ser un entero mayor que 0.'
      }
      if (Number(form.minimoComercial) % Number(form.saltoComercial) !== 0) {
        return 'El mínimo en paquetes debe ser múltiplo del salto en paquetes.'
      }
    } else {
      if (!enteroValido(form.unidadesReferencia)) {
        return 'Las unidades de referencia deben ser un entero mayor que 0.'
      }
      if (!enteroValido(form.minimoComercial)) {
        return 'El mínimo en unidades debe ser un entero mayor que 0.'
      }
      if (!enteroValido(form.saltoComercial)) {
        return 'El salto en unidades debe ser un entero mayor que 0.'
      }
      if (Number(form.minimoComercial) % Number(form.saltoComercial) !== 0) {
        return 'El mínimo debe ser múltiplo del salto.'
      }
    }

    const debeValidarPrecio = requierePrecio || precioModificado
    if (!debeValidarPrecio) return null

    const precio = form.precioComercial.trim()
    if (!precio) {
      return form.modoVenta === 'PAQUETE'
        ? 'El precio por paquete es obligatorio.'
        : 'El precio por unidad es obligatorio.'
    }
    if (!precioPositivoValido(precio)) {
      return 'El precio debe ser un decimal positivo con hasta 8 enteros y 4 decimales.'
    }
    if (form.modoVenta === 'PAQUETE') {
      const conversion = obtenerPrecioUnitarioEquivalente(
        precio,
        Number(form.unidadesReferencia),
      )
      if (!conversion.ok) return conversion.motivo
    }
    return null
  }

  const guardar = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorForm(null)
    const esEdicion = modo === 'editar'
    const problema = validar(!esEdicion)
    if (problema) {
      setErrorForm(problema)
      return
    }

    const unidades = Number(form.unidadesReferencia)
    const esPaquete = form.modoVenta === 'PAQUETE'
    const salto = esPaquete
      ? Number(form.saltoComercial) * unidades
      : Number(form.saltoComercial)
    const minimo = esPaquete
      ? Number(form.minimoComercial) * unidades
      : Number(form.minimoComercial)

    let precioUnitario: string | undefined
    if (!esEdicion || precioModificado) {
      const precio = form.precioComercial.trim()
      if (esPaquete) {
        const conversion = obtenerPrecioUnitarioEquivalente(precio, unidades)
        if (!conversion.ok) {
          setErrorForm(conversion.motivo)
          return
        }
        precioUnitario = conversion.precioUnitario
      } else {
        precioUnitario = precio
      }
    }

    const body = {
      nombre: form.nombre.trim(),
      unidadesReferencia: unidades,
      salto,
      minimo,
      principal: form.principal,
      orden: Number(form.orden),
      ...(precioUnitario !== undefined ? { precioPrincipal: precioUnitario } : {}),
    }

    if (esEdicion && idEditando !== null) {
      actualizar.mutate(
        { idPresentacion: idEditando, body },
        {
          onSuccess: cerrarFormulario,
          onError: (err) => setErrorForm(mensajeErrorApi(err, 'No se pudo guardar la presentación.')),
        },
      )
      return
    }

    crear.mutate(
      {
        ...body,
        precioPrincipal: precioUnitario ?? '',
      },
      {
        onSuccess: cerrarFormulario,
        onError: (err) => setErrorForm(mensajeErrorApi(err, 'No se pudo crear la presentación.')),
      },
    )
  }

  const desactivar = (p: PresentacionAdmin) => {
    setError(null)
    cambiarEstado.mutate(
      { idPresentacion: p.idPresentacion, body: { estado: 'Inactivo' } },
      {
        onError: (err) => setError(mensajeErrorApi(err, 'No se pudo desactivar la presentación.')),
      },
    )
  }

  const abrirReactivar = (p: PresentacionAdmin) => {
    setError(null)
    setErrorReactivar(null)
    const tipo = clasificarPresentacion(p)
    const comercial =
      p.precioPrincipal === null
        ? ''
        : tipo === 'PACK'
          ? calcularPrecioComercial(p.precioPrincipal, p).toString()
          : p.precioPrincipal
    setPrecioReactivar(comercial)
    setPrecioReactivarOriginal(comercial)
    setReactivar(p)
  }

  const confirmarReactivar = () => {
    if (!reactivar) return
    const tipo = clasificarPresentacion(reactivar)
    const precio = precioReactivar.trim()
    if (!precioPositivoValido(precio)) {
      setErrorReactivar('El precio debe ser un decimal positivo con hasta 8 enteros y 4 decimales.')
      return
    }

    let precioUnitario = precio
    if (tipo === 'PACK') {
      const conversion = obtenerPrecioUnitarioEquivalente(
        precio,
        reactivar.unidadesReferencia,
      )
      if (!conversion.ok) {
        setErrorReactivar(conversion.motivo)
        return
      }
      precioUnitario = conversion.precioUnitario
    }

    if (
      reactivar.precioPrincipal !== null &&
      new Decimal(precio).eq(new Decimal(precioReactivarOriginal || '0'))
    ) {
      precioUnitario = reactivar.precioPrincipal
    }

    cambiarEstado.mutate(
      {
        idPresentacion: reactivar.idPresentacion,
        body: { estado: 'Activo', precioPrincipal: precioUnitario },
      },
      {
        onSuccess: () => {
          setReactivar(null)
          setPrecioReactivar('')
          setPrecioReactivarOriginal('')
        },
        onError: (err) =>
          setErrorReactivar(mensajeErrorApi(err, 'No se pudo reactivar la presentación.')),
      },
    )
  }

  if (isLoading) return <Loader size="md" showText={false} />

  return (
    <div className="mt-4 space-y-4">
      {error && <Alert type="danger" onDismiss={() => setError(null)}>{error}</Alert>}

      {presentaciones.length === 0 ? (
        <p className="rounded-lg border border-gray-700 bg-gray-900/30 p-4 text-sm text-gray-400">
          Este producto todavía no tiene presentaciones.
        </p>
      ) : (
        <div className="divide-y divide-gray-700 rounded-lg border border-gray-700 bg-gray-900/30">
          {presentaciones.map((p) => {
            const tipo = clasificarPresentacion(p)
            const coherencia = validarCoherenciaPresentacion(p)
            const precioActivo = p.precioPrincipal !== null && p.estadoPrecioPrincipal === 'Activo'
            const precioTexto = precioComercialTexto(p)
            return (
              <div key={p.idPresentacion} data-presentacion-id={p.idPresentacion} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-gray-100">{p.nombre}</span>
                    {p.principal && <Badge variant="primary">Principal</Badge>}
                    <Badge variant={p.estado === 'Activo' ? 'success' : 'gray'}>{p.estado}</Badge>
                    <Badge variant={tipo === 'PACK' ? 'primary' : tipo === 'TIER' ? 'warning' : 'gray'}>
                      {tipo}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-gray-400">
                    {tipo === 'PACK'
                      ? `${p.unidadesReferencia} u/paquete · mínimo ${etiquetaCantidad(
                          'PACK',
                          calcularMinimoComercial(p),
                        )} · salto ${etiquetaCantidad('PACK', calcularSaltoComercial(p))}`
                      : `Mínimo ${p.minimo} · salto ${p.salto}`}
                    {' · '}orden {p.orden}
                  </p>
                  <p className="mt-1 text-sm text-gray-200">
                    Precio comercial:{' '}
                    {precioTexto === null ? (
                      <span className="text-amber-300">sin precio</span>
                    ) : (
                      <span>
                        {precioTexto}{' '}
                        {precioActivo ? (
                          <span className="text-xs text-green-400">(precio activo)</span>
                        ) : (
                          <span className="text-xs text-amber-300">(precio inactivo)</span>
                        )}
                      </span>
                    )}
                  </p>
                  {!coherencia.coherente && (
                    <p className="mt-1 text-xs text-amber-300">
                      {coherencia.problemas.join(' ')}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="light" icon={HiPencil} onClick={() => abrirEditar(p)}>
                    Editar
                  </Button>
                  {p.estado === 'Activo' ? (
                    <Button
                      size="sm"
                      variant="warning"
                      icon={HiX}
                      loading={cambiarEstado.isPending && cambiarEstado.variables?.idPresentacion === p.idPresentacion}
                      onClick={() => desactivar(p)}
                    >
                      Desactivar
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="success"
                      icon={HiCheck}
                      onClick={() => abrirReactivar(p)}
                    >
                      Activar
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {modo === null ? (
        <Button size="sm" icon={HiPlus} onClick={abrirCrear}>
          Nueva presentación
        </Button>
      ) : (
        <form
          onSubmit={guardar}
          className="space-y-4 rounded-lg border border-gray-700 bg-gray-900/40 p-4"
        >
          <h3 className="text-sm font-semibold text-gray-100">
            {modo === 'editar' ? 'Editar presentación' : 'Nueva presentación'}
          </h3>

          {errorForm && <Alert type="danger" onDismiss={() => setErrorForm(null)}>{errorForm}</Alert>}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="pres-nombre" dark>Nombre <span className="text-red-400">*</span></Label>
              <Input
                id="pres-nombre"
                dark
                maxLength={100}
                value={form.nombre}
                placeholder="Ej. Bolsa x 100"
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('nombre', e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <Label dark>Se vende por</Label>
              <div className="mt-1 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={form.modoVenta === 'PAQUETE' ? 'primary' : 'light'}
                  disabled={modo === 'editar'}
                  onClick={() => cambiarModo('PAQUETE')}
                >
                  Paquete
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={form.modoVenta === 'UNIDAD' ? 'primary' : 'light'}
                  disabled={modo === 'editar'}
                  onClick={() => cambiarModo('UNIDAD')}
                >
                  Unidad / tramo
                </Button>
              </div>
              {modo === 'editar' && (
                <p className="mt-1 text-xs text-gray-500">
                  El tipo de venta se deriva de la presentación existente. Para cambiarlo,
                  crea una presentación nueva.
                </p>
              )}
            </div>

            {form.modoVenta === 'PAQUETE' ? (
              <>
                <div>
                  <Label htmlFor="pres-unidades" dark>Unidades por paquete <span className="text-red-400">*</span></Label>
                  <Input
                    id="pres-unidades"
                    dark
                    type="number"
                    min={2}
                    value={form.unidadesReferencia}
                    placeholder="Ej. 100"
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => cambiarUnidadesReferencia(e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="pres-minimo" dark>Mínimo (paquetes) <span className="text-red-400">*</span></Label>
                  <Input
                    id="pres-minimo"
                    dark
                    type="number"
                    min={1}
                    value={form.minimoComercial}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('minimoComercial', e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="pres-salto" dark>Salto (paquetes) <span className="text-red-400">*</span></Label>
                  <Input
                    id="pres-salto"
                    dark
                    type="number"
                    min={1}
                    value={form.saltoComercial}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('saltoComercial', e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="pres-orden" dark>Orden</Label>
                  <Input
                    id="pres-orden"
                    dark
                    type="number"
                    min={0}
                    value={form.orden}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('orden', e.target.value)}
                  />
                </div>

                <div className="sm:col-span-2">
                  <Label htmlFor="pres-precio" dark>
                    Precio por paquete (Bs) {modo === 'crear' && <span className="text-red-400">*</span>}
                  </Label>
                  <Input
                    id="pres-precio"
                    dark
                    inputMode="decimal"
                    value={form.precioComercial}
                    placeholder="Ej. 68.00"
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => cambiarPrecio(e.target.value)}
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Se guarda como precio por unidad física. Hasta 4 decimales en el precio unitario resultante.
                    {modo === 'editar' && !precioModificado && ' Déjalo como está para no modificar el precio.'}
                  </p>
                  {precioUnitarioEquivalente?.ok && (
                    <p className="mt-1 text-xs text-emerald-300">
                      Precio unitario equivalente: {formatearBs(precioUnitarioEquivalente.precioUnitario)}
                    </p>
                  )}
                  {precioUnitarioEquivalente && !precioUnitarioEquivalente.ok && (
                    <p className="mt-1 text-xs text-amber-300">{precioUnitarioEquivalente.motivo}</p>
                  )}
                </div>
              </>
            ) : (
              <>
                {Number(form.unidadesReferencia) > 1 && (
                  <div className="sm:col-span-2 rounded-md border border-amber-700/60 bg-amber-950/20 p-3 text-xs text-amber-200">
                    Referencia actual: {form.unidadesReferencia} unidades. No se tratará como paquete porque
                    sus cantidades no son múltiplos de ese valor.
                  </div>
                )}

                <div>
                  <Label htmlFor="pres-minimo" dark>Mínimo (unidades) <span className="text-red-400">*</span></Label>
                  <Input
                    id="pres-minimo"
                    dark
                    type="number"
                    min={1}
                    value={form.minimoComercial}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('minimoComercial', e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="pres-salto" dark>Salto (unidades) <span className="text-red-400">*</span></Label>
                  <Input
                    id="pres-salto"
                    dark
                    type="number"
                    min={1}
                    value={form.saltoComercial}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('saltoComercial', e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="pres-orden" dark>Orden</Label>
                  <Input
                    id="pres-orden"
                    dark
                    type="number"
                    min={0}
                    value={form.orden}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('orden', e.target.value)}
                  />
                </div>

                <div className="sm:col-span-2">
                  <Label htmlFor="pres-precio" dark>
                    Precio por unidad (Bs) {modo === 'crear' && <span className="text-red-400">*</span>}
                  </Label>
                  <Input
                    id="pres-precio"
                    dark
                    inputMode="decimal"
                    value={form.precioComercial}
                    placeholder="Ej. 0.6800"
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => cambiarPrecio(e.target.value)}
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Se guarda en la lista principal del producto. Hasta 4 decimales.
                    {modo === 'editar' && !precioModificado && ' Déjalo como está para no modificar el precio.'}
                  </p>
                  {totalMinimoUnidades !== null && (
                    <p className="mt-1 text-xs text-gray-400">
                      Total mínimo: {formatearBs(totalMinimoUnidades)} por{' '}
                      {etiquetaCantidad('TIER', Number(form.minimoComercial))}.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-gray-200">
            <input
              id="pres-principal"
              type="checkbox"
              checked={form.principal}
              onChange={(e) => set('principal', e.target.checked)}
            />
            Marcar como presentación principal
          </label>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" loading={crear.isPending || actualizar.isPending}>
              {modo === 'editar' ? 'Guardar cambios' : 'Crear presentación'}
            </Button>
            <Button type="button" size="sm" variant="gray" onClick={cerrarFormulario}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      <Modal
        isOpen={reactivar !== null}
        onClose={() => setReactivar(null)}
        title={`Activar ${reactivar?.nombre ?? ''}`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReactivar(null)}>Cancelar</Button>
            <Button
              variant="success"
              loading={cambiarEstado.isPending}
              onClick={confirmarReactivar}
            >
              Activar con precio
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-gray-700">
            Al reactivar se exige precio en la lista principal. Revisa el importe antes de confirmar.
          </p>
          {errorReactivar && <Alert type="danger">{errorReactivar}</Alert>}
          {reactivar && (
            <div>
              <Label htmlFor="reactivar-precio">
                {clasificarPresentacion(reactivar) === 'PACK'
                  ? 'Precio por paquete (Bs)'
                  : 'Precio por unidad (Bs)'}
              </Label>
              <Input
                id="reactivar-precio"
                inputMode="decimal"
                value={precioReactivar}
                placeholder={clasificarPresentacion(reactivar) === 'PACK' ? 'Ej. 68.00' : 'Ej. 0.6800'}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPrecioReactivar(e.target.value)}
              />
              {conversionReactivar && (
                <p className="mt-1 text-xs text-gray-500">
                  {conversionReactivar.ok
                    ? `Precio unitario equivalente: ${formatearBs(conversionReactivar.precioUnitario)}`
                    : conversionReactivar.motivo}
                </p>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
