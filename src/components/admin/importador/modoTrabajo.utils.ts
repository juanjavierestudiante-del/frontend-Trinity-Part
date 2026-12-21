import type {
  CrearBorradorBody,
  ModoTrabajoImportador,
} from '../../../types/importador.types';

export interface OpcionModoTrabajo {
  value: ModoTrabajoImportador;
  label: string;
  description: string;
}

export const MODOS_TRABAJO: OpcionModoTrabajo[] = [
  {
    value: 'new',
    label: 'Producto nuevo',
    description: 'Borrador vacío; el agente genera la ficha desde las instrucciones y el catálogo.',
  },
  {
    value: 'reference',
    label: 'Nuevo producto con referencia',
    description:
      'Producto nuevo e independiente; el agente usa el producto seleccionado solo como referencia.',
  },
  {
    value: 'existing-copy',
    label: 'Copia editable de producto existente',
    description:
      'Copia local basada en un producto activo. El producto original no se modifica.',
  },
];

export function etiquetaModoTrabajo(mode: ModoTrabajoImportador | undefined): string {
  return MODOS_TRABAJO.find((item) => item.value === (mode ?? 'new'))?.label ?? 'Producto nuevo';
}

export function validarCreacionBorrador(input: {
  mode: ModoTrabajoImportador;
  name: string;
  initialMessage: string;
  productId?: number | null;
}):
  | { ok: true; body: CrearBorradorBody }
  | { ok: false; error: string } {
  const name = input.name.trim();
  if (!name) return { ok: false, error: 'El nombre provisional es obligatorio.' };
  if (name.length > 150) {
    return { ok: false, error: 'El nombre provisional no puede superar 150 caracteres.' };
  }
  const initialMessage = input.initialMessage.trim();
  if (initialMessage.length > 5000) {
    return { ok: false, error: 'El mensaje inicial no puede superar 5000 caracteres.' };
  }
  if (input.mode !== 'new') {
    if (!input.productId || !Number.isInteger(input.productId) || input.productId < 1) {
      return {
        ok: false,
        error:
          input.mode === 'reference'
            ? 'Selecciona un producto activo para usar como referencia.'
            : 'Selecciona un producto activo para crear una copia editable.',
      };
    }
    return {
      ok: true,
      body: {
        name,
        initialMessage,
        mode: input.mode,
        productId: input.productId,
      },
    };
  }
  return {
    ok: true,
    body: {
      name,
      initialMessage,
      mode: 'new',
    },
  };
}
