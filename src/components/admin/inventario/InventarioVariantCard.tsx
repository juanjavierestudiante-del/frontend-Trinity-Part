import type { FilaInventario } from '../../../services/admin/inventario.api';
import type { OperacionInventario } from './InventarioStockForm';
import Badge from '../../ui/Badge/Badge';
import Button from '../../ui/Button/Button';
import { desglose, presentacionPrincipal } from './unidades.utils';

export default function InventarioVariantCard({ fila, puedeEditar, onOperacion, onHistorial }: {
  fila: FilaInventario;
  puedeEditar: boolean;
  onOperacion: (operacion: OperacionInventario) => void;
  onHistorial: () => void;
}) {
  const alerta = !fila.tieneRegistro || fila.stockActual <= fila.stockMinimo;
  const principal = presentacionPrincipal(fila.presentaciones ?? []);
  const stockDesglose = principal ? desglose(fila.stockActual, principal.cantidadBase) : null;
  const detallePack = stockDesglose
    ? stockDesglose.sueltas > 0
      ? `${stockDesglose.packs} packs + ${stockDesglose.sueltas} sueltas`
      : `${stockDesglose.packs} packs`
    : null;
  return (
    <article aria-label={`${fila.producto} ${fila.sku}`} className="grid min-w-0 gap-5 rounded-xl border border-gray-700 bg-gray-800/60 p-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)] lg:p-5">
      <div className="min-w-0">
        <h2 className="break-words font-semibold text-gray-100">{fila.producto}</h2>
        <p className="mt-1 text-sm text-gray-200">{fila.atributoPrincipal ? `${fila.atributoPrincipal.nombre}: ${fila.atributoPrincipal.valor ?? 'Sin asignar'}` : 'Sin atributo principal'}</p>
        <p className="mt-1 break-all text-xs text-gray-400">SKU: {fila.sku}</p>
        {fila.marca && <p className="mt-1 text-xs text-gray-400">{fila.marca}</p>}
        <div className="mt-3"><Badge variant={alerta ? 'danger' : 'success'} size="sm">{alerta ? 'Bajo mínimo físico' : 'Sobre mínimo físico'}</Badge></div>
      </div>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wide text-gray-400">Stock físico</p>
        <p className="mt-1 text-3xl font-bold tabular-nums text-gray-100">{fila.stockActual} <span className="text-sm font-normal text-gray-400">unidades{detallePack ? ` · ${detallePack}` : ''} disponibles</span></p>
        <p className="mt-2 text-xs text-gray-400">Mínimo: {fila.stockMinimo} · Máximo: {fila.stockMaximo ?? 'sin definir'} unidades</p>
        {puedeEditar && fila.tieneRegistro ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="light" className="min-h-11" onClick={() => onOperacion('quitar')} disabled={fila.stockActual === 0}>− Quitar</Button>
            <Button size="sm" variant="success" className="min-h-11" onClick={() => onOperacion('agregar')}>+ Agregar</Button>
            <Button size="sm" variant="light" className="min-h-11" onClick={() => onOperacion('ajustar')}>Ajustar</Button>
          </div>
        ) : (
          <p className="mt-3 text-xs text-gray-400">
            {!fila.tieneRegistro
              ? 'Sin registro de inventario: no hay acciones de ajuste disponibles.'
              : 'Solo lectura: tu rol no puede modificar el inventario.'}
          </p>
        )}
        <button type="button" className="mt-2 min-h-11 text-xs text-gray-300 underline focus-visible:outline focus-visible:outline-primary" onClick={onHistorial}>Ver movimientos</button>
      </div>
      <div className="min-w-0 rounded-lg border border-gray-700 p-3">
        <p className="text-sm font-semibold text-gray-200">Presentaciones disponibles</p>
        <ul className="mt-2 space-y-3">
          {(fila.presentaciones ?? []).map(p => (
            <li key={p.idPresentacion} className="text-sm">
              <p className="break-words text-gray-100">{p.nombre}{p.principal ? ' · Principal' : ''}</p>
              <p className="text-xs text-gray-400">{p.cantidadBase} unidades físicas por presentación</p>
              <p className="mt-1 font-semibold tabular-nums text-gray-200">{p.disponible} presentaciones disponibles</p>
            </li>
          ))}
        </ul>
        {!fila.presentaciones?.length && <p className="mt-2 text-xs text-gray-400">Sin presentaciones activas.</p>}
        <p className="mt-3 text-xs text-gray-400">Disponibilidad derivada del mismo stock físico.</p>
      </div>
    </article>
  );
}
