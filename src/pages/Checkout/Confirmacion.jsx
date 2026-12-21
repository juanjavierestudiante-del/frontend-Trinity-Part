import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { ShoppingBag } from "lucide-react";
import Card from "../../components/ui/Card/Card";
import Button from "../../components/ui/Button/Button";
import StatusMessage from "../../components/ui/StatusMessage/StatusMessage";
import { obtenerPedido } from "../../services/public/carrito.api";
import { formatearBs } from "../../utils/dinero";

const WHATSAPP_NUMBER = '59164155834';

const ETIQUETAS_ESTADO = {
  PENDIENTE: 'Pendiente',
  CONFIRMADO: 'Confirmado',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
};

function IconoWhatsApp({ size = 20 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

const LINEA_SEPARADORA = '--------------------------------';

function construirMensajePedido(pedido) {
  const items = (pedido.items ?? []).map((item) => {
    const detalle = [
      `${item.cantidad}x ${item.nombreProductoSnapshot}`,
      item.presentacionNombre,
      item.valorAtributoPrincipalSnapshot,
    ]
      .filter(Boolean)
      .join(' · ');
    return `${detalle} — ${formatearBs(item.totalLinea)}`;
  });
  return [
    `¡Hola Trinity Party! Quiero confirmar el pedido N° ${pedido.idPedido}`,
    LINEA_SEPARADORA,
    ...items,
    LINEA_SEPARADORA,
    `Total: ${formatearBs(pedido.total)}`,
  ].join('\n');
}

function EstadoPedido({ titulo, mensaje }) {
  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-md px-4 py-16">
        <Card variant="elevated" padding={false} className="p-6 text-center sm:p-8">
          <div className="mx-auto mb-6 inline-flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-primary to-gradient-rose text-white">
            <ShoppingBag size={36} />
          </div>
          <h1 className="mb-2 font-display text-2xl font-black text-ink">{titulo}</h1>
          <p className="mb-8 text-muted-strong">{mensaje}</p>
          <Button
            as={Link}
            to="/perfil"
            variant="outline"
            size="lg"
            className="w-full border-2 border-primary text-primary-dark hover:bg-primary-light"
          >
            Ir a mi perfil
          </Button>
        </Card>
      </div>
    </div>
  );
}

export default function Confirmacion() {
  const { idPedido } = useParams();
  const id = Number(idPedido);
  const idValido = Number.isInteger(id) && id > 0;

  const pedidoQuery = useQuery({
    queryKey: ["pedido", id],
    queryFn: () => obtenerPedido(id),
    enabled: idValido,
    retry: false,
  });

  if (!idValido) {
    return (
      <EstadoPedido
        titulo="Pedido no encontrado"
        mensaje="El número de pedido no es válido o ya no está disponible."
      />
    );
  }

  const pedido = pedidoQuery.data;

  if (pedidoQuery.isLoading && !pedido) {
    return (
      <div className="min-h-screen px-4 py-16">
        <StatusMessage
          status="loading"
          message="Cargando pedido..."
          className="mx-auto max-w-md"
        />
      </div>
    );
  }

  if (!pedido) {
    if (pedidoQuery.isError) {
      const estado = isAxiosError(pedidoQuery.error)
        ? pedidoQuery.error.response?.status
        : undefined;
      if (estado === 403) {
        return (
          <EstadoPedido
            titulo="No tienes acceso a este pedido"
            mensaje="Este pedido pertenece a otra cuenta. Revisa tus pedidos desde tu perfil."
          />
        );
      }
      if (estado === 404) {
        return (
          <EstadoPedido
            titulo="Pedido no encontrado"
            mensaje="El pedido no existe o ya no está disponible."
          />
        );
      }
      return (
        <EstadoPedido
          titulo="No se pudo cargar el pedido"
          mensaje="Intentá de nuevo desde tu perfil en unos minutos."
        />
      );
    }
    return (
      <EstadoPedido
        titulo="Pedido no encontrado"
        mensaje="El pedido no existe o ya no está disponible."
      />
    );
  }

  const mensaje = construirMensajePedido(pedido);
  const enlaceWhatsApp = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensaje)}`;

  return (
    <div className="min-h-screen">
      <div className="max-w-md px-4 py-16 mx-auto">
        <Card variant="elevated" padding={false} className="p-6 text-center sm:p-8">
          <div className="inline-flex items-center justify-center w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-primary to-gradient-rose text-white">
            <ShoppingBag size={36} />
          </div>

          <h1 className="mb-2 text-3xl font-black text-ink font-display">
            ¡Pedido recibido!
          </h1>
          <p className="mb-8 text-muted-strong">
            Tu pedido fue registrado correctamente. Pronto nos pondremos en contacto.
          </p>

          <Card variant="subtle" padding="md" className="mb-8 space-y-2 text-left">
            <p className="text-sm text-ink">
              <span className="font-bold">N° de pedido:</span> #{pedido.idPedido}
            </p>
            <p className="text-sm text-ink">
              <span className="font-bold">Total:</span> {formatearBs(pedido.total)}
            </p>
            <p className="text-sm text-ink">
              <span className="font-bold">Estado:</span>{" "}
              {ETIQUETAS_ESTADO[pedido.estado] ?? pedido.estado}
            </p>
            {pedido.items.length > 0 ? (
              <div className="pt-2 mt-2 border-t border-glass/35">
                {pedido.items.map((item) => (
                  <div key={item.idDetalle} className="py-1 text-sm">
                    <p className="text-ink">
                      {item.cantidad}x {item.nombreProductoSnapshot}
                    </p>
                    <div className="flex justify-between gap-3 text-muted-strong">
                      <span>
                        {[item.presentacionNombre, item.valorAtributoPrincipalSnapshot]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      <span className="shrink-0">{formatearBs(item.totalLinea)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </Card>

          <Button
            as="a"
            href={enlaceWhatsApp}
            target="_blank"
            rel="noopener noreferrer"
            variant="whatsapp"
            size="lg"
            className="w-full"
          >
            <IconoWhatsApp size={22} />
            Confirmar pedido por WhatsApp
          </Button>

          <p className="mt-3 text-sm text-muted-strong">
            Tu pedido quedó registrado. Envía el mensaje para confirmarlo con nosotros.
          </p>

          <Button
            as={Link}
            to="/perfil"
            variant="outline"
            size="lg"
            className="mt-6 w-full border-2 border-primary text-primary-dark hover:bg-primary-light"
          >
            Ver mis pedidos
          </Button>
        </Card>
      </div>
    </div>
  );
}
