import type { ColorLaminaCompartir, DatosLaminaColores } from './compartirProducto';
import { cloudinaryUrl } from './cloudinary';
import { PALETA } from '../styles/tokens';
import {
  ALTO_IMAGEN_COMPARTIR,
  ANCHO_CONTENIDO,
  ANCHO_IMAGEN_COMPARTIR,
  BANDA,
  FUENTE_TEXTO,
  FUENTE_TITULO,
  LOGO,
  LOGO_COMPARTIR_URL,
  MARGEN,
  cargarImagen,
  dibujarCirculoColor,
  dibujarImagenContenida,
  dibujarLogo,
  esperarFuentes,
  pathRectanguloRedondeado,
  recortarConElipsis,
} from './dibujarCompartirProducto';

const COLUMNAS = 2;
const SEPARACION_CELDA = 24;
const GRID_Y = 252;
const GRID_ALTO = BANDA.y - GRID_Y - 24;
const ANCHO_CELDA = (ANCHO_CONTENIDO - SEPARACION_CELDA * (COLUMNAS - 1)) / COLUMNAS;
const ALTO_CELDA = (GRID_ALTO - SEPARACION_CELDA) / 2;
const ALTO_FOTO = 286;
const RADIO_FOTO = 28;
const FOTO_INSET = 22;
const DIAMETRO_MUESTRA = 200;
const DIAMETRO_PUNTO = 34;
const ALTO_PASTILLA = 52;
const RADIO_PASTILLA = 14;
const BASE_BANDA = BANDA.y + 112;

function dibujarTituloProducto(ctx: CanvasRenderingContext2D, nombre: string): void {
  let tamano = 48;
  ctx.font = `700 ${tamano}px ${FUENTE_TITULO}`;
  while (tamano > 36 && ctx.measureText(nombre).width > ANCHO_CONTENIDO) {
    tamano -= 2;
    ctx.font = `700 ${tamano}px ${FUENTE_TITULO}`;
  }
  ctx.fillStyle = PALETA.tinta;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(recortarConElipsis(ctx, nombre, ANCHO_CONTENIDO), MARGEN, 214);
}

