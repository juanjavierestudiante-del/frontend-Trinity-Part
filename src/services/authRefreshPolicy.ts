import { isAxiosError } from 'axios';

/**
 * Endpoints that must never trigger a session refresh:
 * they either create the session or are the refresh/logout endpoints
 * themselves. Excluding every `/auth/*` route would also block
 * `GET /auth/me` and `PATCH /auth/profile`, which do need a refresh.
 */
const RUTAS_SIN_REFRESH = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/google',
] as const;

export const esRutaSinRefresh = (url?: string): boolean => {
  if (!url) return false;
  const ruta = url.split('?')[0]?.replace(/\/+$/, '') ?? '';
  return RUTAS_SIN_REFRESH.some((permitida) => ruta.endsWith(permitida));
};

/** Only a real 401 invalidates the session; 429/network/5xx are transient. */
export const esSesionInvalida = (error: unknown): boolean =>
  isAxiosError(error) && error.response?.status === 401;
