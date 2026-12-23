import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { useAuthStore } from "./store/auth.store";

import PublicLayout from "./components/layout/PublicLayout";
import ScrollToTop from "./components/layout/ScrollToTop";
import ErrorBoundary from "./components/ui/ErrorBoundary/ErrorBoundary";
import EmptyFeature from "./components/ui/EmptyFeature/EmptyFeature";
import Loader from "./components/ui/Loader/Loader";
import { featureCarrito } from "./config/features";
const IMPORTADOR_ENABLED = import.meta.env.VITE_IMPORTADOR_ENABLED === "true";

// ====================
// Páginas (carga perezosa / code-splitting por ruta)
// ====================

const Home = lazy(() => import("./pages/Home/Home"));

const Carrito = lazy(() => import("./pages/Carrito/Carrito"));
const Contacto = lazy(() => import("./pages/Contacto/Contacto"));
const Nosotros = lazy(() => import("./pages/Nosotros/Nosotros"));
const Login = lazy(() => import("./pages/Login/Login"));
const Registro = lazy(() => import("./pages/Registro/Registro"));
const CompletarCuenta = lazy(() => import("./pages/CompletarCuenta/CompletarCuenta"));
const Perfil = lazy(() => import("./pages/Perfil/Perfil"));
const Checkout = lazy(() => import("./pages/Checkout/Checkout"));
const Confirmacion = lazy(() => import("./pages/Checkout/Confirmacion"));

// ====================
// Catálogo (nuevo flujo)
// ====================

const Catalogo = lazy(() => import("./pages/Catalogo/PaginaCatalogo"));
const PaginaProducto = lazy(() => import("./pages/Producto/PaginaProducto"));

// ====================
// Administración
// ====================

const UnauthorizedPage = lazy(() => import("./pages/admin/UnauthorizedPage"));
const DashboardPage = lazy(() => import("./pages/admin/DashboardPage"));
import ProtectedRoute from "./components/admin/ProtectedRoute";
import AdminLayout from "./components/admin/AdminLayout";
const ProductoFormPage = lazy(() => import("./pages/admin/ProductoFormPage"));
const ProductosPage = lazy(() => import("./pages/admin/ProductosPage"));
const ProductoDetallePage = lazy(() => import("./pages/admin/ProductoDetallePage"));
const ImagenesPage = lazy(() => import("./pages/admin/ImagenesPage"));
/* IMPORTADOR_LAZY_START */
const ImportadorPage = IMPORTADOR_ENABLED
  ? lazy(() => import("./pages/admin/ImportadorPage"))
  : null;
/* IMPORTADOR_LAZY_END */
const CategoriasPage = lazy(() => import("./pages/admin/CategoriasPage"));
const CategoriaFormPage = lazy(() => import("./pages/admin/CategoriaFormPage"));
const MarcasPage = lazy(() => import("./pages/admin/MarcasPage"));
const AtributosPage = lazy(() => import("./pages/admin/AtributosPage"));
const InventarioPage = lazy(() => import("./pages/admin/InventarioPage"));
const PedidosPage = lazy(() => import("./pages/admin/PedidosPage"));
const EntregasPage = lazy(() => import("./pages/admin/EntregasPage"));
const NotFound = lazy(() => import("./pages/NotFound/NotFound"));

// Fallback de carga consistente con el estilo del proyecto (spinner)
function PageFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader size="lg" text="Cargando..." />
    </div>
  );
}

function AdminIndexRedirect() {
  const rol = useAuthStore((state) => state.user?.rol);
  if (rol === "EMPLEADO") return <Navigate to="/admin/pedidos" replace />;
  return <Navigate to="dashboard" replace />;
}

