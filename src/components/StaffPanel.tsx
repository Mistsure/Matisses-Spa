import React, { useState } from "react";
import { Users, UserPlus, CheckCircle, XCircle, ShieldCheck, Smile, Trash2, Copy, Check, Info, Share2 } from "lucide-react";
import { Stylist } from "../types";

interface StaffPanelProps {
  stylists: Stylist[];
  onToggleStylist: (id: string) => Promise<boolean>;
  onAddStylist: (name: string, specialty: 'Estilista' | 'Cosmiatra' | 'Manicurista' | 'Barbero' | 'Masajista', dni: string) => Promise<boolean>;
  onDeleteStylist: (id: string) => Promise<boolean>;
}

export default function StaffPanel({ stylists, onToggleStylist, onAddStylist, onDeleteStylist }: StaffPanelProps) {
  const [nameInput, setNameInput] = useState("");
  const [dniInput, setDniInput] = useState("");
  const [specialtyInput, setSpecialtyInput] = useState<'Estilista' | 'Cosmiatra' | 'Manicurista' | 'Barbero' | 'Masajista'>("Estilista");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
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
    const url = getPublicUrl();
    const fallbackCopy = (text: string) => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try {
        document.execCommand("copy");
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
      } catch (err) {
        console.error("Fallback copy failed", err);
      }
      document.body.removeChild(ta);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url)
        .then(() => {
          setCopiedLink(true);
          setTimeout(() => setCopiedLink(false), 2500);
        })
        .catch(() => {
          fallbackCopy(url);
        });
    } else {
      fallbackCopy(url);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const name = nameInput.trim();
    const dni = dniInput.trim();

    if (!name) {
      setError("Por favor, ingrese el nombre del estilista.");
      return;
    }

    if (!dni) {
      setError("Por favor, ingrese el DNI del estilista.");
      return;
    }

    if (dni.length < 8) {
      setError("El DNI de verificación debe tener al menos 8 dígitos.");
      return;
    }

    if (stylists.some(s => s.name.toLowerCase() === name.toLowerCase())) {
      setError(`El estilista "${name}" ya se encuentra registrado.`);
      return;
    }

    if (stylists.some(s => s.dni === dni)) {
      setError(`Ya existe un colaborador registrado con el DNI ${dni}.`);
      return;
    }

    setSubmitting(true);
    try {
      const ok = await onAddStylist(name, specialtyInput, dni);
      if (ok) {
        setSuccess(`¡Personal de spa '${name}' registrado exitosamente! Su código de acceso es su DNI.`);
        setNameInput("");
        setDniInput("");
        setSpecialtyInput("Estilista");
      } else {
        setError("Error al guardar personal en la base de datos.");
      }
    } catch (err) {
      setError("Error inesperado en el servidor.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="staff-container">
      {/* Add Staff form */}
      <div className="lg:col-span-5 bg-panel-bg rounded-2xl shadow-sm border border-border-dark p-6 md:p-8" id="add-staff-card">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-gold-light border border-gold-border rounded-xl text-gold">
            <UserPlus className="w-6 h-6 text-gold" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white font-serif">Agregar Personal</h2>
            <p className="text-xs text-text-muted">Registra un nuevo colaborador en tu negocio</p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 bg-rose-955 text-rose-200 border border-rose-800 rounded-xl text-xs mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="p-3.5 bg-gold-light text-gold border border-gold-border rounded-xl text-xs mb-4 flex items-center gap-2">
            <Smile className="w-4 h-4 text-gold shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
              Nombre Completo <span className="text-gold">*</span>
            </label>
            <input
              id="new-staff-name"
              type="text"
              placeholder="Ej. Sofía Alva"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-3 text-text-bone focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
              DNI del Colaborador (Código de Acceso) <span className="text-gold">*</span>
            </label>
            <input
              id="new-staff-dni"
              type="text"
              placeholder="Ej. 70123456"
              value={dniInput}
              onChange={(e) => setDniInput(e.target.value.replace(/\D/g, "").slice(0, 12))}
              className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-3 text-text-bone focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition font-mono"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
              Especialidad / Perfil <span className="text-gold">*</span>
            </label>
            <select
              id="new-staff-specialty"
              value={specialtyInput}
              onChange={(e) => setSpecialtyInput(e.target.value as any)}
              className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-3 text-text-bone focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
              required
            >
              <option value="Estilista" className="bg-[#111]">Estilista (Corte/Styling)</option>
              <option value="Cosmiatra" className="bg-[#111]">Cosmiatra (Facial/Rostro)</option>
              <option value="Manicurista" className="bg-[#111]">Manicurista (Uñas/Manos)</option>
              <option value="Barbero" className="bg-[#111]">Barbero (Estilo Caballero)</option>
              <option value="Masajista" className="bg-[#111]">Masajista (Corporal/Espalda)</option>
            </select>
          </div>

          <button
            id="btn-add-staff"
            type="submit"
            disabled={submitting}
            className="w-full bg-gold hover:bg-gold-hover text-black rounded-sm py-3.5 font-bold uppercase tracking-[0.1em] transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
          >
            {submitting ? (
              <span className="inline-block animate-spin rounded-full h-4 w-4 border-t-2 border-r-2 border-black"></span>
            ) : null}
            Registrar de Inmediato
          </button>
        </form>

        <div className="mt-6 p-4 bg-charcoal rounded-xl border border-border-dark text-xs text-text-muted leading-relaxed">
          <ShieldCheck className="w-5 h-5 text-gold mb-2" />
          Los estilistas ingresados aparecerán disponibles de inmediato en los paneles de tickets de los trabajadores del SPA. El administrador de caja puede suspenderlos temporalmente cuando terminen su jornada.
        </div>

        {/* 📢 COMPARTIR ENLACE PÚBLICO CON ESTILISTAS */}
        <div className="mt-6 p-5 bg-amber-955/15 border border-gold/15 rounded-2xl text-xs space-y-3.5" id="share-link-section">
          <div className="flex items-center gap-2 text-gold">
            <Share2 className="w-4.5 h-4.5" />
            <h3 className="font-extrabold uppercase tracking-wider text-[11px] text-white">
              Enlace de Acceso para tu Personal
            </h3>
          </div>
          
          <p className="text-text-muted text-[11px] leading-relaxed">
            Para que tus estilistas puedan ingresar desde sus propios teléfonos celulares, debes enviarles este <strong>Enlace Público de Producción</strong>. 
          </p>
          
          <p className="text-amber-200/90 text-[10.5px] leading-relaxed bg-amber-950/20 p-2.5 rounded-xl border border-gold/5">
            ⚠️ <strong>Importante:</strong> Si les pasas el enlace privado de tu navegador actual (que dice <code className="font-mono text-white bg-charcoal px-1 py-0.5 rounded">-dev-</code>), a tus trabajadores les aparecerá un error de Google indicando que no tienen acceso de desarrollador.
          </p>

          <div className="flex flex-col gap-2 bg-[#0C0904] p-3 rounded-xl border border-border-dark">
            <span className="font-mono text-gold/90 font-semibold break-all text-[11px] py-1 select-all">
              {getPublicUrl()}
            </span>
            
            <button
              type="button"
              onClick={handleCopyLink}
              className={`w-full py-2.5 rounded-lg text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer ${
                copiedLink 
                  ? "bg-emerald-600 text-white" 
                  : "bg-gold hover:bg-gold-hover text-black shadow-md"
              }`}
            >
              {copiedLink ? <Check className="w-4 h-4 animate-bounce" /> : <Copy className="w-4 h-4" />}
              {copiedLink ? "¡Copiado con Éxito!" : "Copiar Enlace para Compartir"}
            </button>
          </div>
          <p className="text-[10px] text-text-muted/65 text-center">
            🚀 Compártelo a tus estilistas por WhatsApp o SMS. Una vez dentro, podrán autogestionar sus tickets ingresando su DNI registrado.
          </p>
        </div>
      </div>

      {/* Staff directory list */}
      <div className="lg:col-span-7 bg-panel-bg rounded-2xl shadow-sm border border-border-dark p-6 md:p-8" id="staff-list-card">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gold-light border border-gold-border rounded-xl text-gold">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white font-serif">Directorio del Personal ({stylists.length})</h2>
              <p className="text-xs text-text-muted">Administra los accesos de los proveedores de servicios del spa</p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {stylists.map(s => {
            return (
              <div
                key={s.id}
                className={`flex items-center justify-between p-4 rounded-xl border transition ${
                  s.isActive 
                    ? "bg-[#0D0D0D] border-border-dark" 
                    : "bg-[#080808] border-border-dark opacity-50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-full font-bold text-xs ${
                    s.isActive 
                      ? "bg-gold text-black" 
                      : "bg-charcoal text-text-muted border border-border-dark"
                  }`}>
                    {s.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{s.name}</h4>
                    <p className="text-[11px] text-text-muted font-medium">
                      Especialidad: {s.specialty} <span className="text-text-darker mx-1.5">•</span> Código DNI: <span className="font-mono text-gold font-bold">{s.dni}</span>
                    </p>
                  </div>
                </div>

                 <div className="flex items-center gap-3">
                  {/* Status Badge */}
                  <span className={`inline-flex items-center gap-1.5 text-[10px] uppercase font-extrabold tracking-wider px-2.5 py-0.5 rounded-full ${
                    s.isActive 
                      ? "bg-gold-light text-gold border border-gold-border" 
                      : "bg-[#222] text-[#888]"
                  }`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${s.isActive ? "bg-gold" : "bg-text-darker"}`}></span>
                    {s.isActive ? "Activo" : "Suspendido"}
                  </span>

                  {/* Toggle Button */}
                  <button
                    id={`btn-toggle-staff-${s.id}`}
                    onClick={() => onToggleStylist(s.id)}
                    className={`px-3 py-1.5 text-xs rounded-lg font-bold cursor-pointer transition ${
                      s.isActive 
                        ? "bg-charcoal text-[#E5E1DA] border border-border-mid hover:bg-[#202020]" 
                        : "bg-gold hover:bg-gold-hover text-black"
                    }`}
                  >
                    {s.isActive ? "Desactivar" : "Activar"}
                  </button>

                  {/* Inline Delete Button with confirmation */}
                  {deletingId === s.id ? (
                    <div className="flex items-center gap-1 bg-[#150F0F] p-1 rounded-lg border border-red-500/30 animate-fadeIn">
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await onDeleteStylist(s.id);
                          if (ok) {
                            setSuccess(`Colaborador ${s.name} eliminado de los registros.`);
                            setDeletingId(null);
                          } else {
                            setError(`No se pudo eliminar a ${s.name}.`);
                            setDeletingId(null);
                          }
                        }}
                        className="px-2 py-1 text-[10px] bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-md transition cursor-pointer"
                      >
                        Sí, Borrar
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingId(null)}
                        className="px-2 py-1 text-[10px] bg-[#222] hover:bg-[#333] text-gray-300 font-bold rounded-md transition cursor-pointer"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      id={`btn-delete-staff-${s.id}`}
                      type="button"
                      onClick={() => {
                        setSuccess(null);
                        setError(null);
                        setDeletingId(s.id);
                      }}
                      title="Eliminar permanentemente"
                      className="p-1.5 rounded-lg bg-charcoal hover:bg-rose-950/40 text-[#888] hover:text-rose-400 border border-border-dark hover:border-red-900/40 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {stylists.length === 0 && (
            <div className="text-center py-12 text-text-muted text-sm">
              No hay personal registrado. Por favor ingrese el primer estilista a la izquierda.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
