import { create } from "zustand";
import {
  actualizarPerfil,
  cerrarSesion,
  completarPerfil,
  loginGoogle,
  loginPublico,
  refrescarSesion,
  registrarUsuario,
} from "../services/public/auth.api";
import { loginAdmin } from "../services/admin/auth.api";

export interface AuthUser {
  id_usuario: number;
  nombre: string;
  apellido: string | null;
  email: string;
  telefono: string | null;
  avatarUrl: string | null;
  rol: string;
  estado: string;
  emailVerificado: boolean;
  telefonoVerificado: boolean;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: AuthUser) => void;
  setSession: (user: AuthUser, accessToken: string) => void;
  clearSession: () => void;
  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthUser>;
  loginAdmin: (email: string, password: string) => Promise<AuthUser>;
  register: (input: {
    nombre: string;
    apellido: string;
    email: string;
    telefono: string;
    password: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  googleLogin: (credential: string) => Promise<AuthUser>;
  completeProfile: (telefono: string) => Promise<AuthUser>;
  updateProfile: (input: {
    nombre: string;
    apellido: string | null;
    telefono: string;
  }) => Promise<AuthUser>;
}

let initializePromise: Promise<void> | null = null;

const clearLegacyAuthStorage = () => {
  localStorage.removeItem("admin_token");
  localStorage.removeItem("admin_usuario");
  localStorage.removeItem("party-store-current-user");
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: true,

  setUser: (user) => set({ user, isAuthenticated: true, isLoading: false }),
  setSession: (user, accessToken) =>
    set({ user, accessToken, isAuthenticated: true, isLoading: false }),
  clearSession: () =>
    set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false }),
  initialize: () => {
    if (initializePromise) return initializePromise;
    initializePromise = (async () => {
      clearLegacyAuthStorage();
      try {
        const { usuario, accessToken } = await refrescarSesion();
        set({ user: usuario, accessToken, isAuthenticated: true, isLoading: false });
      } catch {
        set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false });
      }
    })();
    return initializePromise;
  },
  login: async (email, password) => {
    const { usuario, accessToken } = await loginPublico(email, password);
    set({ user: usuario, accessToken, isAuthenticated: true, isLoading: false });
    return usuario;
  },
  loginAdmin: async (email, password) => {
    const { usuario, accessToken } = await loginAdmin(email, password);
    set({
      user: usuario as AuthUser,
      accessToken,
      isAuthenticated: true,
      isLoading: false,
    });
    return usuario;
  },
  register: async (input) => {
    const { usuario, accessToken } = await registrarUsuario(input);
    set({ user: usuario, accessToken, isAuthenticated: true, isLoading: false });
    return usuario;
  },
  logout: async () => {
    try {
      await cerrarSesion();
    } finally {
      set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false });
    }
  },
  googleLogin: async (credential) => {
    const { usuario, accessToken } = await loginGoogle(credential);
    set({ user: usuario, accessToken, isAuthenticated: true, isLoading: false });
    return usuario;
  },
  completeProfile: async (telefono) => {
    const { usuario, accessToken } = await completarPerfil(telefono);
    set({ user: usuario, accessToken, isAuthenticated: true, isLoading: false });
    return usuario;
  },
  updateProfile: async (input) => {
    const { usuario, accessToken } = await actualizarPerfil(input);
    set({ user: usuario, accessToken, isAuthenticated: true, isLoading: false });
    return usuario;
  },
}));
