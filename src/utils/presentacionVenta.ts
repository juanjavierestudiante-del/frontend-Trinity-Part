import Decimal from 'decimal.js';

export type TipoPresentacionVenta = 'PACK' | 'TIER' | 'UNIT';

export interface PresentacionVenta {
  unidadesReferencia: number;
  salto: number;
  minimo: number;
}

export interface CoherenciaPresentacion {
  tipo: TipoPresentacionVenta;
  coherente: boolean;
  problemas: string[];
}

export type ResultadoPrecioUnitario =
  | { ok: true; precioUnitario: string }
  | { ok: false; motivo: string; aproximado: string };

const esEnteroPositivo = (valor: number): boolean =>
  Number.isInteger(valor) && valor > 0;

export function validarCoherenciaPresentacion(
  presentacion: PresentacionVenta,
): CoherenciaPresentacion {
  const problemas: string[] = [];
  const { unidadesReferencia, salto, minimo } = presentacion;

  if (!esEnteroPositivo(unidadesReferencia)) {
    problemas.push('Las unidades de referencia deben ser un entero mayor que 0.');
  }
  if (!esEnteroPositivo(salto)) {
    problemas.push('El salto debe ser un entero mayor que 0.');
  }
  if (!esEnteroPositivo(minimo)) {
    problemas.push('El mínimo debe ser un entero mayor que 0.');
  }

  const datosValidos = problemas.length === 0;
  const candidatoPack = datosValidos && unidadesReferencia > 1;
  const multiplos =
    candidatoPack &&
    salto % unidadesReferencia === 0 &&
    minimo % unidadesReferencia === 0;

  if (candidatoPack && !multiplos) {
    if (salto % unidadesReferencia !== 0) {
      problemas.push(
        `El salto (${salto}) no es múltiplo de las unidades por paquete (${unidadesReferencia}).`,
      );
    }
    if (minimo % unidadesReferencia !== 0) {
      problemas.push(
        `El mínimo (${minimo}) no es múltiplo de las unidades por paquete (${unidadesReferencia}).`,
      );
    }
  }

  if (datosValidos && unidadesReferencia > 1 && multiplos) {
    return { tipo: 'PACK', coherente: true, problemas: [] };
  }

  const tipo: TipoPresentacionVenta =
    datosValidos && minimo > 1 ? 'TIER' : 'UNIT';

  return { tipo, coherente: problemas.length === 0, problemas };
}

export function clasificarPresentacion(
  presentacion: PresentacionVenta,
): TipoPresentacionVenta {
  return validarCoherenciaPresentacion(presentacion).tipo;
}

export function calcularPrecioComercial(
  precioUnitario: Decimal.Value,
  presentacion: PresentacionVenta,
): Decimal {
  const precio = new Decimal(precioUnitario);
  return clasificarPresentacion(presentacion) === 'PACK'
    ? precio.times(presentacion.unidadesReferencia)
    : precio;
}

export function calcularCantidadComercial(
  cantidadFisica: number,
  presentacion: PresentacionVenta,
): number {
  return clasificarPresentacion(presentacion) === 'PACK'
    ? cantidadFisica / presentacion.unidadesReferencia
    : cantidadFisica;
}

export function convertirCantidadComercialAFisica(
  cantidadComercial: number,
  presentacion: PresentacionVenta,
): number {
  return clasificarPresentacion(presentacion) === 'PACK'
    ? cantidadComercial * presentacion.unidadesReferencia
    : cantidadComercial;
}

export function calcularMinimoComercial(
  presentacion: PresentacionVenta,
): number {
  return clasificarPresentacion(presentacion) === 'PACK'
    ? presentacion.minimo / presentacion.unidadesReferencia
    : presentacion.minimo;
}

export function calcularSaltoComercial(
  presentacion: PresentacionVenta,
): number {
  return clasificarPresentacion(presentacion) === 'PACK'
    ? presentacion.salto / presentacion.unidadesReferencia
    : presentacion.salto;
}

export function calcularMaximoComercial(
  stockFisico: number,
  presentacion: PresentacionVenta,
): number {
  if (!Number.isFinite(stockFisico) || stockFisico <= 0) return 0;
  if (clasificarPresentacion(presentacion) !== 'PACK') {
    return Math.floor(stockFisico);
  }
  return Math.floor(stockFisico / presentacion.unidadesReferencia);
}

export function calcularUnidadesSueltas(
  stockFisico: number,
  presentacion: PresentacionVenta,
): number {
  if (!Number.isFinite(stockFisico) || stockFisico <= 0) return 0;
  if (clasificarPresentacion(presentacion) !== 'PACK') return 0;
  return stockFisico % presentacion.unidadesReferencia;
}

export function obtenerEtiquetaUnidadVenta(
  presentacion: PresentacionVenta,
): 'paquete' | 'unidad' {
  return clasificarPresentacion(presentacion) === 'PACK'
    ? 'paquete'
    : 'unidad';
}

export function obtenerPrecioUnitarioEquivalente(
  precioComercial: Decimal.Value,
  unidadesReferencia: number,
): ResultadoPrecioUnitario {
  if (!esEnteroPositivo(unidadesReferencia)) {
    return {
      ok: false,
      motivo: 'Las unidades de referencia deben ser un entero mayor que 0.',
      aproximado: '',
    };
  }

  const precio = new Decimal(precioComercial);
  if (!precio.isFinite() || precio.lte(0)) {
    return {
      ok: false,
      motivo: 'El precio comercial debe ser un número mayor que cero.',
      aproximado: '',
    };
  }

  const exacto = precio.div(unidadesReferencia);
  const candidato = exacto.toDecimalPlaces(4, Decimal.ROUND_HALF_UP);

  if (candidato.times(unidadesReferencia).eq(precio)) {
    return { ok: true, precioUnitario: candidato.toFixed(4) };
  }

  const aproximado = exacto
    .toDecimalPlaces(6, Decimal.ROUND_HALF_UP)
    .toFixed(6);
  const reconstruido = candidato.times(unidadesReferencia).toFixed(4);

  return {
    ok: false,
    motivo:
      `El precio comercial Bs. ${precio.toFixed(2)} no se puede representar exactamente ` +
      `como precio unitario con 4 decimales. El valor aproximado sería Bs. ${aproximado} ` +
      `y al multiplicarlo por ${unidadesReferencia} da Bs. ${reconstruido}. ` +
      'Ajusta el precio comercial.',
    aproximado,
  };
}
