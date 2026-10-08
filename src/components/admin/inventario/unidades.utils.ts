import type { FilaInventario } from '../../../services/admin/inventario.api';

export const LIMITE_INT4 = 2147483647;
export const OPCION_UNIDADES = 'unidades';

type Presentaciones = FilaInventario['presentaciones'];

export const esEnteroNoNegativo = (texto: string) => /^\d+$/.test(texto);

export const aUnidadesFisicas = (valor: number, cantidadBase: number) =>
  cantidadBase > 0 ? valor * cantidadBase : Number.NaN;

export const dentroLimiteInt4 = (unidades: number) =>
  Number.isInteger(unidades) && unidades >= 0 && unidades <= LIMITE_INT4;

export const desglose = (unidades: number, cantidadBase: number) =>
  cantidadBase > 1
    ? { packs: Math.floor(unidades / cantidadBase), sueltas: unidades % cantidadBase }
    : { packs: 0, sueltas: unidades };

export const presentacionesConPack = (presentaciones: Presentaciones) =>
  presentaciones.filter((presentacion) => presentacion.cantidadBase > 1);

export const presentacionPrincipal = (presentaciones: Presentaciones) =>
  presentaciones.find((presentacion) => presentacion.principal && presentacion.cantidadBase > 1) ?? null;

export const valorInicialUnidad = (presentaciones: Presentaciones) => {
  const principal = presentacionPrincipal(presentaciones);
  return principal ? String(principal.idPresentacion) : OPCION_UNIDADES;
};

export const formatDesglose = (unidades: number, cantidadBase: number) => {
  if (cantidadBase <= 1) return `${unidades} unidades`;
  const { packs, sueltas } = desglose(unidades, cantidadBase);
  return `${packs} packs + ${sueltas} sueltas`;
};

export interface ValorEnUnidad {
  texto: string;
  sobrante: number;
}

export const expresarEnBase = (fisicas: number, cantidadBase: number): ValorEnUnidad =>
  cantidadBase > 1
    ? { texto: String(Math.floor(fisicas / cantidadBase)), sobrante: fisicas % cantidadBase }
    : { texto: String(fisicas), sobrante: 0 };

export const convertirLimite = (texto: string, baseOrigen: number, baseDestino: number) => {
  if (!esEnteroNoNegativo(texto)) return texto;
  const fisicas = aUnidadesFisicas(Number(texto), baseOrigen);
  if (baseDestino <= 1) return String(fisicas);
  return String(Math.floor(fisicas / baseDestino));
};
