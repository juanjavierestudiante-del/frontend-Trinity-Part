import { useState } from 'react';
import { isAxiosError } from 'axios';
import type { ApiErrorBody } from '../../../types/api.types';
import type { FilaInventario } from '../../../services/admin/inventario.api';
import { useActualizarStock, useAjustarStock } from '../../../hooks/admin/useInventario';
import Button from '../../ui/Button/Button';
import {
  OPCION_UNIDADES,
  aUnidadesFisicas,
  convertirLimite,
  desglose,
  dentroLimiteInt4,
  esEnteroNoNegativo,
  expresarEnBase,
  formatDesglose,
  presentacionPrincipal,
  presentacionesConPack,
  valorInicialUnidad,
} from './unidades.utils';

export type OperacionInventario = 'agregar' | 'quitar' | 'ajustar';

interface ErrorInventario extends ApiErrorBody {
  detalles?: Array<{ mensaje?: string }>;
}

const MSG_ENTRADA = 'Ingresa una cantidad entera válida de unidades físicas.';
const MSG_OVERFLOW = 'La cantidad convertida supera el máximo permitido (2.147.483.647 unidades).';
const MSG_STOCK = 'Stock insuficiente para retirar esa cantidad.';
const MSG_LIMITES = 'Revisa los límites: deben ser enteros y el máximo no puede ser menor al mínimo.';
const inputClass = 'mt-1 min-h-11 w-full rounded-md border border-gray-400 bg-white px-3 py-2 text-gray-900';

