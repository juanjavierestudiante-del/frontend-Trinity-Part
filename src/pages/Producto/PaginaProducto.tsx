import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useProducto } from '../../hooks/useCatalogo';
import { useAgregarAlCarrito } from '../../hooks/useCarrito';
import { useAuthStore } from '../../store/auth.store';
import { useQueryClient } from '@tanstack/react-query';
import Toast from '../../components/ui/Toast/Toast';
import { mensajeErrorApi } from '../../utils/apiError';
import { precargarCheckout } from '../../utils/precargarCheckout';
import type {
  CategoriaProductoPublica,
  ImagenPublica,
  PresentacionProductoPublica,
  VarianteProductoPublica,
} from '../../types/catalogo.types';
import type { AgregarItemCarritoInput } from '../../types/carrito.types';
import StatusMessage from '../../components/ui/StatusMessage/StatusMessage';
import Card from '../../components/ui/Card/Card';
import Seo from '../../components/seo/Seo';
import ProductoGaleria from '../../components/producto/ProductoGaleria';
import BuyBox, { ResumenProducto } from '../../components/producto/BuyBox';
import BarraCompraMovil from '../../components/producto/BarraCompraMovil';
import CompartirProductoAdmin from '../../components/producto/CompartirProductoAdmin';
import {
  estaDisponible,
  maximoComprable,
  normalizarCantidad,
  obtenerListaEfectiva,
  obtenerPrecioPresentacion,
  obtenerPresentacionInicial,
  obtenerVarianteInicial,
  resolverImagenesGaleria,
} from '../../components/producto/seleccionProducto.utils';
import { featureCompraPublica } from '../../config/features';
import { calcularTotalLinea } from '../../utils/dinero';
import {
  calcularMaximoComercial,
  calcularPrecioComercial,
  calcularUnidadesSueltas,
  clasificarPresentacion,
} from '../../utils/presentacionVenta';

const ALTURA_BARRA_MOVIL = 88;

const ordenarImagenes = (imagenes: ImagenPublica[]): ImagenPublica[] =>
  [...imagenes].sort(
    (a, b) => Number(b.principal) - Number(a.principal) || a.orden - b.orden
  );

type EstadoCompra = 'idle' | 'agregado' | 'error';

interface AvisoCompra {
  tipo: 'success' | 'danger';
  texto: string;
  accion?: { etiqueta: string; onClick: () => void };
}

interface DetallesProps {
  variante: VarianteProductoPublica | null;
  presentacion: PresentacionProductoPublica | null;
  categoria: CategoriaProductoPublica;
  stock: number;
}

function DetallesProducto({ variante, presentacion, categoria, stock }: DetallesProps) {
  const tipo = presentacion ? clasificarPresentacion(presentacion) : 'UNIT';
  const stockComercial = presentacion
    ? calcularMaximoComercial(stock, presentacion)
    : stock;
  const unidadesSueltas = presentacion
    ? calcularUnidadesSueltas(stock, presentacion)
    : 0;

  return (
    <dl className="divide-y divide-glass/50 text-sm">
      {variante?.valor ? (
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-muted-strong">Color</dt>
          <dd className="text-right font-semibold text-ink">{variante.valor.valor}</dd>
        </div>
      ) : null}
      {presentacion ? (
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-muted-strong">Presentación</dt>
          <dd className="text-right font-semibold text-ink">
            {presentacion.nombre}
            {presentacion.unidadesReferencia > 1
              ? ` · ${presentacion.unidadesReferencia} unidades`
              : ''}
          </dd>
        </div>
      ) : null}
      <div className="flex justify-between gap-4 py-3">
        <dt className="text-muted-strong">Stock de este color</dt>
        <dd className="text-right font-semibold text-ink">
          {tipo === 'PACK'
            ? `${stockComercial} ${stockComercial === 1 ? 'pack' : 'packs'} (${unidadesSueltas} unidades sueltas)`
            : `${stock} unidades`}
        </dd>
      </div>
      {variante?.sku ? (
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-muted-strong">SKU</dt>
          <dd className="text-right font-semibold text-ink">{variante.sku}</dd>
        </div>
      ) : null}
      {categoria?.nombre ? (
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-muted-strong">Categoría</dt>
          <dd className="text-right font-semibold text-ink">{categoria.nombre}</dd>
        </div>
      ) : null}
    </dl>
  );
}

