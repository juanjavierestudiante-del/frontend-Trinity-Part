import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import type { CategoriaAdmin, Producto } from '../../types/catalogo.types'
import {
  useProductoAdmin,
  useCrearProducto,
  useActualizarProducto,
} from '../../hooks/admin/useProductosAdmin'
import { useCategoriasAdmin } from '../../hooks/admin/useCategoriasAdmin'
import { useAtributosAdmin } from '../../hooks/admin/useAtributosAdmin'
import type { ProductoAdminBody } from '../../services/admin/producto.api'
import { mensajeErrorApi } from '../../utils/apiError'
import Button from '../../components/ui/Button/Button'
import Input from '../../components/ui/Input/Input'
import Textarea from '../../components/ui/Textarea/Textarea'
import Select from '../../components/ui/Select/Select'
import Label from '../../components/ui/Label/Label'
import ToggleSwitch from '../../components/ui/ToggleSwitch/ToggleSwitch'
import Loader from '../../components/ui/Loader/Loader'
import Card from '../../components/ui/Card/Card'
import Alert from '../../components/ui/Alert/Alert'

const aplanarCategorias = (
  categorias: CategoriaAdmin[],
  nivel = 0,
): { categoria: CategoriaAdmin; nivel: number }[] => {
  const resultado: { categoria: CategoriaAdmin; nivel: number }[] = []
  for (const cat of categorias) {
    resultado.push({ categoria: cat, nivel })
    if (cat.subcategorias?.length) {
      resultado.push(...aplanarCategorias(cat.subcategorias, nivel + 1))
    }
  }
  return resultado
}

interface Formulario {
  nombre: string
  idCategoria: number
  idAtributoPrincipal: number | ''
  descripcionCorta: string
  descripcion: string
  metaTitulo: string
  metaDescripcion: string
  destacado: boolean
}

const formularioInicial = (producto?: Producto): Formulario => ({
  nombre: producto?.nombre ?? '',
  idCategoria: producto?.categoria?.idCategoria ?? 0,
  idAtributoPrincipal: producto?.atributoPrincipal?.idAtributo ?? '',
  descripcionCorta: producto?.descripcionCorta ?? '',
  descripcion: producto?.descripcion ?? '',
  metaTitulo: producto?.metaTitulo ?? '',
  metaDescripcion: producto?.metaDescripcion ?? '',
  destacado: producto?.destacado ?? false,
})

interface Props {
  id?: string
  productoExistente?: Producto
}

