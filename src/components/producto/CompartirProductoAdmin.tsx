import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Copy, Download, Share2 } from 'lucide-react';
import type {
  ImagenPublica,
  PresentacionProductoPublica,
  ProductoPublicoDetalle,
  VarianteProductoPublica,
} from '../../types/catalogo.types';
import { useAuthStore } from '../../store/auth.store';
import {
  construirDatosProducto,
  construirDatosVariante,
  construirPaginasColores,
  construirTextoColores,
  construirTextoCompartir,
  nombreArchivoCompartir,
  nombreArchivoLaminaColores,
  puedeCompartirProducto,
  type OpcionCompartir,
} from '../../utils/compartirProducto';
import {
  ALTO_IMAGEN_COMPARTIR,
  ANCHO_IMAGEN_COMPARTIR,
  renderizarImagenCompartir,
} from '../../utils/dibujarCompartirProducto';
import { renderizarLaminaColores } from '../../utils/dibujarCompartirColores';
import Button from '../ui/Button/Button';
import Modal from '../ui/Modal/Modal';

interface Props {
  producto: ProductoPublicoDetalle;
  varianteSeleccionada: VarianteProductoPublica | null;
  presentacionSeleccionada: PresentacionProductoPublica | null;
  imagenesActuales: ImagenPublica[];
}

interface EstadoPreview {
  modo: OpcionCompartir | null;
  pagina: number | null;
  fase: 'inactivo' | 'generando' | 'listo' | 'error';
}

const MENSAJE_SIN_IMAGEN = 'Esta opción no tiene una imagen disponible para generar el PNG.';
const MENSAJE_ERROR_PREVIEW =
  'No se pudo generar la vista previa. Revisa la conexión e inténtalo de nuevo.';

const claseOpcion = (activa: boolean): string =>
  `min-h-11 rounded-xl border px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
    activa
      ? 'border-primary bg-primary text-white shadow-brand'
      : 'border-primary/20 bg-glass/60 text-primary-dark hover:bg-white'
  }`;

async function copiarTextoAlPortapapeles(texto: string): Promise<void> {
  let copiado = false;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(texto);
      copiado = true;
    } catch {
      copiado = false;
    }
  }
  if (copiado) return;

  const area = document.createElement('textarea');
  area.value = texto;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  const resultado = document.execCommand('copy');
  area.remove();
  if (!resultado) throw new Error('No se pudo copiar el texto.');
}

function canvasAPngBlob(canvas: HTMLCanvasElement | null): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!canvas) {
      reject(new Error('No hay una vista previa disponible.'));
      return;
    }
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('No se pudo exportar la imagen.'));
    }, 'image/png');
  });
}

