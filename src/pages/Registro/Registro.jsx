import { Eye, EyeOff, Lock, Mail, Phone, User, UserPlus } from "lucide-react";
import Input from "../../components/ui/Input/Input";
import Button from "../../components/ui/Button/Button";
import Alert from "../../components/ui/Alert/Alert";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuthStore } from "../../store/auth.store";
import AuthShell from "../../components/ui/AuthShell/AuthShell";
import GoogleButton from "../../components/ui/GoogleButton/GoogleButton";
import { mensajeErrorApi } from "../../utils/apiError";

const normalizarTelefonoBolivia = (valor) => {
  const limpio = valor.replace(/[\s-]/g, "");
  const match = /^(?:\+?591)?(\d{8})$/.exec(limpio);
  return match ? `+591${match[1]}` : null;
};

export default function Registro() {
  const navigate = useNavigate();
  const register = useAuthStore((state) => state.register);
  const googleLogin = useAuthStore((state) => state.googleLogin);

  const [formData, setFormData] = useState({
    nombre: "",
    apellido: "",
    email: "",
    telefono: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [visible, setVisible] = useState({ password: false, confirm: false });

  const evaluarPassword = (password) => {
    let fuerza = 0;
    if (password.length >= 8) fuerza++;
    if (/[A-Z]/.test(password)) fuerza++;
    if (/[a-z]/.test(password)) fuerza++;
    if (/[0-9]/.test(password)) fuerza++;
    if (/[^A-Za-z0-9]/.test(password)) fuerza++;

    if (fuerza <= 2) {
      return { texto: "Baja", colorTexto: "text-secondary-strong", colorBarra: "bg-gradient-rose", ancho: "33%" };
    }
    if (fuerza <= 4) {
      return { texto: "Media", colorTexto: "text-primary-dark", colorBarra: "bg-primary", ancho: "66%" };
    }
    return { texto: "Alta", colorTexto: "text-primary-dark", colorBarra: "bg-gradient-to-r from-primary to-gradient-rose", ancho: "100%" };
  };

  const seguridadPassword = evaluarPassword(formData.password);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const errors = {};
    if (!formData.nombre.trim()) errors.nombre = "Ingresa tu nombre.";
    if (!formData.apellido.trim()) errors.apellido = "Ingresa tu apellido.";
    if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) errors.email = "Ingresa un correo válido.";
    if (!normalizarTelefonoBolivia(formData.telefono)) errors.telefono = "Usa un número boliviano válido (8 dígitos).";
    if (formData.password.length < 8 || formData.password.length > 72) {
      errors.password = "Usa entre 8 y 72 caracteres.";
    } else if (!/(?=.*[A-Za-z])(?=.*\d)/.test(formData.password)) {
      errors.password = "La contraseña debe incluir al menos una letra y un número.";
    }
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Las contraseñas no coinciden.";
    }
    setFieldErrors(errors);
    const firstError = Object.keys(errors)[0];
    if (firstError) {
      requestAnimationFrame(() => document.getElementById(`register-${firstError}`)?.focus());
      return;
    }
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await register({
        nombre: formData.nombre,
        apellido: formData.apellido,
        email: formData.email,
        telefono: normalizarTelefonoBolivia(formData.telefono),
        password: formData.password,
      });
      navigate("/perfil");
    } catch (err) {
      setError(mensajeErrorApi(err, "Error al registrar usuario."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogle = async (credential) => {
    setError("");
    setGoogleLoading(true);
    try {
      const usuario = await googleLogin(credential);
      if (usuario.rol === "ADMIN") navigate("/admin/dashboard");
      else if (usuario.rol === "EMPLEADO") navigate("/admin/pedidos");
      else if (!usuario.telefono) navigate("/completar-cuenta");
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
      title="Crea tu cuenta"
      badge="Nuevo cliente"
      description="Registrarte te permite guardar tus datos, seguir pedidos y volver a comprar sin repetir pasos."
      highlights={[
        "Guarda tu información de envío y acelera el checkout futuro.",
        "Sigue el estado de tus compras desde un perfil unificado.",
        "Recibe una experiencia visual coherente con el resto de la tienda.",
      ]}
      footer={
        <p className="text-center text-sm text-muted-strong">
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" className="font-semibold text-primary-dark hover:text-primary-dark hover:underline max-md:-my-3.5 max-md:inline-block max-md:py-3.5">
            Inicia sesión aquí
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 lg:gap-5" noValidate>
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          <Input
            label="Nombre"
            type="text"
            name="nombre"
            value={formData.nombre}
            onChange={handleChange}
            placeholder="Tu nombre"
            icon={<User size={18} />}
            tone="glass"
            id="register-nombre"
            required
            autoComplete="given-name"
            error={fieldErrors.nombre}
          />
          <Input
            label="Apellido"
            type="text"
            name="apellido"
            value={formData.apellido}
            onChange={handleChange}
            placeholder="Tu apellido"
            icon={<User size={18} />}
            tone="glass"
            id="register-apellido"
            required
            autoComplete="family-name"
            error={fieldErrors.apellido}
          />
        </div>

        <Input
          label="Correo electrónico"
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="tu@email.com"
          icon={<Mail size={18} />}
          tone="glass"
          id="register-email" required autoComplete="email" error={fieldErrors.email}
        />
        <Input label="Teléfono" type="tel" name="telefono" value={formData.telefono} onChange={handleChange} placeholder="71234567" icon={<Phone size={18} />} tone="glass" id="register-telefono" required autoComplete="tel" inputMode="tel" error={fieldErrors.telefono} />

        <div>
          <Input
            label="Contraseña"
            type={visible.password ? "text" : "password"}
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="••••••••"
            icon={<Lock size={18} />}
            tone="glass"
            id="register-password" required autoComplete="new-password" error={fieldErrors.password}
            helperText="Mínimo 8 caracteres, al menos una letra y un número."
            helperTextClassName="lg:hidden"
            endAdornment={<button type="button" onClick={() => setVisible((state) => ({ ...state, password: !state.password }))} aria-label={visible.password ? "Ocultar contraseña" : "Mostrar contraseña"} title={visible.password ? "Ocultar contraseña" : "Mostrar contraseña"} className="flex h-11 w-11 items-center justify-center rounded-md text-primary-dark hover:bg-glass/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-10 lg:w-10">{visible.password ? <EyeOff size={18} /> : <Eye size={18} />}</button>}
          />
          {formData.password && (
            <div className="mt-3 hidden rounded-2xl border border-glass/35 bg-glass/15 p-4 shadow-sm backdrop-blur-md lg:block">
              <p className={`text-sm font-semibold ${seguridadPassword.colorTexto}`}>
                Seguridad: {seguridadPassword.texto}. Mínimo 8 caracteres, con letra y número.
              </p>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-glass/35">
                <div className={`h-full transition-all duration-300 ${seguridadPassword.colorBarra}`} style={{ width: seguridadPassword.ancho }} />
              </div>
            </div>
          )}
        </div>

        <Input
          label="Confirmar contraseña"
          type={visible.confirm ? "text" : "password"}
          name="confirmPassword"
          value={formData.confirmPassword}
          onChange={handleChange}
          placeholder="••••••••"
          icon={<Lock size={18} />}
          tone="glass"
          id="register-confirmPassword" required autoComplete="new-password" error={fieldErrors.confirmPassword}
          endAdornment={<button type="button" onClick={() => setVisible((state) => ({ ...state, confirm: !state.confirm }))} aria-label={visible.confirm ? "Ocultar confirmación" : "Mostrar confirmación"} title={visible.confirm ? "Ocultar confirmación" : "Mostrar confirmación"} className="flex h-11 w-11 items-center justify-center rounded-md text-primary-dark hover:bg-glass/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-10 lg:w-10">{visible.confirm ? <EyeOff size={18} /> : <Eye size={18} />}</button>}
        />

        {error && (
          <Alert type="danger">
            {error}
          </Alert>
        )}

        <Button type="submit" loading={isSubmitting} disabled={isSubmitting || googleLoading} variant="primary" size="lg" className="order-2 flex w-full items-center justify-center gap-2 shadow-brand-lg lg:order-3">
          <UserPlus className="hidden lg:block" size={20} />
          Registrarse
        </Button>

        <div className="order-3 space-y-3 pt-1 lg:order-2">
          <div className="flex items-center gap-3 text-xs text-muted-strong before:h-px before:flex-1 before:bg-glass/50 after:h-px after:flex-1 after:bg-glass/50">o</div>
          <GoogleButton onCredential={handleGoogle} disabled={isSubmitting || googleLoading} />
        </div>
      </form>
    </AuthShell>
  );
}
