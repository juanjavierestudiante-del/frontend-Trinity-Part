import { useState, type ChangeEvent, type FormEvent } from 'react'
import type { AtributoAdmin } from '../../services/admin/atributoAdmin.api'
import type {
  ActualizarProductoAtributoBody,
  CrearProductoAtributoBody,
  ProductoAtributoAdmin,
} from '../../services/admin/productoAtributo.api'
import Alert from '../ui/Alert/Alert'
import Button from '../ui/Button/Button'
import Input from '../ui/Input/Input'
import Select from '../ui/Select/Select'

interface BaseProps {
  atributos: AtributoAdmin[]
  idAtributoPrincipal: number | null
  idsUsados: number[]
  guardando: boolean
  onCancelar: () => void
}

type Props =
  | (BaseProps & {
      modo: 'crear'
      onGuardar: (body: CrearProductoAtributoBody) => void
    })
  | (BaseProps & {
      modo: 'editar'
      atributoProducto: ProductoAtributoAdmin
      onGuardar: (body: ActualizarProductoAtributoBody) => void
    })

const ETIQUETA_TIPO = {
  TEXTO: 'Texto',
  NUMERO: 'Número',
  BOOLEANO: 'Booleano',
} as const

export default function AtributoProductoFormulario(props: Props) {
  const { atributos, idAtributoPrincipal, idsUsados, guardando, onCancelar } = props
  const edicion = props.modo === 'editar' ? props.atributoProducto : undefined

  const [idAtributo, setIdAtributo] = useState(
    edicion ? String(edicion.idAtributo) : '',
  )
  const [valorTexto, setValorTexto] = useState(edicion?.valorTexto ?? '')
  const [valorNumero, setValorNumero] = useState(edicion?.valorNumero ?? '')
  const [valorBooleano, setValorBooleano] = useState(
    edicion?.valorBooleano === null || edicion?.valorBooleano === undefined
      ? ''
      : edicion.valorBooleano
        ? 'true'
        : 'false',
  )
  const [orden, setOrden] = useState(String(edicion?.orden ?? 0))
  const [error, setError] = useState('')

  const atributoSeleccionado =
    edicion?.atributo ??
    atributos.find((atributo) => atributo.idAtributo === Number(idAtributo)) ??
    null
  const tipo = atributoSeleccionado?.tipo ?? null

  const enviar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    const ordenNumero = orden.trim() === '' ? undefined : Number(orden)
    if (ordenNumero !== undefined && (!Number.isInteger(ordenNumero) || ordenNumero < 0)) {
      setError('El orden debe ser un entero mayor o igual que 0.')
      return
    }

    if (!tipo) {
      setError('Selecciona un atributo.')
      return
    }
    if (tipo === 'TEXTO' && valorTexto.trim() === '') {
      setError('Indica un valor de texto.')
      return
    }
    if (tipo === 'NUMERO' && valorNumero.trim() === '') {
      setError('Indica un valor numérico.')
      return
    }
    if (tipo === 'BOOLEANO' && valorBooleano === '') {
      setError('Selecciona Sí o No.')
      return
    }

    const valores =
      tipo === 'TEXTO'
        ? { valorTexto: valorTexto.trim() }
        : tipo === 'NUMERO'
          ? { valorNumero: valorNumero.trim() }
          : { valorBooleano: valorBooleano === 'true' }
    const ordenEnviado = ordenNumero !== undefined ? { orden: ordenNumero } : {}

    if (props.modo === 'editar') {
      props.onGuardar({ ...valores, ...ordenEnviado })
      return
    }

    props.onGuardar({
      idAtributo: Number(idAtributo),
      ...valores,
      ...ordenEnviado,
    })
  }

  return (
    <form onSubmit={enviar} className="rounded-lg border border-gray-700 bg-gray-900/40 p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {props.modo === 'editar' ? (
          <div>
            <p className="text-sm font-medium text-gray-200">Atributo</p>
            <p className="mt-1 rounded-md border border-gray-700 bg-gray-900/60 px-3 py-2 text-sm text-gray-300">
              {props.atributoProducto.atributo.nombre} ({ETIQUETA_TIPO[props.atributoProducto.atributo.tipo]})
            </p>
          </div>
        ) : (
          <Select
            id="atributo-producto-select"
            label="Atributo"
            dark
            required
            value={idAtributo}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              setIdAtributo(event.target.value)
            }
          >
            <option value="">Selecciona un atributo</option>
            {atributos.map((atributo) => {
              const sufijo =
                atributo.idAtributo === idAtributoPrincipal
                  ? ' (principal)'
                  : idsUsados.includes(atributo.idAtributo)
                    ? ' (ya añadido)'
                    : ''
              return (
                <option key={atributo.idAtributo} value={atributo.idAtributo}>
                  {atributo.nombre} · {ETIQUETA_TIPO[atributo.tipo]}
                  {sufijo}
                </option>
              )
            })}
          </Select>
        )}

        {tipo === 'TEXTO' && (
          <Input
            id="atributo-valor-texto"
            label="Valor"
            dark
            required
            maxLength={255}
            value={valorTexto}
            placeholder="Ej. Algodón"
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setValorTexto(event.target.value)
            }
          />
        )}

        {tipo === 'NUMERO' && (
          <Input
            id="atributo-valor-numero"
            label="Valor"
            dark
            required
            inputMode="decimal"
            value={valorNumero}
            placeholder="Ej. 12.5"
            helperText="Decimal con hasta 8 enteros y 4 decimales."
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setValorNumero(event.target.value)
            }
          />
        )}

        {tipo === 'BOOLEANO' && (
          <Select
            id="atributo-valor-booleano"
            label="Valor"
            dark
            required
            value={valorBooleano}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              setValorBooleano(event.target.value)
            }
          >
            <option value="">Selecciona un valor</option>
            <option value="true">Sí</option>
            <option value="false">No</option>
          </Select>
        )}

        <Input
          id="atributo-orden"
          label="Orden"
          dark
          type="number"
          min={0}
          step={1}
          value={orden}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setOrden(event.target.value)}
        />
      </div>

      {error && (
        <Alert type="danger" className="mt-3">
          {error}
        </Alert>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={guardando}>
          {props.modo === 'editar' ? 'Guardar cambios' : 'Añadir atributo'}
        </Button>
        <Button type="button" size="sm" variant="gray" onClick={onCancelar}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
