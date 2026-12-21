import { isAxiosError } from 'axios';
import type { ApiErrorBody } from '../types/api.types';

export const esErrorConflictoApi = (error: unknown): boolean =>
  isAxiosError(error) && error.response?.status === 409;

export const mensajeErrorApi = (error: unknown, fallback = 'Ocurrió un error. Intenta de nuevo.'): string => {
  if (isAxiosError(error)) {
    if (error.response?.status === 429) {
      return 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.';
    }
    const data = error.response?.data as ApiErrorBody | undefined;
    const detalle = data?.detalles?.[0]?.mensaje;
    if (typeof detalle === 'string' && detalle.trim()) {
      return detalle;
    }
    if (typeof data?.message === 'string' && data.message.trim()) {
      return data.message;
    }
    if (Array.isArray(data?.message) && data.message.length > 0) {
      return data.message.join('. ');
    }
    if (typeof data?.error === 'string' && data.error.trim()) {
      return data.error;
    }
  }
  return fallback;
};
