import type { Variante } from '../../types/catalogo.types';

const tieneEstructuraAtributos = (variantes: Variante[]) => variantes.every((variante) =>
  variante.varianteAtributo.every(({ valorAtributo }) =>
    Number.isInteger(valorAtributo.idValor) && Number.isInteger(valorAtributo.atributo.idAtributo)
  )
);

export const puedeUsarSelectorAtributos = (variantes: Variante[]) => {
  const variantesActivas = variantes.filter((variante) => variante.estado === 'Activo');
  return variantesActivas.some((variante) => variante.varianteAtributo.length > 0)
    && tieneEstructuraAtributos(variantesActivas);
};
