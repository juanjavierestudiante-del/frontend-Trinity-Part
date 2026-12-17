import type { ColorCompartir, DatosCompartir } from './compartirProducto';
import { cloudinaryUrl } from './cloudinary';

export const ANCHO_IMAGEN_COMPARTIR = 1080;
export const ALTO_IMAGEN_COMPARTIR = 1350;

const LOGO_COMPARTIR_URL =
  'https://res.cloudinary.com/dslh6rwix/image/upload/q_auto/f_auto/v1780528934/logo_eolnrp.png';

const COLOR_FONDO = '#FAF8FF';
const COLOR_TARJETA = '#FFFFFF';
const COLOR_TINTA = '#1A0B2E';
const COLOR_MUTED = '#6B5FA0';
const COLOR_PRIMARIO_OSCURO = '#5B1FB8';
const COLOR_PRIMARIO_CLARO = '#EDE6FF';
const COLOR_BORDE_TARJETA = '#E7DCFB';
const COLOR_BORDE_CIRCULO = 'rgba(26, 11, 46, 0.18)';
const COLOR_BORDE_CIRCULO_NEUTRO = '#D1BDF8';

const FUENTE_TITULO = '"Bricolage Grotesque", sans-serif';
const FUENTE_TEXTO = '"DM Sans", sans-serif';

const cacheImagenes = new Map<string, Promise<HTMLImageElement>>();

function cargarImagen(url: string): Promise<HTMLImageElement> {
  const existente = cacheImagenes.get(url);
  if (existente) return existente;

  const promesa = new Promise<HTMLImageElement>((resolve, reject) => {
    const imagen = new Image();
    imagen.crossOrigin = 'anonymous';
    imagen.decoding = 'async';
    imagen.onload = () => resolve(imagen);
    imagen.onerror = () => {
      cacheImagenes.delete(url);
      reject(new Error('No se pudo cargar una imagen necesaria para la vista previa.'));
    };
    imagen.src = url;
  });
  cacheImagenes.set(url, promesa);
  return promesa;
}

async function esperarFuentes(): Promise<void> {
  if (!('fonts' in document)) return;
  await Promise.allSettled([
    document.fonts.load(`700 44px ${FUENTE_TITULO}`),
    document.fonts.load(`800 104px ${FUENTE_TITULO}`),
    document.fonts.load(`600 30px ${FUENTE_TEXTO}`),
    document.fonts.load(`500 24px ${FUENTE_TEXTO}`),
    document.fonts.load(`700 20px ${FUENTE_TEXTO}`),
  ]);
  await document.fonts.ready;
}

function pathRectanguloRedondeado(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ancho: number,
  alto: number,
  radio: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + radio, y);
  ctx.arcTo(x + ancho, y, x + ancho, y + alto, radio);
  ctx.arcTo(x + ancho, y + alto, x, y + alto, radio);
  ctx.arcTo(x, y + alto, x, y, radio);
  ctx.arcTo(x, y, x + ancho, y, radio);
  ctx.closePath();
}

function dibujarImagenContenida(
  ctx: CanvasRenderingContext2D,
  imagen: HTMLImageElement,
  x: number,
  y: number,
  ancho: number,
  alto: number,
): void {
  const escala = Math.min(ancho / imagen.naturalWidth, alto / imagen.naturalHeight);
  const anchoDibujado = imagen.naturalWidth * escala;
  const altoDibujado = imagen.naturalHeight * escala;
  ctx.drawImage(
    imagen,
    x + (ancho - anchoDibujado) / 2,
    y + (alto - altoDibujado) / 2,
    anchoDibujado,
    altoDibujado,
  );
}

function recortarConElipsis(
  ctx: CanvasRenderingContext2D,
  texto: string,
  anchoMaximo: number,
): string {
  if (ctx.measureText(texto).width <= anchoMaximo) return texto;
  let recortado = texto;
  while (recortado.length > 1 && ctx.measureText(`${recortado}…`).width > anchoMaximo) {
    recortado = recortado.slice(0, -1);
  }
  return `${recortado.trimEnd()}…`;
}

function envolverTexto(
  ctx: CanvasRenderingContext2D,
  texto: string,
  anchoMaximo: number,
  maximoLineas: number,
): string[] {
  const palabras = texto.trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return [];

  const lineas: string[] = [];
  let actual = '';
  for (const palabra of palabras) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (!actual || ctx.measureText(prueba).width <= anchoMaximo) {
      actual = prueba;
    } else {
      lineas.push(actual);
      actual = palabra;
    }
  }
  if (actual) lineas.push(actual);

  if (lineas.length <= maximoLineas) return lineas;

  const visibles = lineas.slice(0, maximoLineas);
  const resto = lineas.slice(maximoLineas).join(' ');
  visibles[maximoLineas - 1] = recortarConElipsis(
    ctx,
    `${visibles[maximoLineas - 1]} ${resto}`,
    anchoMaximo,
  );
  return visibles;
}

