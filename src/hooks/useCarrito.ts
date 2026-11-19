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
  CrearPedidoInput,
} from '../types/carrito.types';
import { useAuthStore } from '../store/auth.store';
import { featureCarrito } from '../config/features';

const carritoKey = (idUsuario?: number): unknown[] => ['carrito', idUsuario];
const contadorKey = (idUsuario?: number): unknown[] => ['carrito', 'count', idUsuario];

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
  return useMutation({
    mutationFn: (input: AgregarItemCarritoInput) => agregarAlCarrito(input),
    onSuccess: (carrito) => guardarCarrito(qc, user?.id_usuario, carrito),
  });
};

export const useActualizarCantidadCarrito = () => {
  const qc = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const idUsuario = user?.id_usuario;

  return useMutation({
    mutationFn: ({ idDetalle, cantidad }: { idDetalle: number; cantidad: number }) =>
      actualizarCantidad(idDetalle, cantidad),
    onSuccess: (carrito) => guardarCarrito(qc, idUsuario, carrito),
    onError: (error) => resincronizarSi404(error, qc, idUsuario),
  });
};

export const useEliminarDelCarrito = () => {
  const qc = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const idUsuario = user?.id_usuario;

  return useMutation({
    mutationFn: ({ idDetalle }: { idDetalle: number }) => eliminarDelCarrito(idDetalle),
    onSuccess: (carrito) => guardarCarrito(qc, idUsuario, carrito),
    onError: (error) => resincronizarSi404(error, qc, idUsuario),
  });
};

export const useVaciarCarrito = () => {
  const qc = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const idUsuario = user?.id_usuario;

  return useMutation({
    mutationFn: () => vaciarCarrito(),
    onSuccess: (carrito) => guardarCarrito(qc, idUsuario, carrito),
  });
};

export const useCrearPedido = () => {
  const qc = useQueryClient();
  const user = useAuthStore((state) => state.user);
  return useMutation({
    mutationFn: (body: CrearPedidoInput) => crearPedido(body),
    onSuccess: () => invalidarCarrito(qc, user?.id_usuario),
  });
};