export default function PaginaProducto() {
  const { slug } = useParams<{ slug: string }>();
  const { data: producto, isLoading, isError } = useProducto(slug ?? '');
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const agregarMutation = useAgregarAlCarrito();
  const queryClient = useQueryClient();
  const [estadoCompra, setEstadoCompra] = useState<EstadoCompra>('idle');
  const [avisoCompra, setAvisoCompra] = useState<AvisoCompra | null>(null);
  const intentoCompra = useRef(0);
  const temporizadorEstado = useRef<number | null>(null);
  const temporizadorAviso = useRef<number | null>(null);
  const [idVarianteSeleccionada, setIdVarianteSeleccionada] = useState<number | null>(null);
  const [idPresentacionSeleccionada, setIdPresentacionSeleccionada] = useState<number | null>(null);
  const [cantidadEditada, setCantidadEditada] = useState<{ idPresentacion: number | null; cantidad: number }>({
    idPresentacion: null,
    cantidad: 1,
  });
  const [ctaMovilElemento, setCtaMovilElemento] = useState<HTMLDivElement | null>(null);
  const [opcionesMovilElemento, setOpcionesMovilElemento] = useState<HTMLDivElement | null>(null);
  const [mostrarBarraMovil, setMostrarBarraMovil] = useState(false);

  const limpiarAvisoCompra = () => {
    if (temporizadorEstado.current) {
      window.clearTimeout(temporizadorEstado.current);
      temporizadorEstado.current = null;
    }
    if (temporizadorAviso.current) {
      window.clearTimeout(temporizadorAviso.current);
      temporizadorAviso.current = null;
    }
    setEstadoCompra('idle');
    setAvisoCompra(null);
  };

  const marcarEstadoCompra = (estado: EstadoCompra) => {
    if (temporizadorEstado.current) {
      window.clearTimeout(temporizadorEstado.current);
      temporizadorEstado.current = null;
    }
    setEstadoCompra(estado);
    if (estado !== 'idle') {
      temporizadorEstado.current = window.setTimeout(() => {
        setEstadoCompra('idle');
        temporizadorEstado.current = null;
      }, 2400);
    }
  };

  const mostrarAvisoCompra = (aviso: AvisoCompra) => {
    if (temporizadorAviso.current) {
      window.clearTimeout(temporizadorAviso.current);
      temporizadorAviso.current = null;
    }
    setAvisoCompra(aviso);
    temporizadorAviso.current = window.setTimeout(() => {
      setAvisoCompra(null);
      temporizadorAviso.current = null;
    }, 6000);
  };

  const varianteSeleccionada = useMemo(() => {
    if (!producto) return null;
    return (
      producto.variantes.find((variante) => variante.idVariante === idVarianteSeleccionada) ??
      obtenerVarianteInicial(producto.variantes)
    );
  }, [producto, idVarianteSeleccionada]);

  const listaEfectiva = useMemo(
    () =>
      producto
        ? obtenerListaEfectiva(varianteSeleccionada, producto.listasPrecio)
        : null,
    [producto, varianteSeleccionada]
  );

  const presentacionSeleccionada = useMemo(() => {
    if (!producto) return null;
    const elegida = producto.presentaciones.find(
      (presentacion) => presentacion.idPresentacion === idPresentacionSeleccionada
    );
    if (elegida && estaDisponible(obtenerPrecioPresentacion(listaEfectiva, elegida.idPresentacion))) {
      return elegida;
    }
    return obtenerPresentacionInicial(producto.presentaciones, listaEfectiva);
  }, [producto, idPresentacionSeleccionada, listaEfectiva]);

  const precioSeleccionado = useMemo(
    () =>
      obtenerPrecioPresentacion(
        listaEfectiva,
        presentacionSeleccionada?.idPresentacion ?? null
      ),
    [listaEfectiva, presentacionSeleccionada]
  );

  const imagenes = useMemo(() => {
    if (!producto) return [];
    return ordenarImagenes(
      resolverImagenesGaleria(
        producto.imagenes,
        varianteSeleccionada,
        idVarianteSeleccionada !== null
      )
    );
  }, [producto, varianteSeleccionada, idVarianteSeleccionada]);

  const cantidadSolicitada =
    cantidadEditada.idPresentacion === presentacionSeleccionada?.idPresentacion
      ? cantidadEditada.cantidad
      : presentacionSeleccionada?.minimo ?? 1;

  useEffect(() => {
    const elemento = ctaMovilElemento;
    if (!elemento || !('IntersectionObserver' in window)) return undefined;
    const consultaMovil = window.matchMedia('(max-width: 767px)');
    const actualizar = () => {
      const posicion = elemento.getBoundingClientRect();
      const visibleSobreBarra =
        posicion.height > 0 &&
        posicion.top >= 0 &&
        posicion.bottom <= window.innerHeight - ALTURA_BARRA_MOVIL;
      setMostrarBarraMovil(consultaMovil.matches && !visibleSobreBarra);
    };
    const observador = new IntersectionObserver(actualizar);
    observador.observe(elemento);
    window.addEventListener('scroll', actualizar, { passive: true });
    window.addEventListener('resize', actualizar);
    consultaMovil.addEventListener('change', actualizar);
    const primerChequeo = window.requestAnimationFrame(actualizar);
    return () => {
      observador.disconnect();
      window.removeEventListener('scroll', actualizar);
      window.removeEventListener('resize', actualizar);
      consultaMovil.removeEventListener('change', actualizar);
      window.cancelAnimationFrame(primerChequeo);
    };
  }, [ctaMovilElemento]);

  useEffect(
    () => () => {
      if (temporizadorEstado.current) window.clearTimeout(temporizadorEstado.current);
      if (temporizadorAviso.current) window.clearTimeout(temporizadorAviso.current);
    },
    []
  );

  useEffect(() => {
    if (!mostrarBarraMovil) return undefined;
    document.body.style.paddingBottom = `calc(${ALTURA_BARRA_MOVIL}px + env(safe-area-inset-bottom))`;
    return () => {
      document.body.style.paddingBottom = '';
    };
  }, [mostrarBarraMovil]);

  if (isLoading) {
    return (
      <div className="min-h-screen px-4 py-16">
        <StatusMessage status="loading" message="Cargando producto..." className="mx-auto max-w-3xl" />
      </div>
    );
  }

  if (isError || !producto) {
    return (
      <div className="min-h-screen px-4 py-16">
        <StatusMessage status="error" message="Producto no encontrado." className="mx-auto max-w-3xl" />
      </div>
    );
  }

  const stock = varianteSeleccionada?.stockActual ?? 0;
  const maximoValido = maximoComprable(stock, presentacionSeleccionada?.salto ?? 1);
  const cantidadEfectiva = presentacionSeleccionada
    ? normalizarCantidad(
        cantidadSolicitada,
        presentacionSeleccionada.minimo,
        presentacionSeleccionada.salto,
        maximoValido
      )
    : 0;
  const totalLinea =
    estaDisponible(precioSeleccionado) &&
    (precioSeleccionado?.precioComercial ?? precioSeleccionado?.precioUnitario)
      ? calcularTotalLinea(
          precioSeleccionado?.precioComercial ?? precioSeleccionado?.precioUnitario,
          cantidadEfectiva,
          presentacionSeleccionada,
        )
      : null;

  const motivoCompra = !varianteSeleccionada
    ? 'Elige un color'
    : stock === 0
      ? 'Agotado'
      : !estaDisponible(precioSeleccionado)
        ? 'No disponible para este color'
        : !presentacionSeleccionada
          ? 'Elige una presentación'
          : maximoValido < presentacionSeleccionada.minimo
            ? 'Stock insuficiente para esta presentación'
            : '';
  const etiquetaCompra =
    motivoCompra ||
    (estadoCompra === 'agregado'
      ? 'Agregado al carrito'
      : estadoCompra === 'error'
        ? 'No se agregó'
        : featureCompraPublica
          ? 'Agregar al carrito'
          : 'Compra disponible próximamente');
  const compraDeshabilitada = !featureCompraPublica || Boolean(motivoCompra);
  const requiereOpcion =
    motivoCompra === 'Elige un color' || motivoCompra === 'Elige una presentación';
  const irAOpciones = () =>
    opcionesMovilElemento?.scrollIntoView({ behavior: 'smooth', block: 'center' });

  const imagenPrincipal = imagenes.find((imagen) => imagen.principal)?.url ?? imagenes[0]?.url;
  const disponibleParaCompra =
    stock > 0 &&
    maximoValido >= (presentacionSeleccionada?.minimo ?? 1) &&
    estaDisponible(precioSeleccionado);
  const precioOferta =
    presentacionSeleccionada &&
    precioSeleccionado?.disponible &&
    (precioSeleccionado.precioComercial ?? precioSeleccionado.precioUnitario)
      ? precioSeleccionado.precioComercial ??
        (precioSeleccionado.precioUnitario
          ? calcularPrecioComercial(
              precioSeleccionado.precioUnitario,
              presentacionSeleccionada,
            )
          : null)
      : null;
  const jsonLdProduct = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: producto.nombre,
    description: producto.descripcion ?? producto.descripcionCorta ?? undefined,
    image: imagenPrincipal,
    sku: varianteSeleccionada?.sku,
    ...(precioOferta !== null
      ? {
          offers: {
            '@type': 'Offer',
            price: precioOferta.toString(),
            priceCurrency: 'BOB',
            availability: disponibleParaCompra
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
          },
        }
      : {}),
  };

  const seleccionarVariante = (variante: VarianteProductoPublica) => {
    setIdVarianteSeleccionada(variante.idVariante);
    limpiarAvisoCompra();
  };
  const seleccionarPresentacion = (presentacion: PresentacionProductoPublica) => {
    setIdPresentacionSeleccionada(presentacion.idPresentacion);
    limpiarAvisoCompra();
  };
  const cambiarCantidad = (cantidad: number) => {
    setCantidadEditada({
      idPresentacion: presentacionSeleccionada?.idPresentacion ?? null,
      cantidad,
    });
    limpiarAvisoCompra();
  };

  const validarCompra = () => {
    if (compraDeshabilitada) return false;
    if (!user) {
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return false;
    }
    if (user.rol !== 'CLIENTE') {
      mostrarAvisoCompra({ tipo: 'danger', texto: 'El carrito es exclusivo para clientes.' });
      return false;
    }
    return Boolean(varianteSeleccionada && presentacionSeleccionada);
  };

  const ejecutarAgregar = (
    input: AgregarItemCarritoInput,
    nombrePresentacion: string,
    alConfirmar?: () => void
  ) => {
    const intento = ++intentoCompra.current;
    marcarEstadoCompra('agregado');
    mostrarAvisoCompra({
      tipo: 'success',
      texto: `${nombrePresentacion} agregada al carrito.`,
    });
    agregarMutation.mutate(input, {
      onSuccess: () => {
        if (intento !== intentoCompra.current) return;
        mostrarAvisoCompra({
          tipo: 'success',
          texto: `${nombrePresentacion} agregada al carrito.`,
          accion: { etiqueta: 'Ver carrito', onClick: () => navigate('/carrito') },
        });
        alConfirmar?.();
      },
      onError: (error) => {
        if (intento !== intentoCompra.current) return;
        marcarEstadoCompra('error');
        mostrarAvisoCompra({
          tipo: 'danger',
          texto: mensajeErrorApi(error, 'No se pudo agregar al carrito.'),
          accion: {
            etiqueta: 'Reintentar',
            onClick: () => ejecutarAgregar(input, nombrePresentacion, alConfirmar),
          },
        });
      },
    });
  };

  const agregarAlCarrito = () => {
    if (!validarCompra() || !varianteSeleccionada || !presentacionSeleccionada) return;
    ejecutarAgregar(
      {
        idVariante: varianteSeleccionada.idVariante,
        idPresentacion: presentacionSeleccionada.idPresentacion,
        cantidad: cantidadEfectiva,
      },
      presentacionSeleccionada.nombre
    );
  };

  const comprarAhora = () => {
    if (!validarCompra() || !varianteSeleccionada || !presentacionSeleccionada) return;
    precargarCheckout(queryClient);
    ejecutarAgregar(
      {
        idVariante: varianteSeleccionada.idVariante,
        idPresentacion: presentacionSeleccionada.idPresentacion,
        cantidad: cantidadEfectiva,
      },
      presentacionSeleccionada.nombre,
      () => navigate('/checkout')
    );
  };

  return (
    <div className="min-h-screen px-3 py-3 sm:px-4 sm:py-10">
      <Seo
        title={`${producto.nombre} | Trinity Party & Events`}
        description={producto.descripcionCorta ?? producto.descripcion ?? undefined}
        jsonLd={jsonLdProduct}
      />
      <div className="mx-auto max-w-7xl">
        <div className="grid items-start gap-2 md:gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(22rem,0.98fr)] lg:gap-x-10 lg:gap-y-10">
          <ProductoGaleria
            key={imagenes.map((imagen) => `${imagen.idImagen}:${imagen.url}`).join('|')}
            imagenes={imagenes}
            nombre={producto.nombre}
          />
          <div className="lg:hidden">
            <Card variant="highlight" accent="brand" padding="none" className="p-3 md:p-4">
              <ResumenProducto
                producto={producto}
                variante={varianteSeleccionada}
                presentacion={presentacionSeleccionada}
                precio={precioSeleccionado}
                cantidad={cantidadEfectiva}
                compacto
              />
            </Card>
          </div>
          <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:sticky lg:top-24 lg:self-start">
            <BuyBox
              producto={producto}
              variante={varianteSeleccionada}
              lista={listaEfectiva}
              presentacion={presentacionSeleccionada}
              precio={precioSeleccionado}
              cantidad={cantidadEfectiva}
              stock={stock}
              maximo={maximoValido}
              etiquetaCompra={etiquetaCompra}
              estadoCompra={estadoCompra}
              compraDeshabilitada={compraDeshabilitada}
              motivoCompra={motivoCompra}
              onSeleccionarVariante={seleccionarVariante}
              onSeleccionarPresentacion={seleccionarPresentacion}
              onCantidadChange={cambiarCantidad}
              onComprar={agregarAlCarrito}
              onComprarAhora={comprarAhora}
              ctaMovilRef={setCtaMovilElemento}
              opcionesMovilRef={setOpcionesMovilElemento}
            />
          </aside>
          <div className="hidden space-y-6 lg:col-start-1 lg:row-start-2 lg:block">
            <Card variant="subtle" padding="lg">
              <h2 className="text-2xl font-bold text-ink">Descripción</h2>
              <p className="mt-4 whitespace-pre-line leading-relaxed text-muted-strong">
                {producto.descripcion || producto.descripcionCorta || 'Sin descripción adicional.'}
              </p>
            </Card>
            <Card variant="subtle" padding="lg">
              <h2 className="text-2xl font-bold text-ink">Detalles del producto</h2>
              <div className="mt-4">
                <DetallesProducto
                  variante={varianteSeleccionada}
                  presentacion={presentacionSeleccionada}
                  categoria={producto.categoria}
                  stock={stock}
                />
              </div>
            </Card>
          </div>
          <div className="divide-y divide-glass/50 lg:hidden">
            <details className="group">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm font-bold text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset">
                <span>Descripción</span>
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="whitespace-pre-line pb-4 text-sm leading-relaxed text-muted-strong">
                {producto.descripcion || producto.descripcionCorta || 'Sin descripción adicional.'}
              </p>
            </details>
            <details className="group">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm font-bold text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset">
                <span>Detalles del producto</span>
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="pb-3">
                <DetallesProducto
                  variante={varianteSeleccionada}
                  presentacion={presentacionSeleccionada}
                  categoria={producto.categoria}
                  stock={stock}
                />
              </div>
            </details>
          </div>
        </div>
      </div>
      {mostrarBarraMovil ? (
        <BarraCompraMovil
          total={totalLinea}
          etiqueta={etiquetaCompra}
          motivo={motivoCompra}
          deshabilitado={compraDeshabilitada && !requiereOpcion}
          estadoCompra={estadoCompra}
          requiereOpcion={requiereOpcion}
          onComprar={agregarAlCarrito}
          onElegirOpciones={irAOpciones}
        />
      ) : null}
      {avisoCompra ? (
        <Toast
          type={avisoCompra.tipo}
          onDismiss={() => {
            if (temporizadorAviso.current) {
              window.clearTimeout(temporizadorAviso.current);
              temporizadorAviso.current = null;
            }
            setAvisoCompra(null);
          }}
          actionLabel={avisoCompra.accion?.etiqueta}
          onAction={avisoCompra.accion?.onClick}
        >
          {avisoCompra.texto}
        </Toast>
      ) : null}
      <CompartirProductoAdmin
        producto={producto}
        varianteSeleccionada={varianteSeleccionada}
        presentacionSeleccionada={presentacionSeleccionada}
        imagenesActuales={imagenes}
      />
    </div>
  );
}
