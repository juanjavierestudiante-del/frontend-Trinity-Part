export type MarketplaceMode = 'producto' | 'variante';

export interface MarketplaceSourceImage {
  idImagen?: number;
  url: string;
  principal?: boolean;
  ordenImagen?: number;
}

export interface MarketplaceSourceVariant {
  idVariante: number;
  sku: string;
  idListaPrecio: number;
  estado: string;
  valor: string | null;
  imagenes: MarketplaceSourceImage[];
}

export interface MarketplaceSourcePresentation {
  idPresentacion: number;
  nombre: string;
  unidadesReferencia: number;
  minimo: number;
  salto: number;
  principal: boolean;
  orden: number;
}

export interface MarketplaceSourcePrice {
  idPresentacion: number;
  precioComercial: string;
  precioUnitario: string;
}

export interface MarketplaceSourcePriceList {
  idListaPrecio: number;
  esPrincipal: boolean;
  precios: MarketplaceSourcePrice[];
}

export interface MarketplaceSourceAttribute {
  nombre: string;
  valor: string;
}

export interface MarketplaceProductoPayload {
  modo: MarketplaceMode;
  idVariante?: number;
  idProducto: number;
  nombre: string;
  descripcionCorta: string | null;
  descripcion: string | null;
  estado: string;
  categoria: {
    nombre: string;
  };
  atributoPrincipal: {
    nombre: string;
  } | null;
  imagenes: MarketplaceSourceImage[];
  variantes: MarketplaceSourceVariant[];
  presentaciones: MarketplaceSourcePresentation[];
  listasPrecio: MarketplaceSourcePriceList[];
  atributos: MarketplaceSourceAttribute[];
}

export interface MarketplacePreview {
  productId: number;
  title: string;
  price: number;
  description: string;
  condition: string;
  category: string;
  images: string[];
  sku: string;
  tags: string[];
  colors: string[];
  sizes: string[];
  materials: string[];
  company: string;
  hashtags: string[];
  presentationName: string;
  unitsPerPresentation: number;
  minimumPurchaseUnits?: number;
}

export interface MarketplaceAgentStatus {
  status: 'idle' | 'preparing' | 'ready' | 'error';
  productId?: number;
  productName?: string;
  idVariante?: number;
  variantName?: string;
  message?: string;
}

interface MarketplaceAgentErrorBody {
  error?: string;
}

export class MarketplaceAgentError extends Error {}

const configuredAgentUrl = (import.meta.env.VITE_MARKETPLACE_AGENT_URL ?? '').trim().replace(/\/$/, '')
const agentUrl = configuredAgentUrl || (import.meta.env.DEV ? 'http://127.0.0.1:3031' : '')

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (!agentUrl) {
    throw new MarketplaceAgentError('El agente Marketplace no está configurado (VITE_MARKETPLACE_AGENT_URL).')
  }
  const response = await fetch(`${agentUrl}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  })
  const body = await response.json().catch(() => ({})) as T & MarketplaceAgentErrorBody
  if (!response.ok) throw new MarketplaceAgentError(body.error ?? 'El agente Marketplace no respondió correctamente.')
  return body
}

export const getMarketplaceHealth = (signal?: AbortSignal) => request<{ status: string; service: string }>('/health', { signal })

export const getMarketplaceStatus = (signal?: AbortSignal) => request<MarketplaceAgentStatus>('/marketplace/status', { signal })

export const getMarketplaceCategories = (signal?: AbortSignal) => request<{ categories: string[] }>('/marketplace/categories', { signal })

export const getMarketplacePreview = async (product: MarketplaceProductoPayload, marketplaceCategory: string, signal?: AbortSignal) => {
  const response = await request<{ product: MarketplacePreview }>('/marketplace/preview', {
    method: 'POST',
    body: JSON.stringify({ product, marketplaceCategory }),
    signal,
  })
  return response.product
}

export const prepareMarketplace = (product: MarketplaceProductoPayload, marketplaceCategory: string, descripcionFinal: string, signal?: AbortSignal) => request<MarketplaceAgentStatus>('/marketplace/prepare', {
  method: 'POST',
  body: JSON.stringify({ product, marketplaceCategory, descripcionFinal }),
  signal,
})
