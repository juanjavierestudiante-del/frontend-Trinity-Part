export const MAX_MARKETPLACE_DESCRIPTION = 9000;

const PREFIX = 'marketplace:preparadas:';

export interface VariantePreparada {
  idVariante: number;
  marcaTiempo: string;
}

const storageKey = (idProducto: number) => `${PREFIX}${idProducto}`;

export function leerVariantesPreparadas(idProducto: number): Map<number, string> {
  try {
    const stored = sessionStorage.getItem(storageKey(idProducto));
    if (!stored) return new Map();
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return new Map();

    const entries: Array<[number, string]> = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const record = item as Record<string, unknown>;
      if (typeof record.idVariante !== 'number' || typeof record.marcaTiempo !== 'string') {
        continue;
      }
      entries.push([record.idVariante, record.marcaTiempo]);
    }
    return new Map(entries);
  } catch {
    return new Map();
  }
}

export function guardarVariantesPreparadas(
  idProducto: number,
  preparadas: Map<number, string>,
): void {
  try {
    const items: VariantePreparada[] = [...preparadas].map(([idVariante, marcaTiempo]) => ({
      idVariante,
      marcaTiempo,
    }));
    sessionStorage.setItem(storageKey(idProducto), JSON.stringify(items));
  } catch {
    // sessionStorage puede no estar disponible; la marca sigue solo en memoria.
  }
}