function ProductoFormulario({ id, productoExistente }: Props) {
  const navigate = useNavigate()
  const esEdicion = !!id

  const { data: categorias = [] } = useCategoriasAdmin()
  const { data: atributosRes } = useAtributosAdmin(1, 50)
  const atributos = (atributosRes?.data ?? []).filter((a) => a.estado === 'Activo')

  const { mutate: crear, isPending: creando } = useCrearProducto()
  const { mutate: actualizar, isPending: actualizando } = useActualizarProducto()
  const guardando = creando || actualizando

  const [form, setForm] = useState<Formulario>(() => formularioInicial(productoExistente))
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) =>
    setForm((prev) => ({ ...prev, [campo]: valor }))

  const hojas = aplanarCategorias(categorias).filter(
    ({ categoria }) => (categoria.subcategorias?.length ?? 0) === 0,
  )

  const construirBody = (): ProductoAdminBody => ({
    idCategoria: form.idCategoria,
    nombre: form.nombre,
    descripcionCorta: form.descripcionCorta.trim() || null,
    descripcion: form.descripcion.trim() || null,
    metaTitulo: form.metaTitulo.trim() || null,
    metaDescripcion: form.metaDescripcion.trim() || null,
    destacado: form.destacado,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const body = construirBody()

    if (esEdicion) {
      actualizar(
        { id: Number(id), body },
        {
          onSuccess: () => navigate('/admin/productos'),
          onError: (err) => setError(mensajeErrorApi(err, 'No se pudo guardar el producto.')),
        },
      )
      return
    }

    crear(
      form.idAtributoPrincipal !== ''
        ? { ...body, idAtributoPrincipal: form.idAtributoPrincipal }
        : body,
      {
        onSuccess: () => navigate('/admin/productos'),
        onError: (err) => setError(mensajeErrorApi(err, 'No se pudo crear el producto.')),
      },
    )
  }

  return (
    <div className={esEdicion ? '' : 'mx-auto w-full max-w-2xl'}>
      <Card variant="admin" padding={false} className="p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-white">
            {esEdicion ? 'Editar producto' : 'Nuevo producto'}
          </h1>
          {esEdicion && productoExistente && (
            <span className="rounded-full bg-gray-700 px-3 py-1 text-xs font-semibold text-gray-200">
              Estado actual: {productoExistente.estado}
            </span>
          )}
        </div>

        {!esEdicion && (
          <div className="mb-5">
            <Alert type="info">
              El producto se crea en estado <strong>Borrador</strong>. Para publicarlo, añade al
              menos una variante activa y una presentación con precio, y actívalo desde el listado.
            </Alert>
          </div>
        )}

        {error && (
          <div className="mb-5">
            <Alert type="danger" onDismiss={() => setError(null)}>
              {error}
            </Alert>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <Label htmlFor="nombre" dark>
              Nombre <span className="text-red-400">*</span>
            </Label>
            <Input
              id="nombre"
              value={form.nombre}
              maxLength={150}
              required
              dark
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('nombre', e.target.value)}
            />
            <p className="mt-1 text-right text-xs text-gray-500">{form.nombre.length}/150</p>
          </div>

          <div>
            <Label htmlFor="categoria" dark>
              Categoría <span className="text-red-400">*</span>
            </Label>
            <Select
              id="categoria"
              dark
              required
              value={form.idCategoria}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                set('idCategoria', Number(e.target.value))
              }
            >
              <option value={0} disabled>
                Seleccioná una categoría hoja
              </option>
              {hojas.map(({ categoria, nivel }) => (
                <option key={categoria.idCategoria} value={categoria.idCategoria}>
                  {nivel > 0 ? `${'\u00A0'.repeat(nivel * 3)}— ${categoria.nombre}` : categoria.nombre}
                </option>
              ))}
            </Select>
            <p className="mt-1 text-xs text-gray-500">
              Solo se listan categorías hoja (sin subcategorías).
            </p>
          </div>

          <div>
            <Label htmlFor="atributo" dark>
              Atributo principal
            </Label>
            {esEdicion ? (
              <>
                <Input
                  id="atributo"
                  value={productoExistente?.atributoPrincipal?.nombre ?? 'Sin atributo principal'}
                  readOnly
                  disabled
                  dark
                />
                <p className="mt-1 text-xs text-gray-500">
                  El atributo principal no se puede cambiar una vez creado el producto.
                </p>
              </>
            ) : (
              <>
                <Select
                  id="atributo"
                  dark
                  value={form.idAtributoPrincipal}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    set('idAtributoPrincipal', e.target.value ? Number(e.target.value) : '')
                  }
                >
                  <option value="">Sin atributo principal</option>
                  {atributos.map((a) => (
                    <option key={a.idAtributo} value={a.idAtributo}>
                      {a.nombre}
                    </option>
                  ))}
                </Select>
                <p className="mt-1 text-xs text-gray-500">
                  Define el atributo que se usará en las variantes (por ejemplo, Color). No podrá
                  cambiarse después.
                </p>
              </>
            )}
          </div>

          <div>
            <Label htmlFor="descCorta" dark>
              Descripción corta
            </Label>
            <Input
              id="descCorta"
              value={form.descripcionCorta}
              maxLength={255}
              placeholder="Texto breve para listados"
              dark
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                set('descripcionCorta', e.target.value)
              }
            />
          </div>

          <div>
            <Label htmlFor="desc" dark>
              Descripción
            </Label>
            <Textarea
              id="desc"
              rows={4}
              value={form.descripcion}
              placeholder="Descripción completa del producto"
              dark
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                set('descripcion', e.target.value)
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="metaTitulo" dark>
                Meta título (SEO)
              </Label>
              <Input
                id="metaTitulo"
                value={form.metaTitulo}
                maxLength={160}
                dark
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  set('metaTitulo', e.target.value)
                }
              />
              <p className="mt-1 text-right text-xs text-gray-500">{form.metaTitulo.length}/160</p>
            </div>
            <div>
              <Label htmlFor="metaDescripcion" dark>
                Meta descripción (SEO)
              </Label>
              <Input
                id="metaDescripcion"
                value={form.metaDescripcion}
                maxLength={255}
                dark
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  set('metaDescripcion', e.target.value)
                }
              />
              <p className="mt-1 text-right text-xs text-gray-500">
                {form.metaDescripcion.length}/255
              </p>
            </div>
          </div>

          <ToggleSwitch
            label="Producto destacado (aparece en la home)"
            checked={form.destacado}
            onChange={(val: boolean) => set('destacado', val)}
            dark
          />

          <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row">
            <Button className="w-full sm:w-auto" type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : esEdicion ? 'Guardar cambios' : 'Crear producto'}
            </Button>
            <Button
              variant="gray"
              className="w-full sm:w-auto"
              type="button"
              onClick={() => navigate('/admin/productos')}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

export default function ProductoFormPage() {
  const { id } = useParams<{ id: string }>()
  const esEdicion = !!id
  const { data: productoExistente, isLoading: loadingProducto } = useProductoAdmin(Number(id))

  if (esEdicion && loadingProducto) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Loader size="xl" showText={false} />
      </div>
    )
  }

  if (esEdicion && !productoExistente) {
    return <p className="text-red-500">Producto no encontrado.</p>
  }

  const claveFormulario = esEdicion
    ? productoExistente
      ? `editar:${productoExistente.idProducto}`
      : `pendiente:${id}`
    : 'nuevo'

  return (
    <ProductoFormulario
      key={claveFormulario}
      id={id}
      productoExistente={productoExistente}
    />
  )
}
