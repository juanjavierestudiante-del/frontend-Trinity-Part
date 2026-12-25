import { useEffect, useState } from 'react';
import { Check, ChevronDown, CircleAlert, ShoppingCart, Zap } from 'lucide-react';
import type {
  ListaPrecioProductoPublica,
  PrecioPresentacionPublica,
  PresentacionProductoPublica,
  ProductoPublicoDetalle,
  VarianteProductoPublica,
} from '../../types/catalogo.types';
import Button from '../ui/Button/Button';
import Card from '../ui/Card/Card';
import {
  calcularMaximoComercial,
  calcularUnidadesSueltas,
  clasificarPresentacion,
} from '../../utils/presentacionVenta';
import PrecioLineaDisplay from './PrecioLineaDisplay';
import SelectorCantidad from './SelectorCantidad';
import SelectorColor from './SelectorColor';
import SelectorPresentacion from './SelectorPresentacion';

interface ResumenProductoProps {
  producto: ProductoPublicoDetalle;
  variante: VarianteProductoPublica | null;
  presentacion: PresentacionProductoPublica | null;
  precio: PrecioPresentacionPublica | null;
  cantidad: number;
  compacto?: boolean;
  mostrarTitulo?: boolean;
}

export function ResumenProducto({
  producto,
  variante,
  presentacion,
  precio,
  cantidad,
  compacto = false,
  mostrarTitulo = true,
}: ResumenProductoProps) {
  return (
    <div className={compacto ? 'flex flex-col gap-2 md:gap-3' : 'space-y-3'}>
      {mostrarTitulo ? (
        <div>
          <p className="mb-2 hidden text-xs font-bold uppercase tracking-[0.22em] text-primary-dark lg:block">
            Producto
          </p>
          <h1 className={`font-black leading-tight text-ink ${compacto ? 'text-lg sm:text-2xl' : 'text-2xl sm:text-4xl'}`}>
            {producto.nombre}
          </h1>
          {!compacto && producto.descripcionCorta ? (
            <p className="mt-2 text-sm leading-relaxed text-muted-strong sm:mt-3 sm:text-base">
              {producto.descripcionCorta}
            </p>
          ) : null}
        </div>
      ) : null}
      {!compacto ? (
        <p className="text-sm font-medium text-ink">
          {variante?.valor ? `Color: ${variante.valor.valor}` : 'Presentación única'}
          {presentacion ? ` · ${presentacion.nombre}` : ''}
        </p>
      ) : null}
      <PrecioLineaDisplay
        precio={precio}
        presentacion={presentacion}
        cantidad={cantidad}
        compacto={compacto}
      />
    </div>
  );
}

interface BuyBoxProps {
  producto: ProductoPublicoDetalle;
  variante: VarianteProductoPublica | null;
  lista: ListaPrecioProductoPublica | null;
  presentacion: PresentacionProductoPublica | null;
  precio: PrecioPresentacionPublica | null;
  cantidad: number;
  stock: number;
  maximo: number;
  etiquetaCompra: string;
  estadoCompra?: 'idle' | 'agregado' | 'error';
  compraDeshabilitada: boolean;
  motivoCompra: string;
  onSeleccionarVariante: (variante: VarianteProductoPublica) => void;
  onSeleccionarPresentacion: (presentacion: PresentacionProductoPublica) => void;
  onCantidadChange: (cantidad: number) => void;
  onComprar: () => void;
  onComprarAhora: () => void;
  ctaMovilRef: (elemento: HTMLDivElement | null) => void;
  opcionesMovilRef: (elemento: HTMLDivElement | null) => void;
}

