import { useMemo, useState } from 'react';
import { useInventario, useAlertasInventario, useHistorialInventario } from '../../hooks/admin/useInventario';
import type { FilaInventario } from '../../services/admin/inventario.api';
import { mensajeErrorApi } from '../../utils/apiError';
import { useAuthStore } from '../../store/auth.store';
import Button from '../../components/ui/Button/Button';
import Badge from '../../components/ui/Badge/Badge';
import Loader from '../../components/ui/Loader/Loader';
import Modal from '../../components/ui/Modal/Modal';
import InventarioVariantCard from '../../components/admin/inventario/InventarioVariantCard';
import InventarioStockForm, { type OperacionInventario } from '../../components/admin/inventario/InventarioStockForm';

function ModalHistorial({
  variante,
  onClose,
}: {
  variante: { idVariante: number; sku: string };
  onClose: () => void;
}) {
  const { data: movimientos, isLoading } = useHistorialInventario(variante.idVariante);

  return (
    <Modal isOpen footer={null} onClose={onClose} title={`Historial de movimientos — ${variante.sku}`}>
      {isLoading ? (
        <Loader />
      ) : !movimientos || movimientos.length === 0 ? (
        <p className="text-sm text-gray-500">Esta variante todavía no tiene movimientos.</p>
      ) : (
        <div className="max-h-80 overflow-auto">
          <p className="mb-3 text-sm text-gray-700">Cantidades expresadas en unidades físicas base.</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-gray-400 border-b border-gray-200">
                <th className="py-2 pr-3">Fecha</th>
                <th className="py-2 pr-3">Movimiento</th>
                <th className="py-2 pr-3">Stock físico</th>
                <th className="py-2 pr-3">Motivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {movimientos.map((m) => (
                <tr key={m.idMovimiento}>
                  <td className="py-2 pr-3 whitespace-nowrap text-gray-600">
                    {new Date(m.fecha).toLocaleString('es-AR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </td>
                  <td className="py-2 pr-3">
                    <Badge variant={m.tipo === 'Salida' ? 'danger' : 'success'} size="sm">
                      {m.tipo === 'Salida' ? `−${Math.abs(m.cantidad)}` : `+${m.cantidad}`}
                    </Badge>
                    <span className="ml-2 text-xs text-gray-400">
                      {m.tipo}{m.usuario ? ` · ${m.usuario}` : ''}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-gray-700 whitespace-nowrap">
                    {m.stockAnterior} → <strong>{m.stockNuevo}</strong>
                  </td>
                  <td className="py-2 pr-3 text-gray-500">{m.motivo ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}

export default function InventarioPage() {
  const esAdmin = useAuthStore((state) => state.user?.rol === 'ADMIN');
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useInventario(page);
  const { data: alertas } = useAlertasInventario();
  const [busqueda, setBusqueda] = useState('');
  const [soloAlertas, setSoloAlertas] = useState(false);
  const [operacion, setOperacion] = useState<{ fila: FilaInventario; tipo: OperacionInventario } | null>(null);
  const [historial, setHistorial] = useState<{ idVariante: number; sku: string } | null>(null);
  const filtradas = useMemo(() => (data?.items ?? []).filter(f => {
    if (soloAlertas && f.tieneRegistro && f.stockActual > f.stockMinimo) return false;
    const q = busqueda.trim().toLowerCase();
    return !q || [f.producto, f.sku, f.marca, f.atributoPrincipal?.valor].some(v => v?.toLowerCase().includes(q));
  }), [data, busqueda, soloAlertas]);

  return (
    <div className="min-w-0">
      <h1 className="font-display text-2xl font-bold text-gray-100">Inventario físico</h1>
      <p className="mt-1 mb-5 text-sm text-gray-400">Expresado en unidades físicas base. Agregar 500 significa 500 unidades, no 500 paquetes.</p>
      <div className="mb-5 rounded-lg border border-gray-700 bg-gray-800/60 p-3 text-sm text-gray-300">
        {alertas ? `${alertas.length} variantes en el mínimo físico o por debajo.` : 'Los mínimos y máximos se expresan en unidades físicas.'}
      </div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="min-w-0 flex-1 text-sm text-gray-300">Buscar en esta página
          <input type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Producto, color, SKU o marca" className="mt-1 min-h-11 w-full rounded-md border border-gray-700 bg-gray-800 px-3 text-gray-100" />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm text-gray-300"><input type="checkbox" checked={soloAlertas} onChange={e => setSoloAlertas(e.target.checked)} />Solo alertas</label>
      </div>
      {isLoading ? <Loader /> : error ? <p role="alert" className="text-red-400">{mensajeErrorApi(error, 'No se pudo cargar el inventario.')}</p> : (
        <div className="space-y-3">
          {!filtradas.length && <p className="py-6 text-sm text-gray-400">No hay variantes que coincidan con el filtro.</p>}
          {filtradas.map(fila => <InventarioVariantCard key={fila.idVariante} fila={fila} puedeEditar={esAdmin} onOperacion={tipo => setOperacion({ fila, tipo })} onHistorial={() => setHistorial({ idVariante: fila.idVariante, sku: fila.sku })} />)}
        </div>
      )}
      <nav aria-label="Paginación del inventario" className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm text-gray-400">
        <span>Página {page} de {Math.max(1, data?.totalPages ?? 1)} · {data?.total ?? 0} variantes</span>
        <div className="flex gap-2"><Button variant="light" size="sm" className="min-h-11" disabled={page === 1 || isLoading} onClick={() => setPage(p => p - 1)}>Anterior</Button><Button variant="light" size="sm" className="min-h-11" disabled={page >= (data?.totalPages ?? 1) || isLoading} onClick={() => setPage(p => p + 1)}>Siguiente</Button></div>
      </nav>
      {operacion && <Modal isOpen footer={null} title={`${operacion.tipo === 'agregar' ? 'Agregar' : operacion.tipo === 'quitar' ? 'Quitar' : 'Ajustar'} stock físico`} onClose={() => setOperacion(null)}><InventarioStockForm key={`${operacion.fila.idVariante}-${operacion.tipo}`} fila={operacion.fila} operacion={operacion.tipo} onClose={() => setOperacion(null)} /></Modal>}
      {historial && <ModalHistorial variante={historial} onClose={() => setHistorial(null)} />}
    </div>
  );
}
