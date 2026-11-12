export const PRECIO_POSITIVO_12_4 = /^\d{1,8}(\.\d{1,4})?$/;

export const precioPositivoValido = (valor: string): boolean => {
  const limpio = valor.trim();
  return PRECIO_POSITIVO_12_4.test(limpio) && Number(limpio) > 0;
};