function iniciarDescarga(blob: Blob, nombreArchivo: string): void {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const esperar = (milisegundos: number): Promise<void> =>
  new Promise((resolve) => window.setTimeout(resolve, milisegundos));

function CompartirProductoAdminPanel({
  producto,
  varianteSeleccionada,
  presentacionSeleccionada,
  imagenesActuales,
}: Props) {
  const [abierto, setAbierto] = useState(false);
  const [modo, setModo] = useState<OpcionCompartir>('producto');
  const [paginaColor, setPaginaColor] = useState(1);
  const [preview, setPreview] = useState<EstadoPreview>({
    modo: null,
    pagina: null,
    fase: 'inactivo',
  });
  const [mensajePreview, setMensajePreview] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const solicitudRef = useRef(0);
  const puedeCopiarImagen =
    typeof ClipboardItem !== 'undefined' && typeof navigator.clipboard?.write === 'function';

  const datosProducto = useMemo(() => construirDatosProducto(producto), [producto]);
  const imagenVariante = useMemo(
    () => imagenesActuales.find((imagen) => Boolean(imagen.url))?.url ?? null,
    [imagenesActuales],
  );
  const datosVariante = useMemo(
    () =>
      construirDatosVariante(
        producto,
        varianteSeleccionada,
        presentacionSeleccionada,
        imagenVariante,
      ),
    [producto, varianteSeleccionada, presentacionSeleccionada, imagenVariante],
  );
  const paginasColores = useMemo(() => construirPaginasColores(producto), [producto]);
  const laminaColor = useMemo(() => {
    if (paginasColores.length === 0) return null;
    const indice = Math.min(Math.max(paginaColor, 1), paginasColores.length) - 1;
    return paginasColores[indice];
  }, [paginasColores, paginaColor]);
  const datos = modo === 'producto' ? datosProducto : modo === 'variante' ? datosVariante : null;
  const sinObjetivo = modo === 'colores' ? !laminaColor : !datos;
  const previewLista =
    modo === 'colores'
      ? Boolean(
          laminaColor &&
            preview.modo === 'colores' &&
            preview.pagina === laminaColor.numeroPagina &&
            preview.fase === 'listo',
        )
      : Boolean(
          datos &&
            preview.modo === datos.modo &&
            preview.pagina === null &&
            preview.fase === 'listo',
        );

  useEffect(() => {
    if (!abierto) return undefined;

    const canvasVisible = canvasRef.current;
    if (!canvasVisible || sinObjetivo) return undefined;

    const canvasTrabajo = document.createElement('canvas');
    let modoObjetivo: OpcionCompartir;
    let paginaObjetivo: number | null;
    let iniciarRender: () => Promise<void>;

    if (modo === 'colores') {
      if (!laminaColor) return undefined;
      modoObjetivo = 'colores';
      paginaObjetivo = laminaColor.numeroPagina;
      iniciarRender = () => renderizarLaminaColores(canvasTrabajo, laminaColor);
    } else {
      if (!datos) return undefined;
      modoObjetivo = datos.modo;
      paginaObjetivo = null;
      iniciarRender = () => renderizarImagenCompartir(canvasTrabajo, datos);
    }

    const solicitud = ++solicitudRef.current;

    const ejecutar = async () => {
      await Promise.resolve();
      if (solicitud !== solicitudRef.current) return;

      setPreview({ modo: modoObjetivo, pagina: paginaObjetivo, fase: 'generando' });
      setMensajePreview(null);
      setAviso(null);
      setErrorAccion(null);

      try {
        await iniciarRender();
        if (solicitud !== solicitudRef.current) return;
        const lienzoVisible = canvasRef.current;
        const contextoVisible = lienzoVisible?.getContext('2d');
        if (!lienzoVisible || !contextoVisible) {
          setPreview({ modo: modoObjetivo, pagina: paginaObjetivo, fase: 'error' });
          setMensajePreview(MENSAJE_ERROR_PREVIEW);
          return;
        }
        contextoVisible.clearRect(0, 0, ANCHO_IMAGEN_COMPARTIR, ALTO_IMAGEN_COMPARTIR);
        contextoVisible.drawImage(canvasTrabajo, 0, 0);
        setPreview({ modo: modoObjetivo, pagina: paginaObjetivo, fase: 'listo' });
      } catch {
        if (solicitud !== solicitudRef.current) return;
        setPreview({ modo: modoObjetivo, pagina: paginaObjetivo, fase: 'error' });
        setMensajePreview(MENSAJE_ERROR_PREVIEW);
      }
    };

    void ejecutar();

    return () => {
      solicitudRef.current += 1;
    };
  }, [abierto, modo, datos, laminaColor, sinObjetivo]);

  const abrir = () => {
    setModo('producto');
    setPaginaColor(1);
    setMensajePreview(null);
    setAviso(null);
    setErrorAccion(null);
    setAbierto(true);
  };

  const cerrar = useCallback(() => setAbierto(false), []);

  const cambiarModo = (siguiente: OpcionCompartir) => {
    setModo(siguiente);
    if (siguiente === 'colores') setPaginaColor(1);
    setAviso(null);
    setErrorAccion(null);
  };

  const cambiarPaginaColor = (delta: number) => {
    if (!laminaColor) return;
    const destino = Math.min(
      Math.max(laminaColor.numeroPagina + delta, 1),
      paginasColores.length,
    );
    if (destino === laminaColor.numeroPagina) return;
    setPaginaColor(destino);
    setAviso(null);
    setErrorAccion(null);
  };

  const descargarImagenActual = async () => {
    if (!previewLista) return;
    let nombreArchivo: string | null = null;
    if (modo === 'colores' && laminaColor) {
      nombreArchivo = nombreArchivoLaminaColores(laminaColor);
    } else if (datos) {
      nombreArchivo = nombreArchivoCompartir(datos);
    }
    if (!nombreArchivo) return;

    setAviso(null);
    setErrorAccion(null);
    try {
      const blob = await canvasAPngBlob(canvasRef.current);
      iniciarDescarga(blob, nombreArchivo);
      setAviso('Imagen descargada.');
    } catch {
      setErrorAccion('No se pudo descargar la imagen. Inténtalo de nuevo.');
    }
  };

  const descargarTodasLasLaminas = async () => {
    if (!previewLista || paginasColores.length === 0) return;
    setAviso(null);
    setErrorAccion(null);
    try {
      for (let indice = 0; indice < paginasColores.length; indice += 1) {
        const pagina = paginasColores[indice];
        if (indice > 0) await esperar(250);
        const canvasTrabajo = document.createElement('canvas');
        await renderizarLaminaColores(canvasTrabajo, pagina);
        const blob = await canvasAPngBlob(canvasTrabajo);
        iniciarDescarga(blob, nombreArchivoLaminaColores(pagina));
      }
      setAviso(
        paginasColores.length > 1
          ? `${paginasColores.length} láminas descargadas.`
          : 'Imagen descargada.',
      );
    } catch {
      setErrorAccion('No se pudieron descargar todas las láminas. Inténtalo de nuevo.');
    }
  };

  const copiarImagen = async () => {
    if (!previewLista) return;
    setAviso(null);
    setErrorAccion(null);
    if (!puedeCopiarImagen) {
      setErrorAccion('Este navegador no permite copiar imágenes. Usa “Descargar imagen”.');
      return;
    }
    try {
      const blob = await canvasAPngBlob(canvasRef.current);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setAviso('Imagen copiada.');
    } catch {
      setErrorAccion('No se pudo copiar la imagen. Usa “Descargar imagen”.');
    }
  };

  const copiarDatos = async () => {
    let texto: string;
    if (modo === 'colores') {
      if (paginasColores.length === 0) return;
      const urlProducto = `${window.location.origin}/productos/${paginasColores[0].slug}`;
      texto = construirTextoColores(paginasColores, urlProducto);
    } else {
      if (!datos) return;
      const urlProducto = `${window.location.origin}/productos/${datos.slug}`;
      texto = construirTextoCompartir(datos, urlProducto);
    }

    setAviso(null);
    setErrorAccion(null);
    try {
      await copiarTextoAlPortapapeles(texto);
      setAviso('Datos copiados.');
    } catch {
      setErrorAccion('No se pudieron copiar los datos. Inténtalo de nuevo.');
    }
  };

  const accionDeshabilitada = !previewLista;
  const descargaMultiple = modo === 'colores' && paginasColores.length > 1;
  const etiquetaDescargaPrincipal = descargaMultiple
    ? `Descargar todas (${paginasColores.length} PNG)`
    : 'Descargar imagen';

  return (
    <>
      <div className="fixed bottom-[calc(7rem+env(safe-area-inset-bottom))] right-4 z-30 md:bottom-6 md:right-6">
        <button
          type="button"
          onClick={abrir}
          className="inline-flex min-h-11 touch-manipulation items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-white shadow-brand-lg transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Share2 className="h-5 w-5" aria-hidden="true" />
          Compartir producto
        </button>
      </div>

      <Modal isOpen={abierto} onClose={cerrar} title="Compartir producto" footer={null}>
        <div className="grid gap-5 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
          <div className="mx-auto w-full max-w-[20rem]">
            <div className="relative overflow-hidden rounded-2xl border border-glass/70 bg-glass/60 shadow-brand">
              <canvas
                ref={canvasRef}
                width={ANCHO_IMAGEN_COMPARTIR}
                height={ALTO_IMAGEN_COMPARTIR}
                role="img"
                aria-label={
                  modo === 'colores' && laminaColor
                    ? `Vista previa de la lámina de colores ${laminaColor.numeroPagina} de ${laminaColor.totalPaginas}`
                    : datos
                      ? `Vista previa para enviar ${modo === 'producto' ? 'el producto' : 'la variante actual'}`
                      : 'Vista previa no disponible'
                }
                data-modo={sinObjetivo ? '' : preview.modo ?? ''}
                data-pagina={sinObjetivo ? '' : preview.pagina ?? ''}
                data-estado={sinObjetivo ? 'error' : preview.fase}
                className="block h-auto w-full"
              />
              {!previewLista ? (
                <div className="absolute inset-0 flex items-center justify-center bg-glass/85 p-5 text-center text-sm font-semibold text-primary-dark">
                  {sinObjetivo
                    ? MENSAJE_SIN_IMAGEN
                    : mensajePreview ?? 'Generando vista previa…'}
                </div>
              ) : null}
            </div>

            {modo === 'colores' && laminaColor && paginasColores.length > 1 ? (
              <div className="mt-3 flex items-center justify-between gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="glass"
                  icon={ChevronLeft}
                  onClick={() => cambiarPaginaColor(-1)}
                  disabled={laminaColor.numeroPagina <= 1}
                  aria-label="Página anterior"
                >
                  Anterior
                </Button>
                <p
                  className="text-sm font-semibold text-primary-dark"
                  aria-live="polite"
                >
                  Página {laminaColor.numeroPagina} de {paginasColores.length}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="glass"
                  icon={ChevronRight}
                  onClick={() => cambiarPaginaColor(1)}
                  disabled={laminaColor.numeroPagina >= paginasColores.length}
                  aria-label="Página siguiente"
                >
                  Siguiente
                </Button>
              </div>
            ) : null}
          </div>

          <div className="min-w-0 space-y-4">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-ink">¿Qué quieres enviar?</legend>
              <div className="grid gap-2">
                <button
                  type="button"
                  aria-pressed={modo === 'producto'}
                  onClick={() => cambiarModo('producto')}
                  disabled={!datosProducto}
                  className={claseOpcion(modo === 'producto')}
                >
                  Enviar producto
                </button>
                <button
                  type="button"
                  aria-pressed={modo === 'variante'}
                  onClick={() => cambiarModo('variante')}
                  disabled={!datosVariante}
                  className={claseOpcion(modo === 'variante')}
                >
                  Enviar variante actual
                </button>
                <button
                  type="button"
                  aria-pressed={modo === 'colores'}
                  onClick={() => cambiarModo('colores')}
                  disabled={paginasColores.length === 0}
                  className={claseOpcion(modo === 'colores')}
                >
                  Enviar colores
                </button>
              </div>
            </fieldset>

            <div className="grid gap-2">
              <Button
                type="button"
                size="md"
                icon={Download}
                onClick={() =>
                  void (descargaMultiple
                    ? descargarTodasLasLaminas()
                    : descargarImagenActual())
                }
                disabled={accionDeshabilitada}
                className="w-full"
              >
                {etiquetaDescargaPrincipal}
              </Button>
              {descargaMultiple ? (
                <Button
                  type="button"
                  size="md"
                  variant="glass"
                  icon={Download}
                  onClick={() => void descargarImagenActual()}
                  disabled={accionDeshabilitada}
                  className="w-full"
                >
                  Descargar página actual
                </Button>
              ) : null}
              <Button
                type="button"
                size="md"
                variant="glass"
                icon={Copy}
                onClick={() => void copiarImagen()}
                disabled={accionDeshabilitada || !puedeCopiarImagen}
                className="w-full"
              >
                Copiar imagen
              </Button>
              <Button
                type="button"
                size="md"
                variant="glass"
                icon={Copy}
                onClick={() => void copiarDatos()}
                disabled={accionDeshabilitada}
                className="w-full"
              >
                Copiar datos
              </Button>
            </div>

            {!puedeCopiarImagen ? (
              <p className="text-xs text-muted-strong">
                Este navegador no permite copiar imágenes; usa “Descargar imagen”.
              </p>
            ) : null}

            <div aria-live="polite" role="status" className="min-h-5 text-sm">
              {errorAccion ? (
                <p className="font-medium text-danger-strong">{errorAccion}</p>
              ) : aviso ? (
                <p className="font-medium text-primary-dark">{aviso}</p>
              ) : null}
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}

export default function CompartirProductoAdmin(props: Props) {
  const rol = useAuthStore((state) => state.user?.rol);
  if (!puedeCompartirProducto(rol, props.producto.slug)) return null;
  return <CompartirProductoAdminPanel {...props} />;
}