function dibujarTextoQueAjusta(
  ctx: CanvasRenderingContext2D,
  texto: string,
  x: number,
  y: number,
  anchoMaximo: number,
  tamanoInicial: number,
  tamanoMinimo: number,
): void {
  let tamano = tamanoInicial;
  ctx.font = `700 ${tamano}px ${FUENTE_TITULO}`;
  while (tamano > tamanoMinimo && ctx.measureText(texto).width > anchoMaximo) {
    tamano -= 2;
    ctx.font = `700 ${tamano}px ${FUENTE_TITULO}`;
  }
  ctx.fillText(recortarConElipsis(ctx, texto, anchoMaximo), x, y);
}

function inicialColor(nombre: string): string {
  const primera = nombre
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .charAt(0);
  return primera ? primera.toUpperCase() : '?';
}

function dibujarCirculoColor(
  ctx: CanvasRenderingContext2D,
  color: ColorCompartir,
  centroX: number,
  centroY: number,
  diametro: number,
): void {
  const radio = diametro / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(centroX, centroY, radio, 0, Math.PI * 2);
  ctx.fillStyle = color.hex ?? COLOR_PRIMARIO_CLARO;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = color.hex ? COLOR_BORDE_CIRCULO : COLOR_BORDE_CIRCULO_NEUTRO;
  ctx.stroke();

  if (!color.hex) {
    ctx.fillStyle = COLOR_PRIMARIO_OSCURO;
    ctx.font = `700 20px ${FUENTE_TEXTO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(inicialColor(color.nombre), centroX, centroY + 1);
  }
  ctx.restore();
}

function dibujarCirculoConteo(
  ctx: CanvasRenderingContext2D,
  cantidadRestante: number,
  centroX: number,
  centroY: number,
  diametro: number,
): void {
  const radio = diametro / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(centroX, centroY, radio, 0, Math.PI * 2);
  ctx.fillStyle = COLOR_PRIMARIO_CLARO;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLOR_BORDE_CIRCULO_NEUTRO;
  ctx.stroke();
  ctx.fillStyle = COLOR_PRIMARIO_OSCURO;
  ctx.font = `700 19px ${FUENTE_TEXTO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`+${cantidadRestante}`, centroX, centroY + 1);
  ctx.restore();
}

function dibujarFilaColores(ctx: CanvasRenderingContext2D, colores: ColorCompartir[]): void {
  const maximoVisibles = 6;
  const diametro = 56;
  const separacion = 16;
  const inicioX = 72 + diametro / 2;
  const centroY = 1280;

  if (colores.length <= maximoVisibles) {
    colores.forEach((color, indice) => {
      dibujarCirculoColor(
        ctx,
        color,
        inicioX + indice * (diametro + separacion),
        centroY,
        diametro,
      );
    });
    return;
  }

  const visibles = colores.slice(0, maximoVisibles - 1);
  visibles.forEach((color, indice) => {
    dibujarCirculoColor(
      ctx,
      color,
      inicioX + indice * (diametro + separacion),
      centroY,
      diametro,
    );
  });
  dibujarCirculoConteo(
    ctx,
    colores.length - visibles.length,
    inicioX + visibles.length * (diametro + separacion),
    centroY,
    diametro,
  );
}

function dibujarLogo(ctx: CanvasRenderingContext2D, logo: HTMLImageElement): void {
  dibujarImagenContenida(ctx, logo, 64, 42, 190, 128);
}

function dibujarTarjetaFoto(ctx: CanvasRenderingContext2D, foto: HTMLImageElement): void {
  const tarjeta = { x: 64, y: 172, ancho: 952, alto: 770, radio: 52 };
  ctx.save();
  pathRectanguloRedondeado(
    ctx,
    tarjeta.x,
    tarjeta.y,
    tarjeta.ancho,
    tarjeta.alto,
    tarjeta.radio,
  );
  ctx.shadowColor = 'rgba(134, 59, 255, 0.16)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = COLOR_TARJETA;
  ctx.fill();
  ctx.restore();

  ctx.save();
  pathRectanguloRedondeado(
    ctx,
    tarjeta.x,
    tarjeta.y,
    tarjeta.ancho,
    tarjeta.alto,
    tarjeta.radio,
  );
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLOR_BORDE_TARJETA;
  ctx.stroke();
  ctx.restore();

  const margenFoto = 32;
  ctx.save();
  pathRectanguloRedondeado(
    ctx,
    tarjeta.x + margenFoto,
    tarjeta.y + margenFoto,
    tarjeta.ancho - margenFoto * 2,
    tarjeta.alto - margenFoto * 2,
    34,
  );
  ctx.clip();
  dibujarImagenContenida(
    ctx,
    foto,
    tarjeta.x + margenFoto,
    tarjeta.y + margenFoto,
    tarjeta.ancho - margenFoto * 2,
    tarjeta.alto - margenFoto * 2,
  );
  ctx.restore();
}

function dibujarPie(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.fillStyle = COLOR_MUTED;
  ctx.font = `500 24px ${FUENTE_TEXTO}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('trinitypartyevent.com', 1008, 1295);
  ctx.restore();
}

function dibujarProducto(
  ctx: CanvasRenderingContext2D,
  datos: DatosCompartir,
): void {
  ctx.fillStyle = COLOR_TINTA;
  ctx.font = `700 44px ${FUENTE_TITULO}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const lineas = envolverTexto(ctx, datos.nombreProducto, 952, 2);
  lineas.forEach((linea, indice) => {
    ctx.fillText(linea, 64, 996 + indice * 52);
  });

  if (datos.precio) {
    ctx.fillStyle = COLOR_MUTED;
    ctx.font = `600 28px ${FUENTE_TEXTO}`;
    ctx.fillText('Desde', 68, 1100);

    ctx.fillStyle = COLOR_PRIMARIO_OSCURO;
    ctx.font = `800 104px ${FUENTE_TITULO}`;
    ctx.fillText(recortarConElipsis(ctx, datos.precio, 940), 64, 1204);
  }

  if (datos.colores.length > 0) {
    dibujarFilaColores(ctx, datos.colores);
  }
}

function dibujarVariante(
  ctx: CanvasRenderingContext2D,
  datos: DatosCompartir,
): void {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLOR_MUTED;
  ctx.font = `600 30px ${FUENTE_TEXTO}`;
  ctx.fillText(recortarConElipsis(ctx, datos.nombreProducto, 952), 64, 992);

  if (datos.color) {
    dibujarCirculoColor(ctx, datos.color, 94, 1038, 44);
    ctx.fillStyle = COLOR_TINTA;
    dibujarTextoQueAjusta(ctx, datos.color.nombre, 132, 1057, 876, 58, 38);
  }

  if (datos.precio) {
    const etiqueta = datos.presentacion ? `Precio · ${datos.presentacion}` : 'Precio';
    ctx.fillStyle = COLOR_MUTED;
    ctx.font = `600 28px ${FUENTE_TEXTO}`;
    ctx.fillText(recortarConElipsis(ctx, etiqueta, 952), 68, 1100);

    ctx.fillStyle = COLOR_PRIMARIO_OSCURO;
    ctx.font = `800 104px ${FUENTE_TITULO}`;
    ctx.fillText(recortarConElipsis(ctx, datos.precio, 940), 64, 1204);
  }
}

export async function renderizarImagenCompartir(
  canvas: HTMLCanvasElement,
  datos: DatosCompartir,
): Promise<void> {
  canvas.width = ANCHO_IMAGEN_COMPARTIR;
  canvas.height = ALTO_IMAGEN_COMPARTIR;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('El navegador no permite dibujar la vista previa.');

  const logoUrl = cloudinaryUrl(LOGO_COMPARTIR_URL, 'w_380,q_auto,f_auto');
  const fotoUrl = cloudinaryUrl(datos.imagenUrl, 'w_1080,c_limit,q_auto,f_auto');
  const [, logo, foto] = await Promise.all([
    esperarFuentes(),
    cargarImagen(logoUrl),
    cargarImagen(fotoUrl),
  ]);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.fillStyle = COLOR_FONDO;
  ctx.fillRect(0, 0, ANCHO_IMAGEN_COMPARTIR, ALTO_IMAGEN_COMPARTIR);

  const brilloSuperiorDerecho = ctx.createRadialGradient(1030, -20, 0, 1030, -20, 540);
  brilloSuperiorDerecho.addColorStop(0, 'rgba(255, 95, 163, 0.14)');
  brilloSuperiorDerecho.addColorStop(1, 'rgba(255, 95, 163, 0)');
  ctx.fillStyle = brilloSuperiorDerecho;
  ctx.fillRect(0, 0, ANCHO_IMAGEN_COMPARTIR, ALTO_IMAGEN_COMPARTIR);

  const brilloInferiorIzquierdo = ctx.createRadialGradient(20, 1350, 0, 20, 1350, 560);
  brilloInferiorIzquierdo.addColorStop(0, 'rgba(134, 59, 255, 0.12)');
  brilloInferiorIzquierdo.addColorStop(1, 'rgba(134, 59, 255, 0)');
  ctx.fillStyle = brilloInferiorIzquierdo;
  ctx.fillRect(0, 0, ANCHO_IMAGEN_COMPARTIR, ALTO_IMAGEN_COMPARTIR);

  dibujarLogo(ctx, logo);
  dibujarTarjetaFoto(ctx, foto);
  if (datos.modo === 'producto') {
    dibujarProducto(ctx, datos);
  } else {
    dibujarVariante(ctx, datos);
  }
  dibujarPie(ctx);
  ctx.restore();
}
