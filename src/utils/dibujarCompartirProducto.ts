import type { ColorCompartir, DatosCompartir } from './compartirProducto';
import { cloudinaryUrl } from './cloudinary';

export const ANCHO_IMAGEN_COMPARTIR = 1080;
export const ALTO_IMAGEN_COMPARTIR = 1350;

export const LOGO_COMPARTIR_URL =
  'https://res.cloudinary.com/dslh6rwix/image/upload/q_auto/f_auto/v1780528934/logo_eolnrp.png';

export const PALETA = {
  fondo: '#EDE6FF',
  banda: '#5B1FB8',
  acento: '#FF5FA3',
  tinta: '#1A0B2E',
  textoSecundario: '#3D2A6B',
  blanco: '#FFFFFF',
  neutro: '#C9B6F2',
};

export const MARGEN = 64;
export const ANCHO_CONTENIDO = ANCHO_IMAGEN_COMPARTIR - MARGEN * 2;
export const LOGO = { x: MARGEN, y: 44, ancho: 150, alto: 100 };
const TARJETA = { x: MARGEN, y: 168, ancho: ANCHO_CONTENIDO, alto: 680, radio: 40 };
const FOTO_INSET = 32;
export const BANDA = { y: 1160, alto: ALTO_IMAGEN_COMPARTIR - 1160, filete: 10 };
const ZONA_TEXTO = { inicio: TARJETA.y + TARJETA.alto + 36, fin: BANDA.y - 26 };
const ALTO_FILA_COLOR = 52;
const LINEA_DESCRIPCION = 38;
const ESPACIO_TITULO_COLOR = 14;
const ESPACIO_COLOR_DESCRIPCION = 18;
const ESPACIO_TITULO_DESCRIPCION = 16;
const MAXIMO_COLORES_VISIBLES = 6;

export const FUENTE_TITULO = '"Bricolage Grotesque", sans-serif';
export const FUENTE_TEXTO = '"DM Sans", sans-serif';

const ESTILOS_CANDIDATOS = [
  { tamano: 56, lineasTitulo: 2, lineasDescripcion: 3 },
  { tamano: 56, lineasTitulo: 2, lineasDescripcion: 2 },
  { tamano: 56, lineasTitulo: 2, lineasDescripcion: 1 },
  { tamano: 48, lineasTitulo: 2, lineasDescripcion: 2 },
  { tamano: 48, lineasTitulo: 2, lineasDescripcion: 1 },
  { tamano: 48, lineasTitulo: 1, lineasDescripcion: 1 },
  { tamano: 48, lineasTitulo: 1, lineasDescripcion: 0 },
];

export const cacheImagenes = new Map<string, Promise<HTMLImageElement>>();

