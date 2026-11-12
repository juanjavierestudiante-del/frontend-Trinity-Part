import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getStockVariante,
  ingresarStockInicial,
} from '../../services/admin/stockVariante.api';

export const useStockVariante = (idVariante: number) =>
  useQuery({
    queryKey: ['admin', 'stock', idVariante],
    queryFn: () => getStockVariante(idVariante),
    enabled: idVariante > 0,
  });

export const useIngresoStockInicial = (idVariante: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (cantidad: number) => ingresarStockInicial(idVariante, cantidad),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'stock', idVariante] });
    },
  });
};
