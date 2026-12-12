// Instancia base de Axios para la tienda pública.
// Todos los servicios de la tienda importan ESTA instancia,
// no axios directo — así si cambia la URL base, solo lo cambiás acá.

import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore, type AuthUser } from '../store/auth.store';
import { esRutaSinRefresh, esSesionInvalida } from './authRefreshPolicy';

type ConfigConReintento = InternalAxiosRequestConfig & { _retry?: boolean };

const configuredApiUrl = (import.meta.env.VITE_API_URL ?? '').trim();
if (!configuredApiUrl) {
  throw new Error(
    'VITE_API_URL no está definida. Usa http://localhost:3000 en local o /api en Render.',
  );
}
const apiBaseUrl = configuredApiUrl.replace(/\/$/, '');

const publicApi = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<string | null> | null = null;

const refrescarAccessToken = (): Promise<string | null> => {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${apiBaseUrl}/auth/refresh`, undefined, { withCredentials: true })
      .then(({ data }) => {
        const { usuario, accessToken } = data as {
          usuario: AuthUser;
          accessToken: string;
        };
        useAuthStore.getState().setSession(usuario, accessToken);
        return accessToken;
      })
      .catch((error: unknown) => {
        if (esSesionInvalida(error)) {
          useAuthStore.getState().clearSession();
        }
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

publicApi.interceptors.request.use((config) => {
  const accessToken = useAuthStore.getState().accessToken;
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

publicApi.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as ConfigConReintento | undefined;
    if (error.response?.status !== 401 || !config) {
      return Promise.reject(error);
    }

    if (esRutaSinRefresh(config.url)) {
      return Promise.reject(error);
    }

    if (config._retry) {
      useAuthStore.getState().clearSession();
      return Promise.reject(error);
    }

    const nuevoToken = await refrescarAccessToken();
    if (!nuevoToken) {
      return Promise.reject(error);
    }

    config._retry = true;
    return publicApi(config);
  },
);

export default publicApi;
