import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
          <h1 className="font-display text-2xl font-bold text-ink">Algo salió mal</h1>
          <p className="max-w-md text-muted-strong">
            Ocurrió un error inesperado en esta pantalla. Puedes recargar o volver al inicio.
          </p>
          <a href="/" className="font-semibold text-primary hover:underline">
            Volver al inicio
          </a>
        </div>
      );
    }
    return this.props.children;
  }
}
