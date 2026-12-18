import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const posiciones = new Map<string, number>();

export default function ScrollToTop() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const claveActual = useRef(location.key);
  const pathnamePrevio = useRef(location.pathname);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    const guardar = () => {
      posiciones.set(claveActual.current, window.scrollY);
    };
    window.addEventListener('scroll', guardar, { passive: true });
    document.addEventListener('click', guardar, true);
    return () => {
      window.removeEventListener('scroll', guardar);
      document.removeEventListener('click', guardar, true);
    };
  }, []);

  useLayoutEffect(() => {
    claveActual.current = location.key;
    const cambioRuta = pathnamePrevio.current !== location.pathname;
    pathnamePrevio.current = location.pathname;

    if (navigationType !== 'POP') {
      if (cambioRuta) window.scrollTo(0, 0);
      return undefined;
    }

    const objetivo = posiciones.get(location.key) ?? 0;
    if (objetivo <= 0) return undefined;

    let observador: ResizeObserver | null = null;

    const cancelar = () => {
      observador?.disconnect();
      observador = null;
      window.removeEventListener('wheel', cancelar);
      window.removeEventListener('touchstart', cancelar);
      window.removeEventListener('keydown', cancelar);
    };

    const intentar = () => {
      window.scrollTo(0, objetivo);
      if (Math.abs(window.scrollY - objetivo) < 2) cancelar();
    };

    window.addEventListener('wheel', cancelar, { passive: true });
    window.addEventListener('touchstart', cancelar, { passive: true });
    window.addEventListener('keydown', cancelar);
    if ('ResizeObserver' in window) {
      observador = new ResizeObserver(intentar);
      observador.observe(document.body);
    }
    intentar();

    return cancelar;
  }, [location.key, location.pathname, navigationType]);

  return null;
}
