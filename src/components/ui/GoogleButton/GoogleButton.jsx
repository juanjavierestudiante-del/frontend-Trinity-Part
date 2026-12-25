import { useEffect, useRef, useState } from 'react';

const GIS_SCRIPT = 'https://accounts.google.com/gsi/client';

export default function GoogleButton({ onCredential, disabled = false }) {
  const container = useRef(null);
  const callbackRef = useRef(onCredential);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) return undefined;
    let active = true;
    const renderButton = () => {
      if (!active || !container.current || !window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: ({ credential }) => callbackRef.current(credential),
      });
      window.google.accounts.id.renderButton(container.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        width: container.current.offsetWidth,
      });
      setAvailable(true);
    };
    const existing = document.querySelector(`script[src="${GIS_SCRIPT}"]`);
    if (window.google?.accounts?.id) {
      renderButton();
    } else if (existing) {
      existing.addEventListener('load', renderButton);
    } else {
      const script = document.createElement('script');
      script.src = GIS_SCRIPT;
      script.async = true;
      script.addEventListener('load', renderButton);
      document.head.appendChild(script);
    }
    return () => {
      active = false;
      if (existing) existing.removeEventListener('load', renderButton);
    };
  }, []);

  if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) return null;
  return (
    <div aria-label="Continuar con Google" className={disabled ? 'pointer-events-none opacity-50' : ''}>
      <div ref={container} className="min-h-11 w-full" />
      {!available && <span className="sr-only">Cargando Google</span>}
    </div>
  );
}
