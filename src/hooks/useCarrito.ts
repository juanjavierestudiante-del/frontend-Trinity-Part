import { useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import {
  getCarrito,
  getContadorCarrito,
  agregarAlCarrito,
  actualizarCantidad,
  eliminarDelCarrito,
  vaciarCarrito,
  crearPedido,
} from '../services/public/carrito.api';
import type {
  AgregarItemCarritoInput,
  CarritoDto,
  ContadorCarrito,
  CrearPedidoInput,
  ItemCarrito,
} from '../types/carrito.types';
import { calcularTotalLinea } from '../utils/dinero';
import { useAuthStore } from '../store/auth.store';
import { featureCarrito } from '../config/features';

const carritoKey = (idUsuario?: number): unknown[] => ['carrito', idUsuario];
const contadorKey = (idUsuario?: number): unknown[] => ['carrito', 'count', idUsuario];

const recalcularCarrito = (carrito: CarritoDto, items: ItemCarrito[]): CarritoDto => ({
  ...carrito,
  items,
  total: items
    .reduce((total, item) => total + Number(item.totalLinea ?? 0), 0)
    .toFixed(2),
  lineas: items.length,
  unidades: items.reduce((total, item) => total + item.cantidad, 0),
});

const guardarCarrito = (
  qc: ReturnType<typeof useQueryClient>,
  idUsuario: number | undefined,
  carrito: CarritoDto,
) => {
  qc.setQueryData(carritoKey(idUsuario), carrito);
  qc.setQueryData(contadorKey(idUsuario), {
    count: carrito.lineas,
    unidades: carrito.unidades,
  });
};

const restaurarQuery = (
  qc: ReturnType<typeof useQueryClient>,
  queryKey: unknown[],
  anterior: ContadorCarrito | undefined,
) => {
  if (anterior === undefined) {
    void qc.invalidateQueries({ queryKey });
    return;
  }
  qc.setQueryData(queryKey, anterior);
};

const invalidarCarrito = (
  qc: ReturnType<typeof useQueryClient>,
  idUsuario?: number,
) => {
  qc.invalidateQueries({ queryKey: carritoKey(idUsuario) });
  qc.invalidateQueries({ queryKey: contadorKey(idUsuario) });
};

const resincronizarSi404 = (
  error: unknown,
  qc: ReturnType<typeof useQueryClient>,
  idUsuario?: number,
) => {
  if (isAxiosError(error) && error.response?.status === 404) {
    invalidarCarrito(qc, idUsuario);
  }
};

export const useCarrito = () => {
  const user = useAuthStore((state) => state.user);
  const idUsuario = user?.id_usuario;
  return useQuery({
    queryKey: carritoKey(idUsuario),
    queryFn: getCarrito,
    enabled: featureCarrito && user?.rol === 'CLIENTE',
    staleTime: 30_000,
  });
};

export const useContadorCarrito = () => {
  const user = useAuthStore((state) => state.user);
  const idUsuario = user?.id_usuario;
  return useQuery({
    queryKey: contadorKey(idUsuario),
    queryFn: getContadorCarrito,
    enabled: featureCarrito && user?.rol === 'CLIENTE',
    staleTime: 30_000,
  });
};

export const useAgregarAlCarrito = () => {
  const qc = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const idUsuario = user?.id_usuario;
  const secuencia = useRef(0);

  return useMutation({
    mutationFn: (input: AgregarItemCarritoInput) => agregarAlCarrito(input),
    onMutate: async (input) => {
      const tick = ++secuencia.current;
      await qc.cancelQueries({ queryKey: contadorKey(idUsuario) });
      const carritoAnterior = qc.getQueryData<CarritoDto>(carritoKey(idUsuario));
      const contadorAnterior = qc.getQueryData<ContadorCarrito>(contadorKey(idUsuario));
      const lineaExistente = carritoAnterior?.items.some(
        (item) =>
          item.variante.idVariante === input.idVariante &&
          item.presentacion.idPresentacion === input.idPresentacion,
      );
      qc.setQueryData<ContadorCarrito>(contadorKey(idUsuario), {
        count: (contadorAnterior?.count ?? 0) + (lineaExistente ? 0 : 1),
        unidades: (contadorAnterior?.unidades ?? 0) + input.cantidad,
      });
      return { contadorAnterior, tick };
    },
    onError: (_error, _input, context) => {
      if (!context || context.tick !== secuencia.current) return;
      restaurarQuery(qc, contadorKey(idUsuario), context.contadorAnterior);
    },
    onSuccess: (carrito, _input, context) => {
      if (context && context.tick !== secuencia.current) return;
      guardarCarrito(qc, idUsuario, carrito);
    },
  });
};

export const useActualizarCantidadCarrito = () => {
  const qc = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const idUsuario = user?.id_usuario;

  return useMutation({
    mutationFn: ({ idDetalle, cantidad }: { idDetalle: number; cantidad: number }) =>
      actualizarCantidad(idDetalle, cantidad),
    onMutate: async ({ idDetalle, cantidad }) => {
      await qc.cancelQueries({ queryKey: carritoKey(idUsuario) });
      const anterior = qc.getQueryData<CarritoDto>(carritoKey(idUsuario));
      if (anterior) {
        const items = anterior.items.map((item) =>
          item.idDetalle === idDetalle
            ? {
                ...item,
                cantidad,
                totalLinea: calcularTotalLinea(
                  item.precioComercial ?? item.precioUnitario,
                  cantidad,
                  item.presentacion,
                ),
              }
            : item,
        );
        guardarCarrito(qc, idUsuario, recalcularCarrito(anterior, items));
      }
      return { anterior };
    },
    onError: (error, _variables, context) => {
      if (context?.anterior) {
        guardarCarrito(qc, idUsuario, context.anterior);
      }
      resincronizarSi404(error, qc, idUsuario);
    },
    onSuccess: (carrito) => guardarCarrito(qc, idUsuario, carrito),
  });
};

export const useEliminarDelCarrito = () => {
  const qc = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const idUsuario = user?.id_usuario;

  return useMutation({
    mutationFn: ({ idDetalle }: { idDetalle: number }) => eliminarDelCarrito(idDetalle),
    onMutate: async ({ idDetalle }) => {
      await qc.cancelQueries({ queryKey: carritoKey(idUsuario) });
      const anterior = qc.getQueryData<CarritoDto>(carritoKey(idUsuario));
      if (anterior) {
        const items = anterior.items.filter((item) => item.idDetalle !== idDetalle);
        guardarCarrito(qc, idUsuario, recalcularCarrito(anterior, items));
      }
      return { anterior };
    },
    onError: (error, _variables, context) => {
      if (context?.anterior) {
        guardarCarrito(qc, idUsuario, context.anterior);
      }
      resincronizarSi404(error, qc, idUsuario);
    },
    onSuccess: (carrito) => guardarCarrito(qc, idUsuario, carrito),
  });
};

export const useVaciarCarrito = () => {
  const qc = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const idUsuario = user?.id_usuario;

  return useMutation({
    mutationFn: () => vaciarCarrito(),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: carritoKey(idUsuario) });
      const anterior = qc.getQueryData<CarritoDto>(carritoKey(idUsuario));
      if (anterior) {
        guardarCarrito(qc, idUsuario, recalcularCarrito(anterior, []));
      }
      return { anterior };
    },
    onError: (_error, _variables, context) => {
      if (context?.anterior) {
        guardarCarrito(qc, idUsuario, context.anterior);
      }
    },
    onSuccess: (carrito) => guardarCarrito(qc, idUsuario, carrito),
  });
};

export const useCrearPedido = () => {
  const qc = useQueryClient();
  const user = useAuthStore((state) => state.user);
  return useMutation({
    mutationFn: (body: CrearPedidoInput) => crearPedido(body),
    onSuccess: (pedido) => {
      qc.setQueryData(['pedido', pedido.idPedido], pedido);
      invalidarCarrito(qc, user?.id_usuario);
    },
  });
};
