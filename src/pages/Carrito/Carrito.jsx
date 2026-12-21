import { useState, useSyncExternalStore } from "react";
import { Link, useLocation } from "react-router-dom";
import CartItem from "../../components/tienda/CartItem";
import CartSummary from "../../components/tienda/CartSummary";
import { useAuthStore } from "../../store/auth.store";
import {
  useCarrito,
  useEliminarDelCarrito,
  useActualizarCantidadCarrito,
  useVaciarCarrito,
} from "../../hooks/useCarrito";
import Card from "../../components/ui/Card/Card";
import StatusMessage from "../../components/ui/StatusMessage/StatusMessage";
import Alert from "../../components/ui/Alert/Alert";
import Button from "../../components/ui/Button/Button";
import { mensajeErrorApi } from "../../utils/apiError";

const subscribeDesktop = (callback) => {
  const media = window.matchMedia("(min-width: 1024px)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
const getDesktopSnapshot = () => window.matchMedia("(min-width: 1024px)").matches;
const getServerDesktopSnapshot = () => true;

export default function Carrito() {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();
  const { data, isLoading, isError, error } = useCarrito();
  const eliminarMutation = useEliminarDelCarrito();
  const actualizarMutation = useActualizarCantidadCarrito();
  const vaciarMutation = useVaciarCarrito();
  const [errorAccion, setErrorAccion] = useState("");
  const [confirmandoVaciar, setConfirmandoVaciar] = useState(false);
  const esDesktop = useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, getServerDesktopSnapshot);

  const items = data?.items ?? [];
  const hayBloqueadas = items.some((item) => !item.disponible || !item.stockSuficiente);
  const actualizando =
    actualizarMutation.isPending || eliminarMutation.isPending || vaciarMutation.isPending;

  const cambiarCantidad = (item, delta) => {
    const { salto, minimo } = item.presentacion;
    const maximo = Math.floor(item.stockActual / salto) * salto;
    const siguiente = item.cantidad + delta * salto;
    if (siguiente < minimo || siguiente > maximo) return;
    actualizarMutation.mutate(
      { idDetalle: item.idDetalle, cantidad: siguiente },
      { onError: (err) => setErrorAccion(mensajeErrorApi(err, "No se pudo actualizar la cantidad")) }
    );
  };

  const eliminarDetalle = (idDetalle) => {
    eliminarMutation.mutate(
      { idDetalle },
      { onError: (err) => setErrorAccion(mensajeErrorApi(err, "No se pudo eliminar el artículo")) }
    );
  };

  const vaciar = () => {
    vaciarMutation.mutate(undefined, {
      onSuccess: () => setConfirmandoVaciar(false),
      onError: (err) => setErrorAccion(mensajeErrorApi(err, "No se pudo vaciar el carrito")),
    });
  };

  if (!user) {
    return (
      <div className="min-h-screen">
        <div className="max-w-6xl px-4 py-6 sm:py-8 mx-auto">
          <Card variant="default" padding={false} className="p-6 text-center sm:p-12">
            <p className="mb-4 text-2xl text-ink">Debes iniciar sesión para ver tu carrito</p>
            <Link
              to="/login"
              state={{ from: location.pathname }}
              className="text-lg font-bold text-primary-dark hover:underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
            >
              Iniciar sesión
            </Link>
          </Card>
        </div>
      </div>
    );
  }

  if (user.rol !== "CLIENTE") {
    return (
      <div className="min-h-screen">
        <div className="max-w-6xl px-4 py-6 sm:py-8 mx-auto">
          <Card variant="default" padding={false} className="p-6 text-center sm:p-12">
            <p className="mb-2 text-2xl text-ink">El carrito es exclusivo para clientes</p>
            <p className="mb-4 text-muted-strong">
              Tu sesión es de {user.rol === "ADMIN" ? "administrador" : "empleado"}. Desde el panel puedes gestionar la tienda.
            </p>
            <Link
              to={user.rol === "ADMIN" ? "/admin/dashboard" : "/admin/pedidos"}
              className="text-lg font-bold text-primary-dark hover:underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
            >
              Ir al panel
            </Link>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-6xl px-4 py-6 sm:py-8 mx-auto">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 sm:mb-8">
          <h1 className="text-3xl font-black text-ink font-display sm:text-4xl">MI CARRITO</h1>
          {items.length > 0 ? (
            confirmandoVaciar ? (
              <div
                role="alertdialog"
                aria-labelledby="vaciar-titulo"
                className="flex flex-wrap items-center gap-2 rounded-xl border border-danger-border bg-danger-surface p-3"
              >
                <p id="vaciar-titulo" className="text-sm font-semibold text-danger-text">
                  ¿Vaciar el carrito?
                </p>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={vaciar}
                  loading={vaciarMutation.isPending}
                >
                  Sí, vaciar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setConfirmandoVaciar(false)}
                  disabled={vaciarMutation.isPending}
                >
                  Cancelar
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmandoVaciar(true)}
                disabled={actualizando}
              >
                Vaciar carrito
              </Button>
            )
          ) : null}
        </div>

        {errorAccion ? (
          <Alert type="danger" className="mb-4" onDismiss={() => setErrorAccion("")}>
            {errorAccion}
          </Alert>
        ) : null}

        {isLoading ? (
          <StatusMessage status="loading" message="Cargando carrito..." />
        ) : isError ? (
          <Alert type="danger">{mensajeErrorApi(error, "No se pudo cargar el carrito")}</Alert>
        ) : items.length === 0 ? (
          <Card variant="default" padding={false} className="p-6 text-center sm:p-12">
            <p className="mb-4 text-2xl text-ink">Tu carrito está vacío</p>
            <Link to="/catalogo" className="text-lg font-bold text-primary-dark hover:underline max-md:inline-flex max-md:min-h-11 max-md:items-center">
              Continuar comprando
            </Link>
          </Card>
        ) : (
          <>
            {hayBloqueadas ? (
              <Alert type="warning" className="mb-4">
                Hay líneas no disponibles o sin stock. Ajusta o elimina esas líneas para continuar.
              </Alert>
            ) : null}
            <div className="grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-3">
              <div className="space-y-3 lg:col-span-2">
                {!esDesktop ? (
                  <div className="space-y-3">
                    {items.map((item) => (
                      <CartItem
                        key={item.idDetalle}
                        mobile
                        item={item}
                        pending={actualizando}
                        onRemove={eliminarDetalle}
                        onQuantityChange={cambiarCantidad}
                      />
                    ))}
                  </div>
                ) : null}
                {esDesktop ? (
                  <Card variant="elevated" padding="none" className="overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="border-b bg-neutral-bg-soft">
                          <tr>
                            <th className="px-6 py-3 font-bold text-left">Producto</th>
                            <th className="px-6 py-3 font-bold text-center">Cantidad</th>
                            <th className="px-6 py-3 font-bold text-right">Precio</th>
                            <th className="px-6 py-3 font-bold text-center">Acción</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item) => (
                            <CartItem
                              key={item.idDetalle}
                              item={item}
                              pending={actualizando}
                              onRemove={eliminarDetalle}
                              onQuantityChange={cambiarCantidad}
                            />
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                ) : null}
              </div>

              <CartSummary
                total={data?.total ?? "0"}
                lineas={data?.lineas ?? 0}
                unidades={data?.unidades ?? 0}
                hayBloqueadas={hayBloqueadas}
                actualizando={actualizando}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
