import { useState } from 'react'
import { useMarcas } from '../../hooks/admin/useAuxiliares'
import type { VarianteBody } from '../../services/admin/variante.api'
import Button from '../ui/Button/Button'
import Input from '../ui/Input/Input'
import Select from '../ui/Select/Select'
import Label from '../ui/Label/Label'
import Card from '../ui/Card/Card'

interface Props {
  idProducto: number
  inicial?: Partial<VarianteBody> & { idVariante?: number }
  onGuardar: (data: VarianteBody) => void
  onCancelar: () => void
  guardando: boolean
}

const formVacio = (): VarianteBody => ({
  codigoBarras: '',
  peso: '',
  idMarca: null,
  idListaPrecio: undefined,
  idValor: null,
})

export default function VarianteForm({
  inicial, onGuardar, onCancelar, guardando
}: Props) {
  const { data: marcas } = useMarcas()

  const [form, setForm] = useState<VarianteBody>(
    inicial ? { ...formVacio(), ...inicial } : formVacio()
  )

  const set = <K extends keyof VarianteBody>(campo: K, valor: VarianteBody[K]) =>
    setForm((prev) => ({ ...prev, [campo]: valor }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onGuardar(form)
  }

  return (
    <Card as="form" onSubmit={handleSubmit} variant="admin" padding="md" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <Label className="block mb-1 text-base !text-primary-light" dark>Código de barras</Label>
        <Input
          sizing="sm"
          value={form.codigoBarras || ''}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('codigoBarras', e.target.value)}
          placeholder="Opcional"
          dark
        />
      </div>

      <div>
        <Label className="block mb-1 text-base !text-primary-light" dark>Peso</Label>
        <Input
          sizing="sm"
          value={form.peso || ''}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('peso', e.target.value)}
          placeholder="ej: 1.25"
          dark
        />
      </div>

      <div className="col-span-2 rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 text-sm text-gray-200">
        Los precios y listas se administran desde <span className="font-semibold text-primary-light">Precios por cantidad</span> y el SKU se genera automáticamente.
      </div>

      <div>
        <Label className="block mb-1 text-base !text-primary-light" dark>Marca</Label>
        <Select
          sizing="sm"
          value={form.idMarca || ''}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => set('idMarca', e.target.value ? Number(e.target.value) : undefined)}
          dark
        >
          <option value="">Sin marca</option>
          {marcas?.map((m) => (
            <option key={m.idMarca} value={m.idMarca}>{m.nombre}</option>
          ))}
        </Select>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
        <Button className="w-full sm:w-auto" size="sm" variant="light" type="button" onClick={onCancelar}>
          Cancelar
        </Button>
        <Button className="w-full sm:w-auto" size="sm" type="submit" disabled={guardando}>
          {guardando ? 'Guardando...' : 'Guardar variante'}
        </Button>
      </div>
    </Card>
  )
}
