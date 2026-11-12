import { useState, type ChangeEvent, type FormEvent } from 'react'
import type { Marca } from '../../services/admin/auxiliares.api'
import type { ValorAtributoAdmin } from '../../services/admin/atributoAdmin.api'
import type { ListaPrecioAdmin } from '../../services/admin/listaPrecio.api'
import type {
  ActualizarVarianteBody,
  CrearVarianteBody,
  VarianteAdmin,
} from '../../services/admin/variante.api'
import Alert from '../ui/Alert/Alert'
import Button from '../ui/Button/Button'
import Input from '../ui/Input/Input'
import Select from '../ui/Select/Select'

interface BaseProps {
  listas: ListaPrecioAdmin[]
  valores: ValorAtributoAdmin[]
  marcas: Marca[]
  guardando: boolean
  onCancelar: () => void
}

type Props =
  | (BaseProps & { modo: 'crear'; onGuardar: (body: CrearVarianteBody) => void })
  | (BaseProps & {
      modo: 'editar'
      variante: VarianteAdmin
      onGuardar: (body: ActualizarVarianteBody) => void
    })

const PESO_VALIDO = /^\d{1,8}(\.\d{1,2})?$/

export default function VarianteFormulario(props: Props) {
  const { listas, valores, marcas, guardando, onCancelar } = props
  const variante = props.modo === 'editar' ? props.variante : undefined
  const principal = listas.find((lista) => lista.esPrincipal)

  const [idValor, setIdValor] = useState(
    variante?.idValor !== null && variante?.idValor !== undefined
      ? String(variante.idValor)
      : '',
  )
  const [idListaPrecio, setIdListaPrecio] = useState(
    String(variante?.idListaPrecio ?? principal?.idListaPrecio ?? ''),
  )
  const [idMarca, setIdMarca] = useState(
    variante?.idMarca !== null && variante?.idMarca !== undefined
      ? String(variante.idMarca)
      : '',
  )
  const [codigoBarras, setCodigoBarras] = useState(variante?.codigoBarras ?? '')
  const [peso, setPeso] = useState(variante?.peso ?? '')
  const [error, setError] = useState('')

  const listasDisponibles = listas.filter(
    (lista) => lista.estado === 'Activo' || lista.idListaPrecio === variante?.idListaPrecio,
  )
  const valoresDisponibles = valores.filter((valor) => valor.estado === 'Activo')

  const enviar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (props.modo === 'crear' && !idValor) {
      setError('Selecciona el color de la variante.')
      return
    }
    if (!idListaPrecio) {
      setError('Selecciona una lista de precios.')
      return
    }
    const pesoLimpio = peso.trim()
    if (pesoLimpio && !(PESO_VALIDO.test(pesoLimpio) && Number(pesoLimpio) > 0)) {
      setError('peso debe ser un decimal positivo con hasta 8 enteros y 2 decimales.')
      return
    }
    const codigoLimpio = codigoBarras.trim()
    if (codigoLimpio.length > 100) {
      setError('El código de barras no puede superar los 100 caracteres.')
      return
    }

    if (props.modo === 'editar') {
      props.onGuardar({
        idListaPrecio: Number(idListaPrecio),
        idMarca: idMarca ? Number(idMarca) : null,
        codigoBarras: codigoLimpio ? codigoLimpio : null,
        peso: pesoLimpio ? pesoLimpio : null,
      })
      return
    }

    props.onGuardar({
      idValor: Number(idValor),
      idListaPrecio: Number(idListaPrecio),
      ...(idMarca ? { idMarca: Number(idMarca) } : {}),
      ...(codigoLimpio ? { codigoBarras: codigoLimpio } : {}),
      ...(pesoLimpio ? { peso: pesoLimpio } : {}),
    })
  }

  return (
    <form
      onSubmit={enviar}
      className="rounded-lg border border-gray-700 bg-gray-900/40 p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {props.modo === 'editar' ? (
          <div>
            <p className="text-sm font-medium text-gray-200">Color</p>
            <p className="mt-1 rounded-md border border-gray-700 bg-gray-900/60 px-3 py-2 text-sm text-gray-300">
              {props.variante.valor ?? 'Presentación única'}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              El color no se puede editar; crea otra variante para ese valor.
            </p>
          </div>
        ) : (
          <Select
            id="variante-color"
            label="Color"
            dark
            required
            value={idValor}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              setIdValor(event.target.value)
            }
          >
            <option value="">Selecciona un color</option>
            {valoresDisponibles.map((valor) => (
              <option key={valor.idValor} value={valor.idValor}>
                {valor.valor}
              </option>
            ))}
          </Select>
        )}

        <Select
          id="variante-lista"
          label="Lista de precios"
          dark
          required
          value={idListaPrecio}
          onChange={(event: ChangeEvent<HTMLSelectElement>) =>
            setIdListaPrecio(event.target.value)
          }
        >
          <option value="">Selecciona una lista</option>
          {listasDisponibles.map((lista) => (
            <option key={lista.idListaPrecio} value={lista.idListaPrecio}>
              {lista.nombre} ({lista.estado})
            </option>
          ))}
        </Select>

        <Select
          id="variante-marca"
          label="Marca"
          dark
          value={idMarca}
          onChange={(event: ChangeEvent<HTMLSelectElement>) =>
            setIdMarca(event.target.value)
          }
        >
          <option value="">Sin marca</option>
          {marcas.map((marca) => (
            <option key={marca.idMarca} value={marca.idMarca}>
              {marca.nombre}
            </option>
          ))}
        </Select>

        <Input
          id="variante-codigo"
          label="Código de barras"
          dark
          maxLength={100}
          value={codigoBarras}
          placeholder="Opcional"
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            setCodigoBarras(event.target.value)
          }
        />

        <Input
          id="variante-peso"
          label="Peso"
          dark
          inputMode="decimal"
          value={peso}
          placeholder="Ej. 1.25"
          onChange={(event: ChangeEvent<HTMLInputElement>) => setPeso(event.target.value)}
        />
      </div>

      <p className="mt-3 text-xs text-gray-500">
        El SKU lo genera el sistema y no se edita.
      </p>

      {error && (
        <Alert type="danger" className="mt-3">
          {error}
        </Alert>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={guardando}>
          {props.modo === 'editar' ? 'Guardar cambios' : 'Crear variante'}
        </Button>
        <Button type="button" size="sm" variant="gray" onClick={onCancelar}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
