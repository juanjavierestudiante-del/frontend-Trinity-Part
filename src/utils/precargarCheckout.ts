import type { QueryClient } from '@tanstack/react-query';
import {
  obtenerConfiguracionEntrega,
  obtenerPuntosEntrega,
} from '../services/public/entrega.api';

const STALE_TIME_ENTREGA = 5 * 60_000;

export const precargarCheckout = (queryClient: QueryClient) => {
  void import('../pages/Checkout/Checkout');
  void queryClient.prefetchQuery({
    queryKey: ['entrega', 'puntos'],
    queryFn: obtenerPuntosEntrega,
    staleTime: STALE_TIME_ENTREGA,
  });
  void queryClient.prefetchQuery({
    queryKey: ['entrega', 'configuracion'],
    queryFn: obtenerConfiguracionEntrega,
    staleTime: STALE_TIME_ENTREGA,
  });
};