function dibujarContadorPagina(ctx: CanvasRenderingContext2D, datos: DatosLaminaColores): void {
  if (datos.totalPaginas <= 1) return;
  ctx.fillStyle = PALETA.banda;
  ctx.font = `700 28px ${FUENTE_TEXTO}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(
    `${datos.numeroPagina}/${datos.totalPaginas}`,
    ANCHO_IMAGEN_COMPARTIR - MARGEN,
    LOGO.y + 60,
  );
}

function dibujarFotoOMuestra(
  ctx: CanvasRenderingContext2D,
  color: ColorLaminaCompartir,
  imagen: HTMLImageElement | null,
  x: number,
  y: number,
): void {
  if (!imagen) {
    dibujarCirculoColor(
      ctx,
      color,
      x + ANCHO_CELDA / 2,
      y + ALTO_FOTO / 2,
      DIAMETRO_MUESTRA,
      PALETA.banda,
    );
    return;
  }

  ctx.save();
  pathRectanguloRedondeado(ctx, x, y, ANCHO_CELDA, ALTO_FOTO, RADIO_FOTO);
  ctx.shadowColor = 'rgba(91, 31, 184, 0.2)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = PALETA.blanco;
  ctx.fill();
  ctx.restore();

  ctx.save();
  pathRectanguloRedondeado(
    ctx,
    x + FOTO_INSET,
    y + FOTO_INSET,
    ANCHO_CELDA - FOTO_INSET * 2,
    ALTO_FOTO - FOTO_INSET * 2,
    RADIO_FOTO - 8,
  );
  ctx.clip();
  dibujarImagenContenida(
    ctx,
    imagen,
    x + FOTO_INSET,
    y + FOTO_INSET,
    ANCHO_CELDA - FOTO_INSET * 2,
    ALTO_FOTO - FOTO_INSET * 2,
  );
  ctx.restore();
}

function dibujarNombreColor(
  ctx: CanvasRenderingContext2D,
  color: ColorLaminaCompartir,
  x: number,
  y: number,
): void {
  const centroY = y + ALTO_FOTO + 18 + 22;
  dibujarCirculoColor(ctx, color, x + DIAMETRO_PUNTO / 2, centroY, DIAMETRO_PUNTO, PALETA.banda);

  const xTexto = x + 50;
  const anchoMaximo = ANCHO_CELDA - 50;
  let tamano = 36;
  ctx.font = `700 ${tamano}px ${FUENTE_TITULO}`;
  while (tamano > 28 && ctx.measureText(color.nombre).width > anchoMaximo) {
    tamano -= 2;
    ctx.font = `700 ${tamano}px ${FUENTE_TITULO}`;
  }
  ctx.fillStyle = PALETA.tinta;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(
    recortarConElipsis(ctx, color.nombre, anchoMaximo),
    xTexto,
    centroY + Math.round(tamano * 0.34),
  );
}

function dibujarPastillaPrecio(
  ctx: CanvasRenderingContext2D,
  precio: string | null,
  x: number,
  y: number,
): void {
  if (!precio) return;

  ctx.save();
  ctx.font = `700 32px ${FUENTE_TITULO}`;
  const texto = recortarConElipsis(ctx, precio, ANCHO_CELDA - 44);
  const ancho = Math.min(ANCHO_CELDA, ctx.measureText(texto).width + 44);
  pathRectanguloRedondeado(ctx, x, y, ancho, ALTO_PASTILLA, RADIO_PASTILLA);
  ctx.fillStyle = PALETA.banda;
  ctx.fill();
  ctx.fillStyle = PALETA.blanco;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(texto, x + 22, y + 37);
  ctx.restore();
}

function dibujarCelda(
  ctx: CanvasRenderingContext2D,
  color: ColorLaminaCompartir,
  imagen: HTMLImageElement | null,
  x: number,
  y: number,
): void {
  dibujarFotoOMuestra(ctx, color, imagen, x, y);
  dibujarNombreColor(ctx, color, x, y);
  dibujarPastillaPrecio(ctx, color.precio, x, y + ALTO_FOTO + 18 + 44 + 14);
}

function dibujarBandaColores(
  ctx: CanvasRenderingContext2D,
  datos: DatosLaminaColores,
): void {
  ctx.fillStyle = PALETA.banda;
  ctx.fillRect(0, BANDA.y, ANCHO_IMAGEN_COMPARTIR, BANDA.alto);
  ctx.fillStyle = PALETA.acento;
  ctx.fillRect(0, BANDA.y, ANCHO_IMAGEN_COMPARTIR, BANDA.filete);

  const hayPrecios = datos.colores.some((color) => color.precio !== null);
  ctx.textBaseline = 'alphabetic';
  if (hayPrecios) {
    const etiqueta = datos.presentacion ? `Precio · ${datos.presentacion}` : 'Precio';
    ctx.fillStyle = PALETA.fondo;
    ctx.font = `600 30px ${FUENTE_TEXTO}`;
    ctx.textAlign = 'left';
    ctx.fillText(recortarConElipsis(ctx, etiqueta, 520), MARGEN, BASE_BANDA);
  }

  ctx.fillStyle = PALETA.fondo;
  ctx.font = `600 26px ${FUENTE_TEXTO}`;
  ctx.textAlign = 'right';
  ctx.fillText('trinitypartyevent.com', ANCHO_IMAGEN_COMPARTIR - MARGEN, BASE_BANDA);
}

export async function renderizarLaminaColores(
  canvas: HTMLCanvasElement,
  datos: DatosLaminaColores,
): Promise<void> {
  canvas.width = ANCHO_IMAGEN_COMPARTIR;
  canvas.height = ALTO_IMAGEN_COMPARTIR;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('El navegador no permite dibujar la vista previa.');

  const logoUrl = cloudinaryUrl(LOGO_COMPARTIR_URL, 'w_380,q_auto,f_auto');
  const fotosPromesa = datos.colores.map((color) => {
    if (!color.imagenUrl) return Promise.resolve(null);
    const url = cloudinaryUrl(color.imagenUrl, 'w_900,c_limit,q_auto,f_auto');
    return cargarImagen(url).catch(() => null);
  });
  const [, logo, fotos] = await Promise.all([
    esperarFuentes(),
    cargarImagen(logoUrl),
    Promise.all(fotosPromesa),
  ]);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = PALETA.fondo;
  ctx.fillRect(0, 0, ANCHO_IMAGEN_COMPARTIR, ALTO_IMAGEN_COMPARTIR);

  dibujarLogo(ctx, logo);
  dibujarTituloProducto(ctx, datos.nombreProducto);
  dibujarContadorPagina(ctx, datos);

  const filas = Math.ceil(datos.colores.length / COLUMNAS);
  const altoContenido =
    filas * ALTO_CELDA + Math.max(0, filas - 1) * SEPARACION_CELDA;
  const inicioY = GRID_Y + Math.max(0, (GRID_ALTO - altoContenido) / 2);

  datos.colores.forEach((color, indice) => {
    const fila = Math.floor(indice / COLUMNAS);
    const columna = indice % COLUMNAS;
    const x = MARGEN + columna * (ANCHO_CELDA + SEPARACION_CELDA);
    const y = inicioY + fila * (ALTO_CELDA + SEPARACION_CELDA);
    dibujarCelda(ctx, color, fotos[indice], x, y);
  });

  dibujarBandaColores(ctx, datos);
  ctx.restore();
}
