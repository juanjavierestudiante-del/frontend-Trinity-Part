import { Eye, EyeOff, Mail, Lock, LogIn } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuthStore } from "../../store/auth.store";
import Button from "../../components/ui/Button/Button";
import Input from "../../components/ui/Input/Input";
import Alert from "../../components/ui/Alert/Alert";
import AuthShell from "../../components/ui/AuthShell/AuthShell";
import GoogleButton from "../../components/ui/GoogleButton/GoogleButton";
import { mensajeErrorApi } from "../../utils/apiError";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((state) => state.login);
  const googleLogin = useAuthStore((state) => state.googleLogin);
  const from = typeof location.state?.from === "string" ? location.state.from : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Completa email y contraseña.");
      return;
    }

    setLoading(true);
    login(email, password)
      .then((usuario) => {
        if (usuario.rol === "CLIENTE" && from) navigate(from);
        else if (usuario.rol === "ADMIN") navigate("/admin/dashboard");
        else if (usuario.rol === "EMPLEADO") navigate("/admin/pedidos");
        else navigate("/perfil");
      })
      .catch((err) => setError(mensajeErrorApi(err, "No se pudo iniciar sesión.")))
      .finally(() => setLoading(false));
  };

  const handleGoogle = async (credential) => {
    setError("");
    setGoogleLoading(true);
    try {
      const usuario = await googleLogin(credential);
      if (usuario.rol === "ADMIN") navigate("/admin/dashboard");
      else if (usuario.rol === "EMPLEADO") navigate("/admin/pedidos");
      else if (!usuario.telefono) navigate("/completar-cuenta");
      else if (from) navigate(from);
      else navigate("/perfil");
    } catch (err) {
      setError(mensajeErrorApi(err, "No se pudo iniciar sesión con Google."));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthShell
      compact
      title="Inicia sesión"
      badge="Acceso a tu cuenta"
      description="Entra a tu cuenta para revisar pedidos, retomar carritos y comprar más rápido."
      highlights={[
        "Consulta tus pedidos y direcciones guardadas sin perder el contexto.",
        "Recupera el carrito y continúa la compra en una superficie glass consistente.",
        "Aprovecha promociones y novedades desde tu cuenta personal.",
      ]}
      footer={
        <p className="text-center text-sm text-muted-strong">
          ¿No tienes cuenta?{" "}
          <Link to="/registro" className="font-semibold text-primary-dark hover:text-primary-dark hover:underline max-md:-my-3.5 max-md:inline-block max-md:py-3.5">
            Regístrate aquí
          </Link>
        </p>
      }
    >
      <form className="flex flex-col gap-4 lg:gap-5" onSubmit={handleSubmit} noValidate>
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@email.com"
          icon={<Mail size={18} />}
          tone="glass"
          id="login-email"
          name="email"
          required
          autoComplete="email"
        />

        <Input
          label="Contraseña"
          type={showPassword ? "text" : "password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          icon={<Lock size={18} />}
          tone="glass"
          id="login-password"
          name="password"
          required
          autoComplete="current-password"
          endAdornment={<button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} title={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} className="flex h-11 w-11 items-center justify-center rounded-md text-primary-dark hover:bg-glass/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-10 lg:w-10">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>}
        />

        {error && (
          <Alert type="danger">
            {error}
          </Alert>
        )}

        <Button type="submit" loading={loading} disabled={loading || googleLoading} className="order-2 w-full shadow-brand-lg lg:order-3" variant="primary" size="lg">
          <span className="inline-flex items-center gap-2">
            <LogIn className="hidden lg:block" size={20} />
            {loading ? "Ingresando..." : "Iniciar sesión"}
          </span>
        </Button>

        <div className="order-3 space-y-3 pt-1 lg:order-2">
          <div className="flex items-center gap-3 text-xs text-muted-strong before:h-px before:flex-1 before:bg-glass/50 after:h-px after:flex-1 after:bg-glass/50">o</div>
          <GoogleButton onCredential={handleGoogle} disabled={loading || googleLoading} />
        </div>
      </form>
    </AuthShell>
  );
}
