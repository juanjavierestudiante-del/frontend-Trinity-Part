import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  getGaleriaImagenes,
  type GaleriaImagenesParams,
} from '../../services/admin/galeriaImagenes.api';

export const useGaleriaImagenes = (params: GaleriaImagenesParams) =>
  useQuery({
    queryKey: ['admin', 'imagenes', 'galeria', params],
    queryFn: () => getGaleriaImagenes(params),
    placeholderData: keepPreviousData,
  });
