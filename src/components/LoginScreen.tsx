import React, { useState } from "react";
import { Sparkles, Key, User, Shield, Check, Lock, ChevronRight, UserPlus, Copy, AlertCircle } from "lucide-react";

interface LoginScreenProps {
  onLoginSuccess: (user: { id: string; name: string; username?: string; dni?: string; role: 'receptionist' | 'stylist'; specialty?: string }) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [activeMode, setActiveMode] = useState<'reception_login' | 'reception_register' | 'stylist_login'>('reception_login');
  const [copiedLink, setCopiedLink] = useState(false);

  const getPublicUrl = () => {
    const hostname = window.location.hostname;
    if (hostname.includes("-dev-")) {
      return `https://${hostname.replace("-dev-", "-pre-")}`;
    }
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return `http://${window.location.host}`;
    }
    return window.location.origin;
  };

  const handleCopyLink = () => {
    const publicUrl = getPublicUrl();
    const fallbackCopy = (text: string) => {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
      } catch (err) {
        console.error('Fallback copy failed', err);
      }
      document.body.removeChild(textArea);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(publicUrl).then(() => {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
      }).catch(() => {
        fallbackCopy(publicUrl);
      });
    } else {
      fallbackCopy(publicUrl);
    }
  };
  
  // Reception fields
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  
  // Stylist fields  
  const [stylistDni, setStylistDni] = useState("");
  
  // Status feedback
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleReceptionLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    
    try {
      const response = await fetch("/api/receptionists/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      
      const data = await response.json();
      if (response.ok) {
        onLoginSuccess(data.user);
      } else {
        setError(data.error || "Credenciales incorrectas de recepción.");
      }
    } catch (err) {
      setError("Error de red al conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  const handleReceptionRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    
    try {
      const response = await fetch("/api/receptionists/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, name, password })
      });
      
      const data = await response.json();
      if (response.ok) {
        setSuccess("Cuenta de recepción creada de forma segura.");
        // Log in immediately
        setTimeout(() => {
          onLoginSuccess({
            id: data.receptionist.id,
            name: data.receptionist.name,
            username: data.receptionist.username,
            role: 'receptionist'
          });
        }, 1200);
      } else {
        setError(data.error || "No se pudo crear la cuenta.");
      }
    } catch (err) {
      setError("Error de red. Inténtelo más tarde.");
    } finally {
      setLoading(false);
    }
  };

  const handleStylistLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    
    try {
      const response = await fetch("/api/stylists/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dni: stylistDni })
      });
      
      const data = await response.json();
      if (response.ok) {
        onLoginSuccess(data.user);
      } else {
        setError(data.error || "El DNI ingresado no está registrado o el colaborador está suspendido.");
      }
    } catch (err) {
      setError("Error al validar el DNI del estilista.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg text-text-bone flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden" id="login-container">
      {/* Decorative ambient spots */}
      <div className="absolute top-[-10%] left-[-10%] w-[40rem] h-[40rem] rounded-full bg-[#C5A059]/5 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] rounded-full bg-[#C5A059]/3 blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-md" id="login-panel-box">
        {/* Brand identity header */}
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 bg-charcoal text-gold rounded-2xl items-center justify-center border border-gold-border shadow-lg mb-4 animate-pulse">
            <Sparkles className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-extrabold font-serif tracking-tight text-white italic">
            Matisses Spa
          </h1>
          <p className="text-xs text-text-muted mt-1.5 uppercase tracking-[0.15em] font-medium">
            Control de Caja y Acceso de Colaboradores
          </p>
        </div>

        {/* Card Panel */}
        <div className="bg-panel-bg rounded-2xl shadow-xl border border-border-dark py-8 px-6 md:px-8 relative z-10">
          
          {/* Internal Role Selection Tabs */}
          <div className="flex bg-[#0A0A0A] rounded-xl p-1 mb-6 border border-border-dark/60 gap-1">
            <button
              onClick={() => {
                setActiveMode('reception_login');
                setError(null);
                setSuccess(null);
              }}
              className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeMode === 'reception_login' || activeMode === 'reception_register'
                  ? "bg-charcoal text-gold border border-gold/10 shadow-sm"
                  : "text-text-muted hover:text-white"
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Recepción (Caja)
            </button>
            <button
              onClick={() => {
                setActiveMode('stylist_login');
                setError(null);
                setSuccess(null);
              }}
              className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeMode === 'stylist_login'
                  ? "bg-charcoal text-gold border border-gold/10 shadow-sm"
                  : "text-text-muted hover:text-white"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Estilistas (DNI)
            </button>
          </div>

          {/* Feedback alerts */}
          {error && (
            <div className="p-3.5 bg-rose-955 text-rose-200 border border-rose-800 rounded-xl text-xs mb-5 animate-fadeIn">
              {error}
            </div>
          )}

          {success && (
            <div className="p-3.5 bg-gold-light text-gold border border-gold-border rounded-xl text-xs mb-5 animate-fadeIn flex items-center gap-2 font-semibold">
              <Check className="w-4 h-4 text-gold shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {/* MODE A: RECEPTION LOGIN */}
          {activeMode === 'reception_login' && (
            <form onSubmit={handleReceptionLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  Usuario de Recepción
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Ej. admin"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-charcoal border border-border-mid rounded-xl pl-10 pr-4 py-3 text-text-bone text-sm focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
                    required
                  />
                  <User className="w-4 h-4 text-text-darker absolute left-3.5 top-3.5" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  Contraseña
                </label>
                <div className="relative">
                  <input
                    type="password"
                    placeholder="Contraseña del cajero"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-charcoal border border-border-mid rounded-xl pl-10 pr-4 py-3 text-text-bone text-sm focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
                    required
                  />
                  <Lock className="w-4 h-4 text-text-darker absolute left-3.5 top-3.5" />
                </div>
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMode('reception_register');
                      setError(null);
                    }}
                    className="text-[10px] text-gold hover:underline font-bold"
                  >
                    ¿Crear nueva cuenta de recepción?
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gold hover:bg-gold-hover text-black font-extrabold uppercase py-3.5 px-4 text-xs tracking-wider rounded-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <span className="h-4 w-4 border-2 border-t-transparent border-black rounded-full animate-spin"></span>
                ) : (
                  <>
                    Acceder al Spa
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* MODE B: RECEPTION REGISTER */}
          {activeMode === 'reception_register' && (
            <form onSubmit={handleReceptionRegister} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  placeholder="Ej. Carmen Santos Ruiz"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-3 text-text-bone text-sm focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  Nombre de Usuario (Login)
                </label>
                <input
                  type="text"
                  placeholder="Ej. carmen.matisses"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ""))}
                  className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-3 text-text-bone text-sm focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  Establecer Contraseña ACCESO
                </label>
                <input
                  type="password"
                  placeholder="Contraseña mínimo 4 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-3 text-text-bone text-sm focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
                  minLength={4}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#E5E1DA]/15 hover:bg-[#E5E1DA]/20 text-white border border-border-mid font-extrabold uppercase py-3 px-4 text-xs tracking-wider rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <UserPlus className="w-4 h-4 text-gold" />
                Registrar Cuenta y Entrar
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveMode('reception_login');
                    setError(null);
                  }}
                  className="text-[10px] text-text-muted hover:text-gold hover:underline font-bold"
                >
                  Regresar a Iniciar Sesión (Caja)
                </button>
              </div>
            </form>
          )}

          {/* MODE C: STYLIST DNI VERIFICATION LOGIN */}
          {activeMode === 'stylist_login' && (
            <form onSubmit={handleStylistLogin} className="space-y-4">
              <div className="bg-charcoal px-3 py-3 rounded-lg border border-gold-border/20 text-[11px] text-gold/80 leading-relaxed mb-1">
                🔓 Como estilista, tu identificador y contraseña de acceso para registrar servicios es únicamente tu número de <strong>DNI</strong>.
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  Ingresa tu Código de Verificación (DNI)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={12}
                    placeholder="Escribe tu DNI"
                    value={stylistDni}
                    onChange={(e) => setStylistDni(e.target.value.replace(/\D/g, ""))}
                    className="w-full bg-charcoal border border-border-mid rounded-xl pl-10 pr-4 py-3 text-text-bone text-sm focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold font-mono tracking-widest text-center"
                    required
                  />
                  <Key className="w-4 h-4 text-gold absolute left-3.5 top-3.5" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gold hover:bg-gold-hover text-black font-extrabold uppercase py-3.5 px-4 text-xs tracking-wider rounded-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <span className="h-4 w-4 border-2 border-t-transparent border-black rounded-full animate-spin"></span>
                ) : (
                  <>
                    Confirmar Código
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="text-center text-[10px] text-text-muted/70 leading-relaxed pt-2">
                ¿Aún no estás inscrito? Pídele al recepcionista de caja que te registre con tu DNI en el panel "Configurar Personal" para poder registrar y comisionar tus servicios.
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
