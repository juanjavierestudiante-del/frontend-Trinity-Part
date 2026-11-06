import { useState } from 'react'
import { HiPlus, HiPencil, HiCheck, HiX } from 'react-icons/hi'
import {
  usePresentacionesAdmin,
  useCrearPresentacion,
  useActualizarPresentacion,
  useCambiarEstadoPresentacion,
} from '../../hooks/admin/usePresentacionesAdmin'
import type { PresentacionAdmin } from '../../services/admin/presentacion.api'
import { mensajeErrorApi } from '../../utils/apiError'
import Badge from '../ui/Badge/Badge'
import Button from '../ui/Button/Button'
import Input from '../ui/Input/Input'
import Label from '../ui/Label/Label'
import Loader from '../ui/Loader/Loader'
import Modal from '../ui/Modal/Modal'
import Alert from '../ui/Alert/Alert'

const PRECIO_POSITIVO = /^\d{1,8}(\.\d{1,4})?$/

interface Props {
  idProducto: number
}

interface Formulario {
  nombre: string
  unidadesReferencia: string
  salto: string
  minimo: string
  principal: boolean
  orden: string
  precioPrincipal: string
}

const formVacio = (): Formulario => ({
  nombre: '',
  unidadesReferencia: '1',
  salto: '1',
  minimo: '1',
  principal: false,
  orden: '0',
  precioPrincipal: '',
})

const formDesde = (p: PresentacionAdmin): Formulario => ({
  nombre: p.nombre,
  unidadesReferencia: String(p.unidadesReferencia),
  salto: String(p.salto),
  minimo: String(p.minimo),
  principal: p.principal,
  orden: String(p.orden),
  precioPrincipal: p.precioPrincipal ?? '',
})

const precioValido = (valor: string) => {
  const limpio = valor.trim()
  if (!PRECIO_POSITIVO.test(limpio)) return false
  return Number(limpio) > 0
}

const enteroValido = (valor: string, minimo = 1) => {
  const n = Number(valor)
  return Number.isInteger(n) && n >= minimo
}

