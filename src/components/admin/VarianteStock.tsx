import { useState, type ChangeEvent, type FormEvent } from 'react'
import { HiPlus } from 'react-icons/hi'
import {
  useIngresoStockInicial,
  useStockVariante,
} from '../../hooks/admin/useStockVariante'
import { mensajeErrorApi } from '../../utils/apiError'
import Badge from '../ui/Badge/Badge'
import Button from '../ui/Button/Button'
import Input from '../ui/Input/Input'

interface Props {
  idVariante: number
  puedeEditar: boolean
}

export default function VarianteStock({ idVariante, puedeEditar }: Props) {
  const { data: stock, isLoading } = useStockVariante(idVariante)
  const ingreso = useIngresoStockInicial(idVariante)
  const [abierto, setAbierto] = useState(false)
  const [cantidad, setCantidad] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (isLoading) {
    return <span className="text-xs text-gray-400">Cargando…</span>
  }

  if (!stock) {
    return <span className="text-xs text-gray-400">Sin registro</span>
  }

  const registrar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const valor = Number(cantidad)
    if (!Number.isInteger(valor) || valor <= 0) {
      setError('La cantidad debe ser un entero mayor que 0.')
      return
    }
    ingreso.mutate(valor, {
      onSuccess: () => {
        setCantidad('')
        setAbierto(false)
      },
      onError: (err) => setError(mensajeErrorApi(err, 'No se pudo ingresar el stock.')),
    })
  }

  return (
    <div className="space-y-2">
      <Badge variant={stock.stockActual > stock.stockMinimo ? 'success' : 'warning'}>
        Stock: {stock.stockActual}
      </Badge>

      {puedeEditar && !abierto && (
        <Button
          size="xs"
          variant="light"
          icon={HiPlus}
          onClick={() => {
            setError(null)
            setAbierto(true)
          }}
        >
          Ingresar stock
        </Button>
      )}

      {puedeEditar && abierto && (
        <form onSubmit={registrar} className="space-y-2">
          <Input
            id={`stock-cantidad-${idVariante}`}
            label="Cantidad"
            dark
            sizing="sm"
            inputMode="numeric"
            value={cantidad}
            placeholder="Ej. 12"
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setCantidad(event.target.value)
            }
            className="min-w-28"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="xs" loading={ingreso.isPending}>
              Registrar
            </Button>
            <Button
              type="button"
              size="xs"
              variant="gray"
              onClick={() => {
                setAbierto(false)
                setCantidad('')
                setError(null)
              }}
            >
              Cancelar
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-xs text-red-300">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  )
}