export default function InventarioStockForm({ fila, operacion, onClose }: {
  fila: FilaInventario;
  operacion: OperacionInventario;
  onClose: () => void;
}) {
  const ajustar = useAjustarStock();
  const actualizar = useActualizarStock();
  const presentaciones = fila.presentaciones ?? [];
  const packs = presentacionesConPack(presentaciones);
  const unidadPropuesta = valorInicialUnidad(presentaciones);
  const basePropuesta = unidadPropuesta === OPCION_UNIDADES
    ? 1
    : packs.find((p) => String(p.idPresentacion) === unidadPropuesta)?.cantidadBase ?? 1;
  const limitesNoDivisibles = operacion === 'ajustar' && basePropuesta > 1
    && (fila.stockMinimo % basePropuesta !== 0
      || (fila.stockMaximo != null && fila.stockMaximo % basePropuesta !== 0));
  const unidadInicial = limitesNoDivisibles ? OPCION_UNIDADES : unidadPropuesta;
  const baseInicial = limitesNoDivisibles ? 1 : basePropuesta;

  const [unidad, setUnidad] = useState(unidadInicial);
  const [cantidad, setCantidad] = useState(operacion === 'ajustar'
    ? String(Math.floor(fila.stockActual / baseInicial))
    : '');
  const [sobrante, setSobrante] = useState(operacion === 'ajustar' && baseInicial > 1
    ? fila.stockActual % baseInicial
    : 0);
  const [minimo, setMinimo] = useState(baseInicial > 1
    ? String(Math.floor(fila.stockMinimo / baseInicial))
    : String(fila.stockMinimo));
  const [maximo, setMaximo] = useState(fila.stockMaximo == null
    ? ''
    : baseInicial > 1
      ? String(Math.floor(fila.stockMaximo / baseInicial))
      : String(fila.stockMaximo));
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const pendiente = ajustar.isPending || actualizar.isPending;

  const conSelector = packs.length > 0;
  const presentacion = packs.find((p) => String(p.idPresentacion) === unidad) ?? null;
  const cantidadBase = presentacion?.cantidadBase ?? 1;
  const nombreUnidad = presentacion?.nombre ?? 'unidades';
  const baseResumen = cantidadBase > 1
    ? cantidadBase
    : presentacionPrincipal(presentaciones)?.cantidadBase ?? packs[0]?.cantidadBase ?? 1;
  const fisicas = esEnteroNoNegativo(cantidad)
    ? aUnidadesFisicas(Number(cantidad), cantidadBase) + sobrante
    : null;

  const cambiarUnidad = (nueva: string) => {
    const baseDestino = nueva === OPCION_UNIDADES
      ? 1
      : packs.find((p) => String(p.idPresentacion) === nueva)?.cantidadBase ?? 1;
    if (fisicas != null) {
      const expresado = expresarEnBase(fisicas, baseDestino);
      setCantidad(expresado.texto);
      setSobrante(expresado.sobrante);
    } else {
      setSobrante(0);
    }
    setMinimo(convertirLimite(minimo, cantidadBase, baseDestino));
    setMaximo(maximo === '' ? '' : convertirLimite(maximo, cantidadBase, baseDestino));
    setUnidad(nueva);
  };

  const estadoConversion = fisicas == null
    ? ''
    : cantidadBase > 1
      ? sobrante > 0
        ? `${cantidad} packs + ${sobrante} sueltas = ${fisicas} unidades físicas`
        : `${cantidad} × ${cantidadBase} = ${fisicas} unidades físicas`
      : baseResumen > 1
        ? `${fisicas} unidades = ${formatDesglose(fisicas, baseResumen)}`
        : `${fisicas} unidades físicas`;

  const textoResumen = (valor: number) => {
    if (cantidadBase > 1) {
      const d = desglose(valor, cantidadBase);
      const detalle = d.sueltas > 0 ? `${d.packs} packs + ${d.sueltas} sueltas` : `${d.packs} packs`;
      return `${detalle} (${valor} unidades)`;
    }
    return baseResumen > 1
      ? `${valor} unidades (${formatDesglose(valor, baseResumen)})`
      : `${valor} unidades`;
  };

  const nuevoStock = fisicas == null
    ? null
    : operacion === 'ajustar'
      ? fisicas
      : operacion === 'quitar'
        ? fila.stockActual - fisicas
        : fila.stockActual + fisicas;

  const guardar = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!esEnteroNoNegativo(cantidad)) {
      setError(MSG_ENTRADA);
      return;
    }
    const cantidadFisica = aUnidadesFisicas(Number(cantidad), cantidadBase) + sobrante;
    if (!dentroLimiteInt4(cantidadFisica)) {
      setError(MSG_OVERFLOW);
      return;
    }
    if (operacion !== 'ajustar' && cantidadFisica === 0) {
      setError(MSG_ENTRADA);
      return;
    }
    if (operacion === 'quitar' && cantidadFisica > fila.stockActual) {
      setError(MSG_STOCK);
      return;
    }
    let minimoFisico = 0;
    let maximoFisico: number | null = null;
    if (operacion === 'ajustar') {
      if (!esEnteroNoNegativo(minimo) || (maximo !== '' && !esEnteroNoNegativo(maximo))) {
        setError(MSG_LIMITES);
        return;
      }
      minimoFisico = aUnidadesFisicas(Number(minimo), cantidadBase);
      maximoFisico = maximo === '' ? null : aUnidadesFisicas(Number(maximo), cantidadBase);
      if (!dentroLimiteInt4(minimoFisico) || (maximoFisico !== null && !dentroLimiteInt4(maximoFisico))) {
        setError(MSG_OVERFLOW);
        return;
      }
      if (maximoFisico !== null && maximoFisico < minimoFisico) {
        setError(MSG_LIMITES);
        return;
      }
    }
    try {
      if (operacion === 'ajustar') {
        await actualizar.mutateAsync({ idVariante: fila.idVariante, body: {
          stockActual: cantidadFisica, stockMinimo: minimoFisico, stockMaximo: maximoFisico,
          motivo: motivo.trim() || 'Ajuste de stock físico desde Admin',
        } });
      } else {
        await ajustar.mutateAsync({ idVariante: fila.idVariante, body: {
          cantidad: operacion === 'quitar' ? -cantidadFisica : cantidadFisica,
          motivo: motivo.trim() || (operacion === 'quitar' ? 'Retiro de unidades físicas desde Admin' : 'Entrada de unidades físicas desde Admin'),
        } });
      }
      onClose();
    } catch (err: unknown) {
      const body = isAxiosError<ErrorInventario>(err) ? err.response?.data : undefined;
      setError(body?.detalles?.[0]?.mensaje || body?.error || 'No se pudo actualizar el inventario.');
    }
  };

  const etiquetaCantidad = operacion === 'ajustar'
    ? conSelector ? `Nuevo stock físico (${nombreUnidad})` : 'Nuevo stock físico'
    : conSelector ? `Cantidad (${nombreUnidad})` : 'Cantidad de unidades físicas';

  return (
    <form onSubmit={guardar} className="space-y-4 text-gray-900">
      <div>
        <p className="font-semibold break-words">{fila.producto}</p>
        <p>{fila.atributoPrincipal?.valor ?? 'Sin atributo principal'}</p>
        <p className="text-xs break-all">SKU: {fila.sku}</p>
      </div>
      <p className="text-sm">Stock físico actual: <strong>{fila.stockActual}</strong> unidades. Todas las presentaciones comparten este stock.</p>
      <fieldset disabled={pendiente} className="space-y-4">
        {conSelector && (
          <label className="block text-sm font-medium">Cantidad en:
            <select value={unidad} onChange={e => cambiarUnidad(e.target.value)} className={inputClass}>
              <option value={OPCION_UNIDADES}>Unidades físicas</option>
              {packs.map(p => (
                <option key={p.idPresentacion} value={String(p.idPresentacion)}>{p.nombre}</option>
              ))}
            </select>
          </label>
        )}
        <label className="block text-sm font-medium">{etiquetaCantidad}
          <input autoComplete="off" type="number" step="1" value={cantidad}
            onChange={e => { setCantidad(e.target.value); setSobrante(0); }}
            className={inputClass} required />
        </label>
        <p role="status" aria-live="polite" className="text-sm break-words text-gray-600">{estadoConversion}</p>
        <div className="rounded-md bg-gray-100 p-3 text-sm text-gray-800">
          <p className="break-words">Stock actual: {textoResumen(fila.stockActual)}</p>
          {nuevoStock != null && (
            <p className="break-words font-semibold">→ Nuevo: {nuevoStock < 0 ? `${nuevoStock} unidades` : textoResumen(nuevoStock)}</p>
          )}
        </div>
        {operacion === 'ajustar' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">Mínimo físico ({nombreUnidad})
              <input type="number" step="1" min="0" value={minimo} onChange={e => setMinimo(e.target.value)} className={inputClass} required />
              <span className="mt-1 block text-xs font-normal">Alerta al alcanzar este mínimo.</span>
            </label>
            <label className="block text-sm font-medium">Máximo físico ({nombreUnidad})
              <input type="number" step="1" min="0" value={maximo} onChange={e => setMaximo(e.target.value)} className={inputClass} />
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
