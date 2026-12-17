import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, Share2 } from 'lucide-react';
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
  construirTextoCompartir,
  nombreArchivoCompartir,
  puedeCompartirProducto,
  type ModoCompartir,
} from '../../utils/compartirProducto';
import {
  ALTO_IMAGEN_COMPARTIR,
  ANCHO_IMAGEN_COMPARTIR,
  renderizarImagenCompartir,
} from '../../utils/dibujarCompartirProducto';
import Button from '../ui/Button/Button';
import Modal from '../ui/Modal/Modal';

interface Props {
  producto: ProductoPublicoDetalle;
  varianteSeleccionada: VarianteProductoPublica | null;
  presentacionSeleccionada: PresentacionProductoPublica | null;
  imagenesActuales: ImagenPublica[];
}

interface EstadoPreview {
  modo: ModoCompartir | null;
  fase: 'inactivo' | 'generando' | 'listo' | 'error';
}

const MENSAJE_SIN_IMAGEN = 'Esta opción no tiene una imagen disponible para generar el PNG.';
const MENSAJE_ERROR_PREVIEW =
  'No se pudo generar la vista previa. Revisa la conexión e inténtalo de nuevo.';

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

function CompartirProductoAdminPanel({
  producto,
  varianteSeleccionada,
  presentacionSeleccionada,
  imagenesActuales,
}: Props) {
  const [abierto, setAbierto] = useState(false);
  const [modo, setModo] = useState<ModoCompartir>('producto');
  const [preview, setPreview] = useState<EstadoPreview>({ modo: null, fase: 'inactivo' });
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
  const datos = modo === 'producto' ? datosProducto : datosVariante;
  const previewLista = Boolean(
    datos && preview.modo === datos.modo && preview.fase === 'listo',
  );

  useEffect(() => {
    if (!abierto) return undefined;

    const canvasVisible = canvasRef.current;
    if (!datos || !canvasVisible) {
      setPreview({ modo: null, fase: 'error' });
      setMensajePreview(MENSAJE_SIN_IMAGEN);
      setAviso(null);
      setErrorAccion(null);
      return undefined;
    }

    const solicitud = ++solicitudRef.current;
    const canvasTrabajo = document.createElement('canvas');
    setPreview({ modo: datos.modo, fase: 'generando' });
    setMensajePreview(null);
    setAviso(null);
    setErrorAccion(null);

    void renderizarImagenCompartir(canvasTrabajo, datos)
      .then(() => {
        if (solicitud !== solicitudRef.current) return;
        const lienzoVisible = canvasRef.current;
        const contextoVisible = lienzoVisible?.getContext('2d');
        if (!lienzoVisible || !contextoVisible) {
          setPreview({ modo: datos.modo, fase: 'error' });
          setMensajePreview(MENSAJE_ERROR_PREVIEW);
          return;
        }
        contextoVisible.clearRect(
          0,
          0,
          ANCHO_IMAGEN_COMPARTIR,
          ALTO_IMAGEN_COMPARTIR,
        );
        contextoVisible.drawImage(canvasTrabajo, 0, 0);
        setPreview({ modo: datos.modo, fase: 'listo' });
      })
      .catch(() => {
        if (solicitud !== solicitudRef.current) return;
        setPreview({ modo: datos.modo, fase: 'error' });
        setMensajePreview(MENSAJE_ERROR_PREVIEW);
      });

    return () => {
      solicitudRef.current += 1;
    };
  }, [abierto, datos]);

  const abrir = () => {
    setModo('producto');
    setMensajePreview(null);
    setAviso(null);
    setErrorAccion(null);
    setAbierto(true);
  };

  const cerrar = useCallback(() => setAbierto(false), []);

  const cambiarModo = (siguiente: ModoCompartir) => {
    setModo(siguiente);
    setAviso(null);
    setErrorAccion(null);
  };

  const obtenerBlob = (): Promise<Blob> =>
    new Promise((resolve, reject) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        reject(new Error('No hay una vista previa disponible.'));
        return;
      }
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('No se pudo exportar la imagen.'));
      }, 'image/png');
    });

  const descargarImagen = async () => {
    if (!datos || !previewLista) return;
    setAviso(null);
    setErrorAccion(null);
    try {
      const blob = await obtenerBlob();
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = nombreArchivoCompartir(datos);
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setAviso('Imagen descargada.');
    } catch {
      setErrorAccion('No se pudo descargar la imagen. Inténtalo de nuevo.');
    }
  };

  const copiarImagen = async () => {
    if (!datos || !previewLista) return;
    setAviso(null);
    setErrorAccion(null);
    if (!puedeCopiarImagen) {
      setErrorAccion('Este navegador no permite copiar imágenes. Usa “Descargar imagen”.');
      return;
    }
    try {
      const blob = await obtenerBlob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setAviso('Imagen copiada.');
    } catch {
      setErrorAccion('No se pudo copiar la imagen. Usa “Descargar imagen”.');
    }
  };

  const copiarDatos = async () => {
    if (!datos) return;
    setAviso(null);
    setErrorAccion(null);
    const urlProducto = `${window.location.origin}/productos/${datos.slug}`;
    try {
      await copiarTextoAlPortapapeles(construirTextoCompartir(datos, urlProducto));
      setAviso('Datos copiados.');
    } catch {
      setErrorAccion('No se pudieron copiar los datos. Inténtalo de nuevo.');
    }
  };

  const accionDeshabilitada = !datos || !previewLista;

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
            <div className="relative overflow-hidden rounded-2xl border border-white/70 bg-white/60 shadow-brand">
              <canvas
                ref={canvasRef}
                width={ANCHO_IMAGEN_COMPARTIR}
                height={ALTO_IMAGEN_COMPARTIR}
                role="img"
                aria-label={
                  datos
                    ? `Vista previa para enviar ${modo === 'producto' ? 'el producto' : 'la variante actual'}`
                    : 'Vista previa no disponible'
                }
                data-modo={preview.modo ?? ''}
                data-estado={preview.fase}
                className="block h-auto w-full"
              />
              {!previewLista ? (
                <div className="absolute inset-0 flex items-center justify-center bg-white/75 p-5 text-center text-sm font-semibold text-primary-dark">
                  {mensajePreview ?? 'Generando vista previa…'}
                </div>
              ) : null}
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-ink">¿Qué quieres enviar?</legend>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  aria-pressed={modo === 'producto'}
                  onClick={() => cambiarModo('producto')}
                  disabled={!datosProducto}
                  className={`min-h-11 flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                    modo === 'producto'
                      ? 'border-primary bg-primary text-white shadow-brand'
                      : 'border-primary/20 bg-white/70 text-primary-dark hover:bg-white'
                  }`}
                >
                  Enviar producto
                </button>
                <button
                  type="button"
                  aria-pressed={modo === 'variante'}
                  onClick={() => cambiarModo('variante')}
                  disabled={!datosVariante}
                  className={`min-h-11 flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                    modo === 'variante'
                      ? 'border-primary bg-primary text-white shadow-brand'
                      : 'border-primary/20 bg-white/70 text-primary-dark hover:bg-white'
                  }`}
                >
                  Enviar variante actual
                </button>
              </div>
            </fieldset>

            <div className="grid gap-2">
              <Button
                type="button"
                size="md"
                icon={Download}
                onClick={() => void descargarImagen()}
                disabled={accionDeshabilitada}
                className="w-full"
              >
                Descargar imagen
              </Button>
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
              <p className="text-xs text-muted">
                Este navegador no permite copiar imágenes; usa “Descargar imagen”.
              </p>
            ) : null}

            <div aria-live="polite" role="status" className="min-h-5 text-sm">
              {errorAccion ? (
                <p className="font-medium text-red-700">{errorAccion}</p>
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
