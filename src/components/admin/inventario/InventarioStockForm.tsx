import { useState } from 'react';
import { isAxiosError } from 'axios';
import type { ApiErrorBody } from '../../../types/api.types';
import type { FilaInventario } from '../../../services/admin/inventario.api';
import { useActualizarStock, useAjustarStock } from '../../../hooks/admin/useInventario';
import Button from '../../ui/Button/Button';

export type OperacionInventario = 'agregar' | 'quitar' | 'ajustar';

interface ErrorInventario extends ApiErrorBody {
  detalles?: Array<{ mensaje?: string }>;
}

const entero = (valor: string) => /^\d+$/.test(valor.trim()) && Number(valor) <= 2147483647;
const inputClass = 'mt-1 min-h-11 w-full rounded-md border border-gray-400 bg-white px-3 py-2 text-gray-900';

export default function InventarioStockForm({ fila, operacion, onClose }: {
  fila: FilaInventario;
  operacion: OperacionInventario;
  onClose: () => void;
}) {
  const ajustar = useAjustarStock();
  const actualizar = useActualizarStock();
  const [cantidad, setCantidad] = useState(operacion === 'ajustar' ? String(fila.stockActual) : '');
  const [minimo, setMinimo] = useState(String(fila.stockMinimo));
  const [maximo, setMaximo] = useState(fila.stockMaximo == null ? '' : String(fila.stockMaximo));
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const pendiente = ajustar.isPending || actualizar.isPending;

  const guardar = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!entero(cantidad) || (operacion !== 'ajustar' && Number(cantidad) === 0)) {
      setError('Ingresa una cantidad entera válida de unidades físicas.');
      return;
    }
    if (operacion === 'quitar' && Number(cantidad) > fila.stockActual) {
      setError('Stock insuficiente para retirar esa cantidad.');
      return;
    }
    if (operacion === 'ajustar' && (!entero(minimo) || (maximo !== '' && (!entero(maximo) || Number(maximo) < Number(minimo))))) {
      setError('Revisa los límites: deben ser enteros y el máximo no puede ser menor al mínimo.');
      return;
    }
    try {
      if (operacion === 'ajustar') {
        await actualizar.mutateAsync({ idVariante: fila.idVariante, body: {
          stockActual: Number(cantidad), stockMinimo: Number(minimo), stockMaximo: maximo === '' ? null : Number(maximo),
          motivo: motivo.trim() || 'Ajuste de stock físico desde Admin',
        } });
      } else {
        await ajustar.mutateAsync({ idVariante: fila.idVariante, body: {
          cantidad: Number(cantidad) * (operacion === 'quitar' ? -1 : 1),
          motivo: motivo.trim() || (operacion === 'quitar' ? 'Retiro de unidades físicas desde Admin' : 'Entrada de unidades físicas desde Admin'),
        } });
      }
      onClose();
    } catch (err: unknown) {
      const body = isAxiosError<ErrorInventario>(err) ? err.response?.data : undefined;
      setError(body?.detalles?.[0]?.mensaje || body?.error || 'No se pudo actualizar el inventario.');
    }
  };

  return (
    <form onSubmit={guardar} className="space-y-4 text-gray-900">
      <div>
        <p className="font-semibold break-words">{fila.producto}</p>
        <p>{fila.atributoPrincipal?.valor ?? 'Sin atributo principal'}</p>
        <p className="text-xs break-all">SKU: {fila.sku}</p>
      </div>
      <p className="text-sm">Stock físico actual: <strong>{fila.stockActual}</strong> unidades. Todas las presentaciones comparten este stock.</p>
      <fieldset disabled={pendiente} className="space-y-4">
        <label className="block text-sm font-medium">
          {operacion === 'ajustar' ? 'Nuevo stock físico' : 'Cantidad de unidades físicas'}
          <input autoComplete="off" type="number" step="1" min={operacion === 'ajustar' ? 0 : 1} max={2147483647} value={cantidad} onChange={e => setCantidad(e.target.value)} className={inputClass} required />
        </label>
        {operacion === 'ajustar' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">Mínimo físico (unidades)
              <input type="number" step="1" min="0" max={2147483647} value={minimo} onChange={e => setMinimo(e.target.value)} className={inputClass} required />
              <span className="mt-1 block text-xs font-normal">Alerta al alcanzar este mínimo.</span>
            </label>
            <label className="block text-sm font-medium">Máximo físico (unidades)
              <input type="number" step="1" min="0" max={2147483647} value={maximo} onChange={e => setMaximo(e.target.value)} className={inputClass} />
              <span className="mt-1 block text-xs font-normal">Vacío significa sin máximo definido.</span>
            </label>
          </div>
        )}
        <label className="block text-sm font-medium">Motivo (opcional)
          <input value={motivo} maxLength={255} onChange={e => setMotivo(e.target.value)} className={inputClass} />
        </label>
        {operacion === 'ajustar' && <p className="text-sm">La diferencia de stock quedará registrada como entrada o salida.</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="success" className="min-h-11">{pendiente ? 'Guardando…' : 'Guardar movimiento'}</Button>
          <Button type="button" variant="light" className="min-h-11" onClick={onClose}>Cancelar</Button>
        </div>
      </fieldset>
    </form>
  );
}
