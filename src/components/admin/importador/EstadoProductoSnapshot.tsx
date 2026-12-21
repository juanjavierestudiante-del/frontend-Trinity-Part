import Badge from '../../ui/Badge/Badge';
import type {
  SnapshotAtributoSecundarioImportador,
  SnapshotProductoImportador,
  SnapshotVarianteImportador,
} from '../../../types/importador.types';

function valorVisible(valor: string | number | boolean | null | undefined): string {
  if (valor === null || valor === undefined || valor === '') return 'Sin valor';
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  return String(valor);
}

function valorAtributo(attribute: SnapshotAtributoSecundarioImportador): string {
  if (attribute.valor !== undefined && attribute.valor !== null) {
    return valorVisible(attribute.valor);
  }
  if (attribute.valorTexto !== null && attribute.valorTexto !== undefined) {
    return attribute.valorTexto;
  }
  if (attribute.valorNumero !== null && attribute.valorNumero !== undefined) {
    return attribute.valorNumero;
  }
  if (attribute.valorBooleano !== null && attribute.valorBooleano !== undefined) {
    return attribute.valorBooleano ? 'Sí' : 'No';
  }
  return 'Sin valor';
}

function valorVariante(variant: SnapshotVarianteImportador): string {
  if (variant.valor) return variant.valor;
  return 'Variante única automática (sin valor de atributo)';
}

function fechaSnapshot(iso: string | undefined): string {
  if (!iso) return 'sin fecha';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString('es-BO');
}

function Dato({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-gray-700 bg-gray-900 p-2.5">
      <p className="text-[11px] uppercase tracking-wide text-gray-400">{label}</p>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-100">{value}</p>
    </div>
  );
}