export default function App() {
  const initialize = useAuthStore((state) => state.initialize);
  const isLoading = useAuthStore((state) => state.isLoading);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  if (isLoading) return <PageFallback />;

  return (
    <BrowserRouter>
        <ScrollToTop />
        <ErrorBoundary>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/catalogo" element={<Catalogo />} />
              <Route path="/categoria/:slug" element={<Catalogo />} />
              <Route path="/productos/:slug" element={<PaginaProducto />} />
              <Route
                path="/carrito"
                element={
                  featureCarrito ? (
                    <Carrito />
                  ) : (
                    <EmptyFeature mensaje="El carrito estará disponible pronto." />
                  )
                }
              />
              <Route path="/contactos" element={<Contacto />} />
              <Route path="/nosotros" element={<Nosotros />} />
              <Route path="/login" element={<Login />} />
              <Route path="/registro" element={<Registro />} />
              <Route path="/completar-cuenta" element={<CompletarCuenta />} />
              <Route path="/perfil" element={<Perfil />} />
              <Route
                path="/checkout"
                element={
                  featureCarrito ? (
                    <Checkout />
                  ) : (
                    <EmptyFeature mensaje="Checkout no disponible todavía." />
                  )
                }
              />
              <Route
                path="/checkout/confirmacion/:idPedido"
                element={
                  featureCarrito ? (
                    <Confirmacion />
                  ) : (
                    <EmptyFeature mensaje="Checkout no disponible todavía." />
                  )
                }
              />
              <Route
                path="/checkout/confirmacion"
                element={<Navigate to="/perfil" replace />}
              />
              <Route path="*" element={<NotFound />} />
            </Route>

            <Route path="/admin/login" element={<Navigate to="/login" replace />} />
            <Route path="/admin/unauthorized" element={<AdminLayout><UnauthorizedPage /></AdminLayout>} />

            {/* Admin: rutas de gestión (ADMIN + EMPLEADO en layout; permisos por ruta) */}
            <Route
              path="/admin"
              element={
              <ProtectedRoute roles={["ADMIN", "EMPLEADO"]}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminIndexRedirect />} />
              <Route
                path="dashboard"
                element={<ProtectedRoute roles={["ADMIN"]}><DashboardPage /></ProtectedRoute>}
              />
              <Route
                path="productos"
                element={<ProtectedRoute roles={["ADMIN"]}><ProductosPage /></ProtectedRoute>}
              />
              <Route
                path="productos/nuevo"
                element={<ProtectedRoute roles={["ADMIN"]}><ProductoFormPage /></ProtectedRoute>}
              />
              <Route
                path="productos/:id"
                element={<ProtectedRoute roles={["ADMIN"]}><ProductoDetallePage /></ProtectedRoute>}
              />
              <Route
                path="productos/:id/editar"
                element={<ProtectedRoute roles={["ADMIN"]}><ProductoDetallePage /></ProtectedRoute>}
              />
              <Route
                path="imagenes"
                element={<ProtectedRoute roles={["ADMIN"]}><ImagenesPage /></ProtectedRoute>}
              />
              {/* IMPORTADOR_ROUTES_START */}
              {IMPORTADOR_ENABLED && ImportadorPage ? (
                <>
                  <Route
                    path="importador"
                    element={<ProtectedRoute roles={["ADMIN"]}><ImportadorPage /></ProtectedRoute>}
                  />
                  <Route
                    path="importador/:id"
                    element={<ProtectedRoute roles={["ADMIN"]}><ImportadorPage /></ProtectedRoute>}
                  />
                </>
              ) : null}
              {/* IMPORTADOR_ROUTES_END */}
              <Route
                path="categorias"
                element={<ProtectedRoute roles={["ADMIN", "EMPLEADO"]}><CategoriasPage /></ProtectedRoute>}
              />
              <Route
                path="categorias/nueva"
                element={<ProtectedRoute roles={["ADMIN"]}><CategoriaFormPage /></ProtectedRoute>}
              />
              <Route
                path="categorias/:id/editar"
                element={<ProtectedRoute roles={["ADMIN"]}><CategoriaFormPage /></ProtectedRoute>}
              />
              <Route
                path="marcas"
                element={<ProtectedRoute roles={["ADMIN", "EMPLEADO"]}><MarcasPage /></ProtectedRoute>}
              />
              <Route
                path="atributos"
                element={<ProtectedRoute roles={["ADMIN", "EMPLEADO"]}><AtributosPage /></ProtectedRoute>}
              />
              <Route
                path="entregas"
                element={<ProtectedRoute roles={["ADMIN", "EMPLEADO"]}><EntregasPage /></ProtectedRoute>}
              />
              <Route path="inventario" element={<InventarioPage />} />
              <Route path="pedidos" element={<PedidosPage />} />
              <Route path="*" element={<NotFound admin />} />
            </Route>
          </Routes>
        </Suspense>
        </ErrorBoundary>

    </BrowserRouter>
  );
}