export default function BuyBox({
  producto,
  variante,
  lista,
  presentacion,
  precio,
  cantidad,
  stock,
  maximo,
  etiquetaCompra,
  estadoCompra = 'idle',
  compraDeshabilitada,
  motivoCompra,
  onSeleccionarVariante,
  onSeleccionarPresentacion,
  onCantidadChange,
  onComprar,
  onComprarAhora,
  ctaMovilRef,
  opcionesMovilRef,
}: BuyBoxProps) {
  const [esTelefono, setEsTelefono] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  const tipoPresentacion = presentacion
    ? clasificarPresentacion(presentacion)
    : 'UNIT';
  const stockComercial = presentacion
    ? calcularMaximoComercial(stock, presentacion)
    : stock;
  const unidadesSueltas = presentacion
    ? calcularUnidadesSueltas(stock, presentacion)
    : 0;
  const maximoComercial = presentacion
    ? calcularMaximoComercial(maximo, presentacion)
    : maximo;

  useEffect(() => {
    const consulta = window.matchMedia('(max-width: 767px)');
    const actualizar = () => setEsTelefono(consulta.matches);
    consulta.addEventListener('change', actualizar);
    return () => consulta.removeEventListener('change', actualizar);
  }, []);

  const opciones = (
    <div className={esTelefono ? 'space-y-2.5' : 'space-y-4'}>
      <SelectorColor
        variantes={producto.variantes}
        seleccionada={variante}
        onSeleccionar={onSeleccionarVariante}
        minimoRequerido={presentacion?.minimo ?? 1}
        enFila={esTelefono}
      />
      <SelectorPresentacion
        presentaciones={producto.presentaciones}
        seleccionada={presentacion}
        lista={lista}
        onSeleccionar={onSeleccionarPresentacion}
        compacta={esTelefono}
      />
      <SelectorCantidad
        cantidad={cantidad}
        minimo={presentacion?.minimo ?? 1}
        salto={presentacion?.salto ?? 1}
        maximo={maximo}
        presentacion={presentacion ?? undefined}
        onChange={onCantidadChange}
        disabled={!precio?.disponible}
      />
      <div className="space-y-0.5 text-xs text-muted-strong">
        {!esTelefono ? (
          <>
            <p>
              {tipoPresentacion === 'PACK' && presentacion
                ? `Stock de este color: ${stockComercial} ${
                    stockComercial === 1 ? 'pack' : 'packs'
                  } (${unidadesSueltas} unidades sueltas)`
                : `Stock de este color: ${stock} unidades`}
            </p>
            <p>
              {tipoPresentacion === 'PACK'
                ? `Máximo comprable: ${maximoComercial} ${
                    maximoComercial === 1 ? 'pack' : 'packs'
                  }`
                : `Máximo comprable: ${maximo} unidades`}
            </p>
          </>
        ) : null}
        {lista && !esTelefono ? <p>Lista de precios: {lista.nombre}</p> : null}
      </div>
    </div>
  );

  const IconoCompra =
    estadoCompra === 'agregado' ? Check : estadoCompra === 'error' ? CircleAlert : ShoppingCart;
  const varianteCompra =
    estadoCompra === 'agregado' ? 'success' : estadoCompra === 'error' ? 'danger' : 'primary';

  const cta = (
    <div ref={ctaMovilRef} className="space-y-1.5">
      <Button
        variant={varianteCompra}
        size="lg"
        className="!h-auto min-h-12 w-full !whitespace-normal py-2 leading-tight shadow-brand-lg"
        disabled={compraDeshabilitada}
        onClick={onComprar}
        icon={IconoCompra}
      >
        {etiquetaCompra}
      </Button>
      {!compraDeshabilitada ? (
        <Button
          variant="glass"
          size="lg"
          className="w-full border-primary/30 text-primary-dark hover:bg-glass/35"
          onClick={onComprarAhora}
          icon={Zap}
        >
          Comprar ahora
        </Button>
      ) : null}
      {!motivoCompra && compraDeshabilitada ? (
        <p className="text-center text-xs text-muted-strong">Estamos preparando la compra en línea.</p>
      ) : null}
    </div>
  );

  return (
    <Card variant="highlight" accent="brand" padding="sm" className="overflow-hidden sm:p-4">
      <div className="hidden space-y-4 lg:block">
        <ResumenProducto
          producto={producto}
          variante={variante}
          presentacion={presentacion}
          precio={precio}
          cantidad={cantidad}
        />
        <div className="space-y-4 border-t border-glass/50 pt-4">{opciones}</div>
        {cta}
      </div>

      <div className="lg:hidden">
        {esTelefono ? (
          <div className="space-y-3">
            <div ref={opcionesMovilRef}>{opciones}</div>
            {cta}
          </div>
        ) : (
          <div className="space-y-3">
            <details className="group border-y border-glass/50" data-mobile-options>
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm font-bold text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset">
                <span className="min-w-0 truncate">
                  Opciones
                  {variante?.valor ? ` · ${variante.valor.valor}` : ''}
                  {presentacion ? ` · ${presentacion.nombre}` : ''}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="pb-4">{opciones}</div>
            </details>
            {cta}
          </div>
        )}
      </div>
    </Card>
  );
}