export function cargarImagen(url: string): Promise<HTMLImageElement> {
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

export async function esperarFuentes(): Promise<void> {
  if (!('fonts' in document)) return;
  await Promise.allSettled([
    document.fonts.load(`700 56px ${FUENTE_TITULO}`),
    document.fonts.load(`800 104px ${FUENTE_TITULO}`),
    document.fonts.load(`500 30px ${FUENTE_TEXTO}`),
    document.fonts.load(`600 26px ${FUENTE_TEXTO}`),
    document.fonts.load(`700 20px ${FUENTE_TEXTO}`),
  ]);
  await document.fonts.ready;
}

export function pathRectanguloRedondeado(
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

export function dibujarImagenContenida(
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

export function recortarConElipsis(ctx: CanvasRenderingContext2D, texto: string, anchoMaximo: number): string {
  if (ctx.measureText(texto).width <= anchoMaximo) return texto;
  let recortado = texto;
  while (recortado.length > 1 && ctx.measureText(`${recortado}…`).width > anchoMaximo) {
    recortado = recortado.slice(0, -1);
  }
  return `${recortado.trimEnd()}…`;
}

function partirEnLineas(ctx: CanvasRenderingContext2D, texto: string, ancho: number): string[] {
  const palabras = texto.trim().split(/\s+/).filter(Boolean);
  const lineas: string[] = [];
  let actual = '';
  for (const palabra of palabras) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (!actual || ctx.measureText(prueba).width <= ancho) {
      actual = prueba;
    } else {
      lineas.push(actual);
      actual = palabra;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
}

function ajustarLineas(
  ctx: CanvasRenderingContext2D,
  texto: string,
  ancho: number,
  maximoLineas: number,
): string[] {
  if (maximoLineas <= 0) return [];
  const lineas = partirEnLineas(ctx, texto, ancho);
  if (lineas.length <= maximoLineas) return lineas;

  const visibles = lineas.slice(0, maximoLineas);
  const palabras = visibles[maximoLineas - 1].split(' ');
  while (palabras.length > 1 && ctx.measureText(`${palabras.join(' ')}…`).width > ancho) {
    palabras.pop();
  }
  visibles[maximoLineas - 1] = `${palabras.join(' ')}…`;
  return visibles;
}

function fijarFuenteTitulo(ctx: CanvasRenderingContext2D, tamano: number): void {
  ctx.font = `700 ${tamano}px ${FUENTE_TITULO}`;
}

function fijarFuenteDescripcion(ctx: CanvasRenderingContext2D): void {
  ctx.font = `500 30px ${FUENTE_TEXTO}`;
}

interface PlanTexto {
  tamanoTitulo: number;
  lineasTitulo: string[];
  lineasDescripcion: string[];
  altoTotal: number;
}

function planificarTexto(
  ctx: CanvasRenderingContext2D,
  datos: DatosCompartir,
): PlanTexto {
  const conFilaColor = datos.modo === 'variante' && datos.color !== null;

  for (const estilo of ESTILOS_CANDIDATOS) {
    fijarFuenteTitulo(ctx, estilo.tamano);
    const lineasTitulo = ajustarLineas(ctx, datos.nombreProducto, ANCHO_CONTENIDO, estilo.lineasTitulo);
    fijarFuenteDescripcion(ctx);
    const lineasDescripcion = datos.descripcion
      ? ajustarLineas(ctx, datos.descripcion, ANCHO_CONTENIDO, estilo.lineasDescripcion)
      : [];

    const altoTitulo = lineasTitulo.length * Math.round(estilo.tamano * 1.12);
    const altoColor = conFilaColor ? ESPACIO_TITULO_COLOR + ALTO_FILA_COLOR : 0;
    const altoDescripcion =
      lineasDescripcion.length > 0
        ? ESPACIO_COLOR_DESCRIPCION * (conFilaColor ? 1 : 0) +
          ESPACIO_TITULO_DESCRIPCION +
          lineasDescripcion.length * LINEA_DESCRIPCION
        : 0;
    const altoTotal = altoTitulo + altoColor + altoDescripcion;

    if (ZONA_TEXTO.inicio + altoTotal <= ZONA_TEXTO.fin) {
      return { tamanoTitulo: estilo.tamano, lineasTitulo, lineasDescripcion, altoTotal };
    }
  }

  fijarFuenteTitulo(ctx, 48);
  return {
    tamanoTitulo: 48,
    lineasTitulo: ajustarLineas(ctx, datos.nombreProducto, ANCHO_CONTENIDO, 1),
    lineasDescripcion: [],
    altoTotal: 0,
  };
}

function inicialColor(nombre: string): string {
  const primera = nombre
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .charAt(0);
  return primera ? primera.toUpperCase() : '?';
}

export function dibujarCirculoColor(
  ctx: CanvasRenderingContext2D,
  color: ColorCompartir,
  centroX: number,
  centroY: number,
  diametro: number,
  anillo: string,
): void {
  const radio = diametro / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(centroX, centroY, radio, 0, Math.PI * 2);
  ctx.fillStyle = color.hex ?? PALETA.neutro;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = anillo;
  ctx.stroke();

  if (!color.hex) {
    ctx.fillStyle = PALETA.tinta;
    ctx.font = `700 ${Math.round(diametro * 0.42)}px ${FUENTE_TEXTO}`;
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
  colorFondo: string,
  colorTexto: string,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(centroX, centroY, diametro / 2, 0, Math.PI * 2);
  ctx.fillStyle = colorFondo;
  ctx.fill();
  ctx.fillStyle = colorTexto;
  ctx.font = `700 22px ${FUENTE_TEXTO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`+${cantidadRestante}`, centroX, centroY + 1);
  ctx.restore();
}

function dibujarHilera(
  ctx: CanvasRenderingContext2D,
  colores: ColorCompartir[],
  inicioX: number,
  centroY: number,
  diametro: number,
  separacion: number,
  anillo: string,
  fondoContador: string,
  textoContador: string,
): void {
  const sobra = colores.length > MAXIMO_COLORES_VISIBLES;
  const visibles = sobra ? colores.slice(0, MAXIMO_COLORES_VISIBLES - 1) : colores;

  visibles.forEach((color, indice) => {
    dibujarCirculoColor(
      ctx,
      color,
      inicioX + diametro / 2 + indice * (diametro + separacion),
      centroY,
      diametro,
      anillo,
    );
  });
  if (sobra) {
    dibujarCirculoConteo(
      ctx,
      colores.length - visibles.length,
      inicioX + diametro / 2 + visibles.length * (diametro + separacion),
      centroY,
      diametro,
      fondoContador,
      textoContador,
    );
  }
}

function anchoHilera(cantidad: number, diametro: number, separacion: number): number {
  const elementos = Math.min(cantidad, MAXIMO_COLORES_VISIBLES);
  return elementos * diametro + (elementos - 1) * separacion;
}

export function dibujarLogo(ctx: CanvasRenderingContext2D, logo: HTMLImageElement): void {
  dibujarImagenContenida(ctx, logo, LOGO.x, LOGO.y, LOGO.ancho, LOGO.alto);
}

function dibujarTarjetaFoto(ctx: CanvasRenderingContext2D, foto: HTMLImageElement): void {
  ctx.save();
  pathRectanguloRedondeado(ctx, TARJETA.x, TARJETA.y, TARJETA.ancho, TARJETA.alto, TARJETA.radio);
  ctx.shadowColor = 'rgba(91, 31, 184, 0.22)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = PALETA.blanco;
  ctx.fill();
  ctx.restore();

  ctx.save();
  pathRectanguloRedondeado(
    ctx,
    TARJETA.x + FOTO_INSET,
    TARJETA.y + FOTO_INSET,
    TARJETA.ancho - FOTO_INSET * 2,
    TARJETA.alto - FOTO_INSET * 2,
    TARJETA.radio - 12,
  );
  ctx.clip();
  dibujarImagenContenida(
    ctx,
    foto,
    TARJETA.x + FOTO_INSET,
    TARJETA.y + FOTO_INSET,
    TARJETA.ancho - FOTO_INSET * 2,
    TARJETA.alto - FOTO_INSET * 2,
  );
  ctx.restore();
}

function dibujarTexto(ctx: CanvasRenderingContext2D, datos: DatosCompartir, plan: PlanTexto): void {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  let cursor = ZONA_TEXTO.inicio;

  fijarFuenteTitulo(ctx, plan.tamanoTitulo);
  ctx.fillStyle = PALETA.tinta;
  const salto = Math.round(plan.tamanoTitulo * 1.12);
  plan.lineasTitulo.forEach((linea, indice) => {
    ctx.fillText(linea, MARGEN, cursor + plan.tamanoTitulo + indice * salto);
  });
  cursor += plan.lineasTitulo.length * salto;

  if (datos.modo === 'variante' && datos.color) {
    cursor += ESPACIO_TITULO_COLOR;
    dibujarCirculoColor(ctx, datos.color, MARGEN + 26, cursor + ALTO_FILA_COLOR / 2, ALTO_FILA_COLOR, PALETA.banda);
    fijarFuenteTitulo(ctx, 40);
    ctx.fillStyle = PALETA.tinta;
    ctx.fillText(
      recortarConElipsis(ctx, datos.color.nombre, ANCHO_CONTENIDO - 78),
      MARGEN + 78,
      cursor + ALTO_FILA_COLOR / 2 + 14,
    );
    cursor += ALTO_FILA_COLOR;
  }

  if (plan.lineasDescripcion.length > 0) {
    cursor += ESPACIO_TITULO_DESCRIPCION + (datos.modo === 'variante' && datos.color ? ESPACIO_COLOR_DESCRIPCION : 0);
    fijarFuenteDescripcion(ctx);
    ctx.fillStyle = PALETA.textoSecundario;
    plan.lineasDescripcion.forEach((linea, indice) => {
      ctx.fillText(linea, MARGEN, cursor + 30 + indice * LINEA_DESCRIPCION);
    });
  }
}

function dibujarBanda(
  ctx: CanvasRenderingContext2D,
  datos: DatosCompartir,
): void {
  ctx.fillStyle = PALETA.banda;
  ctx.fillRect(0, BANDA.y, ANCHO_IMAGEN_COMPARTIR, BANDA.alto);
  ctx.fillStyle = PALETA.acento;
  ctx.fillRect(0, BANDA.y, ANCHO_IMAGEN_COMPARTIR, BANDA.filete);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const baseline = BANDA.y + 150;
  let anchoPrecio = 0;

  if (datos.precio) {
    ctx.fillStyle = PALETA.fondo;
    ctx.font = `600 26px ${FUENTE_TEXTO}`;
    ctx.fillText('Desde', MARGEN, BANDA.y + 56);

    const tamanoPrecio = 104;
    ctx.fillStyle = PALETA.blanco;
    ctx.font = `800 ${tamanoPrecio}px ${FUENTE_TITULO}`;
    ctx.fillText(datos.precio, MARGEN, baseline);
    anchoPrecio = ctx.measureText(datos.precio).width;
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETA.fondo;
  ctx.font = `600 24px ${FUENTE_TEXTO}`;
  ctx.fillText('trinitypartyevent.com', ANCHO_IMAGEN_COMPARTIR - MARGEN, BANDA.y + 56);

  if (datos.modo === 'producto') {
    const diametro = 44;
    const separacion = 12;
    const ancho = anchoHilera(datos.colores.length, diametro, separacion);
    const inicioX = ANCHO_IMAGEN_COMPARTIR - MARGEN - ancho;
    if (datos.colores.length > 0 && inicioX - (MARGEN + anchoPrecio) > 40) {
      dibujarHilera(
        ctx,
        datos.colores,
        inicioX,
        BANDA.y + 113,
        diametro,
        separacion,
        PALETA.fondo,
        PALETA.fondo,
        PALETA.tinta,
      );
    }
  } else if (datos.presentacion) {
    ctx.fillStyle = PALETA.blanco;
    ctx.font = `600 30px ${FUENTE_TEXTO}`;
    ctx.fillText(datos.presentacion, ANCHO_IMAGEN_COMPARTIR - MARGEN, baseline);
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
  ctx.fillStyle = PALETA.fondo;
  ctx.fillRect(0, 0, ANCHO_IMAGEN_COMPARTIR, ALTO_IMAGEN_COMPARTIR);

  dibujarLogo(ctx, logo);
  dibujarTarjetaFoto(ctx, foto);
  dibujarTexto(ctx, datos, planificarTexto(ctx, datos));
  dibujarBanda(ctx, datos);
  ctx.restore();
}
