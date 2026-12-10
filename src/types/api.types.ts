export interface ApiErrorDetalle {
  mensaje?: string;
}

export interface ApiErrorBody {
  statusCode?: number;
  message?: string | string[];
  error?: string;
  detalles?: ApiErrorDetalle[];
}
