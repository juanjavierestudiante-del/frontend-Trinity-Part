import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../../store/auth.store";
import Button from "../ui/Button/Button";
import Card from "../ui/Card/Card";
import { formatearBs } from "../../utils/dinero";
import { precargarCheckout } from "../../utils/precargarCheckout";

export default function CartSummary({
  total,
  lineas,
  unidades,
  hayBloqueadas,
  actualizando = false,
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    precargarCheckout(queryClient);
  }, [queryClient]);

  const handleCheckout = () => {
    if (!user) {
      navigate('/login', { state: { from: '/carrito' } });
      return;
    }
    precargarCheckout(queryClient);
    navigate('/checkout');
  };

  const deshabilitado = actualizando || lineas === 0 || hayBloqueadas;

  return (
    <Card variant="highlight" padding="lg" className="h-fit p-4 sm:p-6 lg:sticky lg:top-24">
      <h3 className="mb-4 text-xl font-bold sm:mb-6 sm:text-2xl font-display">RESUMEN</h3>
      <div className="mb-5 space-y-3 border-b pb-5 sm:mb-6 sm:space-y-4 sm:pb-6">
        <div className="flex justify-between text-muted-strong">
          <span>Líneas:</span>
          <span>{lineas}</span>
        </div>
        <div className="flex justify-between text-muted-strong">
          <span>Unidades:</span>
          <span>{unidades}</span>
        </div>
      </div>
      <div className="flex justify-between mb-5 text-xl font-black sm:mb-6 sm:text-2xl">
        <span>TOTAL:</span>
        <span className="text-primary-dark">{formatearBs(total ?? '0')}</span>
      </div>
      {hayBloqueadas ? (
        <p className="mb-3 text-sm font-medium text-danger-strong">
          Hay líneas no disponibles o sin stock. Ajusta o elimina esas líneas para continuar.
        </p>
      ) : null}
      <Button
        onClick={handleCheckout}
        disabled={deshabilitado}
        aria-describedby={actualizando ? 'carrito-sincronizando' : undefined}
        className="w-full mb-3"
        variant="primary"
        size="lg"
      >
        Proceder al pago
      </Button>
      {actualizando ? (
        <p id="carrito-sincronizando" role="status" className="mb-3 text-sm text-muted-strong">
          Actualizando carrito…
        </p>
      ) : null}
      <Button
        as={Link}
        to="/catalogo"
        variant="outline"
        size="lg"
        className="w-full border-2 border-primary text-primary-dark hover:bg-primary-light"
      >
        Continuar comprando
      </Button>
    </Card>
  );
}