export default function EstadoProductoSnapshot({
  snapshot,
  role,
}: {
  snapshot: SnapshotProductoImportador;
  role: 'reference' | 'existing-copy';
}) {
  const atributos = snapshot.atributos ?? [];
  const variantes = snapshot.variantes ?? [];
  const presentaciones = snapshot.presentaciones ?? [];
  const listasPrecio = snapshot.listasPrecio ?? [];
  const imagenes = snapshot.imagenes ?? [];
  const listaNombrePorId = new Map(
    listasPrecio.map((lista) => [lista.idListaPrecio, lista.nombre]),
  );
  const esReferencia = role === 'reference';

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
      <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-gray-100">
              {esReferencia
                ? 'Estado actual del producto de referencia'
                : 'Estado actual del producto original'}
            </h3>
            <p className="mt-1 text-xs text-gray-400">
              Snapshot de solo lectura capturado {fechaSnapshot(snapshot.capturadoEn)}.
              {esReferencia
                ? ' Se usa como referencia para un producto nuevo; no se modifica.'
                : ' Es la base de esta copia editable; el producto original no se modifica.'}
            </p>
          </div>
          <Badge variant="info" size="sm">
            {esReferencia ? 'Referencia' : 'Producto original'}
          </Badge>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <Dato label="Producto" value={`#${snapshot.idProducto} · ${snapshot.nombre}`} />
          <Dato label="Slug" value={snapshot.slug} />
          <Dato label="Estado del producto" value={snapshot.estado} />
          <Dato
            label="Categoría"
            value={
              snapshot.categoria
                ? `${snapshot.categoria.nombre} (${snapshot.categoria.slug}, id ${snapshot.categoria.idCategoria}${snapshot.categoria.estado ? `, ${snapshot.categoria.estado}` : ''})`
                : 'Sin categoría'
            }
          />
          <Dato
            label="Atributo principal"
            value={
              snapshot.atributoPrincipal
                ? `${snapshot.atributoPrincipal.nombre} · ${snapshot.atributoPrincipal.tipo ?? 'tipo desconocido'}${snapshot.atributoPrincipal.unidad ? ` · ${snapshot.atributoPrincipal.unidad}` : ''}${snapshot.atributoPrincipal.tipoVisualizacion ? ` · visualización ${snapshot.atributoPrincipal.tipoVisualizacion}` : ''}${snapshot.atributoPrincipal.estado ? ` · ${snapshot.atributoPrincipal.estado}` : ''}`
                : 'Sin atributo principal (variante única automática)'
            }
          />
          <Dato
            label="Destacado / rating"
            value={`${snapshot.destacado ? 'Destacado' : 'No destacado'} · rating ${snapshot.rating ?? 'sin dato'}`}
          />
        </div>
      </section>

      <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
        <h3 className="text-sm font-semibold text-gray-100">Descripción y metadatos</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Dato label="Descripción corta" value={snapshot.descripcionCorta ?? 'Sin descripción corta'} />
          <Dato label="Descripción" value={snapshot.descripcion ?? 'Sin descripción'} />
          <Dato label="Meta título" value={snapshot.metaTitulo ?? 'Sin meta título'} />
          <Dato label="Meta descripción" value={snapshot.metaDescripcion ?? 'Sin meta descripción'} />
        </div>
      </section>

      <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-gray-100">Atributos secundarios</h3>
          <Badge variant="gray" size="sm">
            {atributos.length}
          </Badge>
        </div>
        {atributos.length === 0 ? (
          <p className="mt-2 text-sm text-gray-400">El producto no tiene atributos secundarios.</p>
        ) : (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {atributos.map((attribute) => (
              <div
                key={`${attribute.idAtributo}-${attribute.orden ?? 0}`}
                className="rounded-md border border-gray-700 bg-gray-900 p-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-gray-100">{attribute.nombre}</p>
                  <Badge variant={attribute.estado === 'Activo' ? 'success' : 'gray'} size="sm">
                    {attribute.estado ?? 'Sin estado'}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-gray-200">{valorAtributo(attribute)}</p>
                <p className="mt-1 text-[11px] text-gray-500">
                  {attribute.tipo ?? 'Tipo desconocido'}
                  {attribute.unidad ? ` · ${attribute.unidad}` : ''}
                  {attribute.orden !== undefined ? ` · orden ${attribute.orden}` : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-gray-100">Variantes</h3>
          <Badge variant="gray" size="sm">
            {variantes.length}
          </Badge>
        </div>
        {variantes.length === 0 ? (
          <p className="mt-2 text-sm text-gray-400">No hay variantes en el snapshot.</p>
        ) : (
          <div className="mt-3 grid gap-2 lg:grid-cols-2">
            {variantes.map((variant) => (
              <div
                key={variant.idVariante}
                className="rounded-md border border-gray-700 bg-gray-900 p-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-gray-100">{valorVariante(variant)}</p>
                  <Badge variant={variant.estado === 'Activo' ? 'success' : 'gray'} size="sm">
                    {variant.estado ?? 'Sin estado'}
                  </Badge>
                </div>
                <div className="mt-2 grid gap-1 text-xs text-gray-300 sm:grid-cols-2">
                  <p>SKU: {variant.sku || 'Sin SKU'}</p>
                  <p>Marca: {variant.marca ?? 'Sin marca'}</p>
                  <p>Código de barras: {variant.codigoBarras ?? 'Sin código'}</p>
                  <p>Peso: {variant.peso ?? 'Sin peso'}</p>
                  <p>
                    Stock: {variant.inventario ? variant.inventario.stockActual : 'Sin inventario'}
                    {variant.inventario ? ` (mín. ${variant.inventario.stockMinimo})` : ''}
                  </p>
                  <p>Imágenes: {variant.imagenes?.length ?? 0}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-gray-100">Presentaciones</h3>
          <Badge variant="gray" size="sm">
            {presentaciones.length}
          </Badge>
        </div>
        {presentaciones.length === 0 ? (
          <p className="mt-2 text-sm text-gray-400">No hay presentaciones en el snapshot.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {presentaciones.map((presentation) => (
              <div
                key={presentation.idPresentacion}
                className="rounded-md border border-gray-700 bg-gray-900 p-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-gray-100">{presentation.nombre}</p>
                  <div className="flex flex-wrap items-center gap-1">
                    {presentation.principal ? (
                      <Badge variant="success" size="sm">
                        Principal
                      </Badge>
                    ) : null}
                    <Badge
                      variant={presentation.estado === 'Activo' ? 'success' : 'gray'}
                      size="sm"
                    >
                      {presentation.estado ?? 'Sin estado'}
                    </Badge>
                  </div>
                </div>
                <p className="mt-1 text-xs text-gray-400">
                  Unidades de referencia: {presentation.unidadesReferencia ?? '?'} · mínimo{' '}
                  {presentation.minimo ?? '?'} · salto {presentation.salto ?? '?'} · orden{' '}
                  {presentation.orden ?? '?'}
                </p>
                {presentation.precios && presentation.precios.length > 0 ? (
                  <ul className="mt-2 space-y-1 text-xs text-gray-300">
                    {presentation.precios.map((price) => (
                      <li key={price.idPrecio}>
                        Lista{' '}
                        {listaNombrePorId.get(price.idListaPrecio) ??
                          `#${price.idListaPrecio}`}
                        : {price.precioComercial ?? price.precioUnitario} comercial
                        {price.precioComercial && price.precioUnitario !== price.precioComercial
                          ? ` (referencia ${price.precioUnitario} por unidad)`
                          : ''}
                        {price.estado ? ` (${price.estado})` : ''}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-gray-500">Sin precios en el snapshot.</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-gray-700 bg-gray-800 p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-gray-100">Datos preservados fuera del contrato</h3>
          <div className="flex flex-wrap gap-1">
            <Badge variant="gray" size="sm">
              Listas de precio: {listasPrecio.length}
            </Badge>
            <Badge variant="gray" size="sm">
              Imágenes: {imagenes.length}
            </Badge>
          </div>
        </div>
        <p className="mt-2 text-xs text-gray-400">
          Precios, stock, SKU, códigos de barras, peso, marcas, imágenes y metadatos se
          conservan aquí como referencia de solo lectura. No se editan en la propuesta ni se
          sobrescriben.
        </p>
        {listasPrecio.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-2 text-xs text-gray-300">
            {listasPrecio.map((lista) => (
              <li
                key={lista.idListaPrecio}
                className="rounded-full border border-gray-600 bg-gray-900 px-2 py-0.5"
              >
                {lista.nombre}
                {lista.principal ? ' (principal)' : ''}
              </li>
            ))}
          </ul>
        ) : null}
        {imagenes.length > 0 ? (
          <p className="mt-2 text-xs text-gray-400">
            {imagenes.length} imagen(es) de producto; principal:{' '}
            {imagenes.find((image) => image.principal)?.url ?? 'sin imagen principal'}
          </p>
        ) : null}
      </section>
    </div>
  );
}