export default function PresentacionEditor({ idProducto }: Props) {
  const { data: presentaciones = [], isLoading } = usePresentacionesAdmin(idProducto)
  const crear = useCrearPresentacion(idProducto)
  const actualizar = useActualizarPresentacion(idProducto)
  const cambiarEstado = useCambiarEstadoPresentacion(idProducto)

  const [modo, setModo] = useState<'crear' | 'editar' | null>(null)
  const [idEditando, setIdEditando] = useState<number | null>(null)
  const [form, setForm] = useState<Formulario>(formVacio())
  const [error, setError] = useState<string | null>(null)
  const [errorForm, setErrorForm] = useState<string | null>(null)
  const [reactivar, setReactivar] = useState<PresentacionAdmin | null>(null)
  const [precioReactivar, setPrecioReactivar] = useState('')
  const [errorReactivar, setErrorReactivar] = useState<string | null>(null)

  const set = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) =>
    setForm((prev) => ({ ...prev, [campo]: valor }))

  const abrirCrear = () => {
    setModo('crear')
    setIdEditando(null)
    setForm(formVacio())
    setErrorForm(null)
  }

  const abrirEditar = (p: PresentacionAdmin) => {
    setModo('editar')
    setIdEditando(p.idPresentacion)
    setForm(formDesde(p))
    setErrorForm(null)
  }

  const cerrarFormulario = () => {
    setModo(null)
    setIdEditando(null)
    setErrorForm(null)
  }

  const validar = (requierePrecio: boolean): string | null => {
    if (!form.nombre.trim()) return 'El nombre de la presentación es obligatorio.'
    if (!enteroValido(form.unidadesReferencia)) return 'Las unidades de referencia deben ser un entero mayor que 0.'
    if (!enteroValido(form.salto)) return 'El salto debe ser un entero mayor que 0.'
    if (!enteroValido(form.minimo)) return 'El mínimo debe ser un entero mayor que 0.'
    if (requierePrecio && !form.precioPrincipal.trim()) {
      return 'El precio principal es obligatorio para crear una presentación.'
    }
    if (form.precioPrincipal.trim() && !precioValido(form.precioPrincipal)) {
      return 'precioPrincipal debe ser un decimal positivo con hasta 8 enteros y 4 decimales.'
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

    if (esEdicion && idEditando !== null) {
      const body = {
        nombre: form.nombre.trim(),
        unidadesReferencia: Number(form.unidadesReferencia),
        salto: Number(form.salto),
        minimo: Number(form.minimo),
        principal: form.principal,
        orden: Number(form.orden),
        ...(form.precioPrincipal.trim()
          ? { precioPrincipal: form.precioPrincipal.trim() }
          : {}),
      }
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
        nombre: form.nombre.trim(),
        unidadesReferencia: Number(form.unidadesReferencia),
        salto: Number(form.salto),
        minimo: Number(form.minimo),
        principal: form.principal,
        orden: Number(form.orden),
        precioPrincipal: form.precioPrincipal.trim(),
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
    setPrecioReactivar(p.precioPrincipal ?? '')
    setReactivar(p)
  }

  const confirmarReactivar = () => {
    if (!reactivar) return
    if (!precioValido(precioReactivar)) {
      setErrorReactivar('precioPrincipal debe ser un decimal positivo con hasta 8 enteros y 4 decimales.')
      return
    }
    cambiarEstado.mutate(
      {
        idPresentacion: reactivar.idPresentacion,
        body: { estado: 'Activo', precioPrincipal: precioReactivar.trim() },
      },
      {
        onSuccess: () => {
          setReactivar(null)
          setPrecioReactivar('')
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
            const precioActivo = p.precioPrincipal !== null && p.estadoPrecioPrincipal === 'Activo'
            return (
              <div key={p.idPresentacion} data-presentacion-id={p.idPresentacion} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-gray-100">{p.nombre}</span>
                    {p.principal && <Badge variant="primary">Principal</Badge>}
                    <Badge variant={p.estado === 'Activo' ? 'success' : 'gray'}>{p.estado}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-gray-400">
                    {p.unidadesReferencia} u · salto {p.salto} · mínimo {p.minimo} · orden {p.orden}
                  </p>
                  <p className="mt-1 text-sm text-gray-200">
                    Precio principal:{' '}
                    {p.precioPrincipal === null ? (
                      <span className="text-amber-300">sin precio</span>
                    ) : (
                      <span>
                        Bs {p.precioPrincipal} / u{' '}
                        {precioActivo ? (
                          <span className="text-xs text-green-400">(precio activo)</span>
                        ) : (
                          <span className="text-xs text-amber-300">(precio inactivo)</span>
                        )}
                      </span>
                    )}
                  </p>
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

            <div>
              <Label htmlFor="pres-unidades" dark>Unidades de referencia *</Label>
              <Input
                id="pres-unidades"
                dark
                type="number"
                min={1}
                value={form.unidadesReferencia}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('unidadesReferencia', e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="pres-salto" dark>Salto de compra *</Label>
              <Input
                id="pres-salto"
                dark
                type="number"
                min={1}
                value={form.salto}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('salto', e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="pres-minimo" dark>Mínimo de compra *</Label>
              <Input
                id="pres-minimo"
                dark
                type="number"
                min={1}
                value={form.minimo}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('minimo', e.target.value)}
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
                Precio principal (Bs por unidad) {modo === 'crear' && <span className="text-red-400">*</span>}
              </Label>
              <Input
                id="pres-precio"
                dark
                inputMode="decimal"
                value={form.precioPrincipal}
                placeholder="Ej. 12.5000"
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('precioPrincipal', e.target.value)}
              />
              <p className="mt-1 text-xs text-gray-500">
                Se guarda en la lista principal del producto. Hasta 4 decimales.
                {modo === 'editar' && ' Déjalo como está para no modificar el precio.'}
              </p>
            </div>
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
          <div>
            <Label htmlFor="reactivar-precio">Precio principal (Bs por unidad)</Label>
            <Input
              id="reactivar-precio"
              inputMode="decimal"
              value={precioReactivar}
              placeholder="Ej. 12.5000"
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPrecioReactivar(e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}
