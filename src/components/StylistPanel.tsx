import React, { useState, useEffect } from "react";
import { Scissors, User, DollarSign, FileText, Check, Search, PlusCircle, Sparkles } from "lucide-react";
import { Ticket, ClientProfile, Stylist, Service } from "../types";

interface StylistPanelProps {
  tickets: Ticket[];
  clients: ClientProfile[];
  stylists: Stylist[];
  onAddTicket: (ticketData: {
    dni: string;
    clientName: string;
    stylist: string;
    serviceName: string;
    price: number;
  }) => Promise<boolean>;
  loggedStylist?: { id: string; name: string; specialty?: string; dni?: string } | null;
  services: Service[];
  onAddService: (category: string, name: string, price: number) => Promise<boolean>;
}

export default function StylistPanel({
  tickets,
  clients,
  stylists,
  onAddTicket,
  loggedStylist,
  services,
  onAddService
}: StylistPanelProps) {
  const [selectedStylist, setSelectedStylist] = useState<string>(loggedStylist ? loggedStylist.name : "");
  const [dni, setDni] = useState<string>("");
  const [clientName, setClientName] = useState<string>("");
  const [serviceCategory, setServiceCategory] = useState<string>("Peluquería / Cabello");
  const [selectedPresetService, setSelectedPresetService] = useState<string>("");
  const [customService, setCustomService] = useState<string>("");
  const [price, setPrice] = useState<string>("");

  const [isNewClient, setIsNewClient] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Quick service creation states
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickServiceName, setQuickServiceName] = useState("");
  const [quickServicePrice, setQuickServicePrice] = useState("");
  const [quickAddError, setQuickAddError] = useState<string | null>(null);
  const [quickAddSuccess, setQuickAddSuccess] = useState<string | null>(null);

  // Sync selected stylist with login
  const loggedName = loggedStylist?.name || "";
  useEffect(() => {
    if (loggedName) {
      setSelectedStylist(loggedName);
    }
  }, [loggedName]);

  // Active stylists
  const activeStylists = stylists.filter(s => s.isActive);

  // Convert dyn services into a categorized Map, falling back to static presets if services prop is empty
  const getCategorizedPresets = () => {
    if (!services || services.length === 0) {
      return {
        "Peluquería / Cabello": [
          { name: "Corte de Cabello Dama", price: 65 },
          { name: "Corte de Cabello Caballero", price: 45 },
          { name: "Lavado de Cabello", price: 15 },
          { name: "Peinado / Ondas", price: 40 },
          { name: "Tinte Completo", price: 120 },
          { name: "Tratamiento de Keratina", price: 180 },
        ],
        "Masajes / Spa": [
          { name: "Masaje Relajante Completo (50 min)", price: 100 },
          { name: "Masaje de Espalda y Cuello (25 min)", price: 60 },
          { name: "Masaje con Piedras Calientes", price: 130 },
        ],
        "Cosmiatría / Rostro": [
          { name: "Limpieza Facial Profunda", price: 110 },
          { name: "Mascarilla Hidratante Colágeno", price: 45 },
          { name: "Exfoliación Facial Express", price: 50 },
        ],
        "Uñas (Manos & Pies)": [
          { name: "Manicure Spa", price: 35 },
          { name: "Pedicure Spa", price: 45 },
          { name: "Esmaltado Permanente", price: 50 },
        ],
        "Otros / Especial": []
      };
    }
    const grouped: { [category: string]: { name: string; price: number }[] } = {};
    services.forEach(s => {
      if (!grouped[s.category]) {
        grouped[s.category] = [];
      }
      grouped[s.category].push({ name: s.name, price: s.price });
    });
    return grouped;
  };

  const servicePresets = getCategorizedPresets();

  // Quick service registration from the stylist terminal
  const handleQuickAddService = async (e: React.MouseEvent) => {
    e.preventDefault();
    setQuickAddError(null);
    setQuickAddSuccess(null);

    if (!quickServiceName.trim()) {
      setQuickAddError("Escriba un nombre para el servicio.");
      return;
    }
    const finalPrice = Number(quickServicePrice);
    if (isNaN(finalPrice) || finalPrice <= 0) {
      setQuickAddError("Escriba un precio válido mayor a 0.");
      return;
    }

    if (serviceCategory === "Otro") {
      setQuickAddError("Por favor, seleccione una categoría de la lista.");
      return;
    }

    const success = await onAddService(serviceCategory, quickServiceName.trim(), finalPrice);
    if (success) {
      setQuickAddSuccess(`¡Servicio agregado exitosamente!`);
      // Update form choices & close form
      setSelectedPresetService(quickServiceName.trim());
      setPrice(String(finalPrice));
      setQuickServiceName("");
      setQuickServicePrice("");
      setTimeout(() => {
        setShowQuickAdd(false);
        setQuickAddSuccess(null);
      }, 1500);
    } else {
      setQuickAddError("Error al registrar el servicio. Podría ser un duplicado.");
    }
  };

  // Synchronously set initial category if categories list doesn't include active category
  useEffect(() => {
    const keys = Object.keys(servicePresets);
    if (keys.length > 0 && !keys.includes(serviceCategory) && serviceCategory !== "Otro") {
      setServiceCategory(keys[0]);
    }
  }, [services]);

  // Perform DNI lookup whenever DNI input changes
  useEffect(() => {
    const cleanDni = dni.trim();
    if (cleanDni.length >= 6) {
      const existingClient = clients.find(c => c.dni === cleanDni);
      if (existingClient) {
        setClientName(existingClient.name);
        setIsNewClient(false);
      } else {
        // Only clear if the previous state was a found client, to let user type
        if (!isNewClient) {
          setClientName("");
          setIsNewClient(true);
        }
      }
    } else {
      setIsNewClient(true);
    }
  }, [dni, clients]);

  // Set default preset if category changes
  useEffect(() => {
    if (serviceCategory !== "Otro") {
      const presets = servicePresets[serviceCategory];
      if (presets && presets.length > 0) {
        setSelectedPresetService(presets[0].name);
        setPrice(String(presets[0].price));
      }
    } else {
      setSelectedPresetService("");
      setPrice("");
    }
  }, [serviceCategory]);

  // Update price when preset service changes
  const handlePresetChange = (presetName: string) => {
    setSelectedPresetService(presetName);
    const presets = servicePresets[serviceCategory];
    const found = presets?.find(p => p.name === presetName);
    if (found) {
      setPrice(String(found.price));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!selectedStylist) {
      setMessage({ type: "error", text: "Por favor, seleccione su nombre de estilista." });
      return;
    }

    if (!dni.trim() || dni.length < 8) {
      setMessage({ type: "error", text: "Ingrese un DNI válido (mínimo 8 dígitos)." });
      return;
    }

    if (!clientName.trim()) {
      setMessage({ type: "error", text: "Ingrese el nombre del cliente para identificar el ticket." });
      return;
    }

    const finalServiceName = serviceCategory === "Otro" ? customService.trim() : selectedPresetService;
    if (!finalServiceName) {
      setMessage({ type: "error", text: "Describa el servicio realizado." });
      return;
    }

    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      setMessage({ type: "error", text: "Ingrese un precio válido mayor a cero." });
      return;
    }

    setSubmitting(true);
    try {
      const success = await onAddTicket({
        dni: dni.trim(),
        clientName: clientName.trim(),
        stylist: selectedStylist,
        serviceName: finalServiceName,
        price: numPrice
      });

      if (success) {
        setMessage({
          type: "success",
          text: `¡Ticket registrado! S/ ${numPrice.toFixed(2)} por "${finalServiceName}" enviado a recepción de inmediato.`
        });
        // Reset service selection, but KEEP stylist name for convenience!
        setDni("");
        setClientName("");
        setCustomService("");
        // Set first preset of active category
        const currentCategoryPresets = servicePresets[Object.keys(servicePresets)[0]];
        setServiceCategory(Object.keys(servicePresets)[0]);
        setSelectedPresetService(currentCategoryPresets[0].name);
        setPrice(String(currentCategoryPresets[0].price));
      } else {
        setMessage({ type: "error", text: "Error de red al sincronizar con recepción. Intente nuevamente." });
      }
    } catch (err) {
      setMessage({ type: "error", text: "Sucedió un error inesperado al procesar el ticket." });
    } finally {
      setSubmitting(false);
    }
  };

  // Get tickets created today by this stylist
  const stylistTodayTickets = tickets.filter(
    t => t.stylist === selectedStylist && 
    new Date(t.timestamp).toDateString() === new Date().toDateString()
  ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="stylist-container">
      {/* Form Card */}
      <div className="lg:col-span-7 bg-panel-bg rounded-2xl shadow-sm border border-border-dark p-6 md:p-8" id="stylist-form-card">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-gold-light border border-gold-border rounded-xl text-gold">
            <Scissors className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white font-serif">Registrar Nuevo Servicio</h2>
            <p className="text-xs text-text-muted">Pasa tu ticket digital al panel principal de recepción</p>
          </div>
        </div>

        {message && (
          <div
            id="ticket-status-alert"
            className={`p-4 rounded-xl mb-6 text-sm flex items-start gap-2.5 animate-fadeIn ${
              message.type === "success" 
                ? "bg-gold-light text-gold border border-gold-border" 
                : "bg-rose-955 text-rose-200 border border-rose-800"
            }`}
          >
            {message.type === "success" ? (
              <Check className="w-5 h-5 shrink-0 mt-0.5 text-gold" />
            ) : (
              <div className="w-2 h-2 rounded-full bg-rose-500 mt-1.5 shrink-0" />
            )}
            <p>{message.text}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. SELECCION DE ESTILISTA */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
              {loggedStylist ? "Estilista que registra el servicio" : "¿Quién realizó el servicio?"} <span className="text-gold">*</span>
            </label>
            <select
              id="stylist-select"
              value={selectedStylist}
              onChange={(e) => setSelectedStylist(e.target.value)}
              className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-3 text-text-bone focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition disabled:opacity-75 disabled:cursor-not-allowed"
              required
              disabled={!!loggedStylist}
            >
              {loggedStylist ? (
                <option value={loggedStylist.name} className="bg-[#111]">
                  {loggedStylist.name} ({loggedStylist.specialty || "Estilista"})
                </option>
              ) : (
                <>
                  <option value="" className="bg-[#111]">Selecciona tu Nombre (Estilista / Especialista)</option>
                  {activeStylists.map(s => (
                    <option key={s.id} value={s.name} className="bg-[#111]">
                      {s.name} — {s.specialty}
                    </option>
                  ))}
                </>
              )}
            </select>
            {loggedStylist && (
              <p className="text-[10px] text-gold italic">Sesión iniciada. Tu firma digital se registrará en este ticket.</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 2. DNI DEL CLIENTE */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
                Identificador (ID / DNI Cliente) <span className="text-gold">*</span>
              </label>
              <div className="relative">
                <input
                  id="client-dni-input"
                  type="text"
                  placeholder="Ej. 12345678"
                  value={dni}
                  onChange={(e) => setDni(e.target.value.replace(/\D/g, "").slice(0, 12))}
                  className="w-full bg-charcoal border border-border-mid rounded-xl pl-10 pr-4 py-3 text-text-bone focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
                  required
                />
                <Search className="w-4 h-4 text-text-darker absolute left-3.5 top-4" />
              </div>
            </div>

            {/* 3. NOMBRE DEL CLIENTE */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
                Nombre del Cliente <span className="text-gold">*</span>
              </label>
              <div className="relative">
                <input
                  id="client-name-input"
                  type="text"
                  placeholder="Ej. Ana García"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className={`w-full border rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition ${
                    isNewClient 
                      ? "bg-charcoal border-border-mid text-text-bone" 
                      : "bg-gold-light border-gold text-gold font-medium"
                  }`}
                  required
                />
                <User className="w-4 h-4 text-text-darker absolute left-3.5 top-4" />
                {!isNewClient && (
                  <span className="absolute right-3 top-3.5 text-[10px] bg-gold text-black px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
                    Frecuente
                  </span>
                )}
              </div>
            </div>
          </div>

          {!isNewClient && (
            <div className="flex items-center gap-2 text-xs text-gold bg-gold-light px-3.5 py-2.5 rounded-xl border border-gold-border">
              <Sparkles className="w-4 h-4 shrink-0 text-gold animate-pulse" />
              <span><strong>Cliente registrado detectado.</strong> El nombre del cliente ha sido auto-asociado de forma segura con sus visitas históricas.</span>
            </div>
          )}

          <hr className="border-border-dark my-4" />

          {/* 4. SELECCION DE CATEGORIA */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
                Categoría del Servicio
              </label>
              <select
                id="service-category-select"
                value={serviceCategory}
                onChange={(e) => setServiceCategory(e.target.value)}
                className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-3 text-text-bone focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
              >
                {Object.keys(servicePresets).map(cat => (
                  <option key={cat} value={cat} className="bg-[#111]">{cat}</option>
                ))}
                <option value="Otro" className="bg-[#111]">Otro (Servicio Personalizado)</option>
              </select>

              {serviceCategory !== "Otro" && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowQuickAdd(!showQuickAdd)}
                    className="text-[10px] text-gold hover:underline font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <PlusCircle className="w-3 h-3" />
                    {showQuickAdd ? "Cerrar creador rápido" : "¿No encuentras tu servicio? Registra uno nuevo aquí"}
                  </button>
                </div>
              )}
            </div>

            {/* 5. NOMBRE DEL SERVICIO (PRESET O CUSTOM) */}
            {serviceCategory !== "Otro" ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Servicio Realizado <span className="text-gold">*</span>
                </label>
                <select
                  id="service-preset-select"
                  value={selectedPresetService}
                  onChange={(e) => handlePresetChange(e.target.value)}
                  className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-3 text-text-bone focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
                  required
                >
                  <option value="" disabled>-- Seleccione un servicio --</option>
                  {servicePresets[serviceCategory]?.map(p => (
                    <option key={p.name} value={p.name} className="bg-[#111]">
                      {p.name} (S/ {p.price})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Descripción del Servicio <span className="text-gold">*</span>
                </label>
                <input
                  id="custom-service-input"
                  type="text"
                  placeholder="Ej. Peinado Especial Moño Ruso"
                  value={customService}
                  onChange={(e) => setCustomService(e.target.value)}
                  className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-3 text-text-bone focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
                  required
                />
              </div>
            )}

            {showQuickAdd && serviceCategory !== "Otro" && (
              <div className="md:col-span-2 bg-lead p-4 rounded-xl border border-gold-border/30 animate-fadeIn space-y-3">
                <p className="text-[10px] font-mono text-gold flex items-center gap-1 uppercase tracking-wider font-bold">
                  <Sparkles className="w-3 h-3 text-gold" />
                  Registrar Servicio Rápido en categoría "{serviceCategory}"
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-1">
                  <div>
                    <input
                      type="text"
                      placeholder="Nombre del servicio (Ej: Cepillado Ondas)"
                      value={quickServiceName}
                      onChange={(e) => setQuickServiceName(e.target.value)}
                      className="w-full bg-charcoal border border-border-mid rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      placeholder="Precio Estándar (Ej: 45)"
                      value={quickServicePrice}
                      onChange={(e) => setQuickServicePrice(e.target.value)}
                      className="w-full bg-charcoal border border-border-mid rounded-lg pl-8 pr-3 py-2 text-xs text-white focus:outline-none font-mono"
                    />
                    <span className="absolute left-3 top-2 text-xs text-text-darker font-bold">S/</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] gap-2">
                  <div className="flex-1">
                    {quickAddError && (
                      <span className="text-rose-400 font-bold">{quickAddError}</span>
                    )}
                    {quickAddSuccess && (
                      <span className="text-emerald-400 font-bold">{quickAddSuccess}</span>
                    )}
                    {!quickAddError && !quickAddSuccess && (
                      <span className="text-text-muted">Se sincronizará en tiempo real con recepción.</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleQuickAddService}
                    className="bg-gold hover:bg-gold-hover text-black px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer font-sans"
                  >
                    <Check className="w-3.5 h-3.5 font-bold" />
                    Registrar y Seleccionar
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 6. MONTO/PRECIO */}
          <div className="space-y-2 max-w-xs">
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
              Monto a Cobrar (S/) <span className="text-gold">*</span>
            </label>
            <div className="relative">
              <input
                id="service-price-input"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-charcoal border border-border-mid rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition text-text-bone font-medium"
                required
              />
              <span className="absolute left-4 top-3.5 text-text-darker font-bold text-sm">S/</span>
              <span className="absolute right-3 top-3.5 text-[10px] text-gold font-bold">
                Modificable
              </span>
            </div>
            <p className="text-[10px] text-text-muted italic">Monto sugerido. Puedes editar el precio de forma manual si es variable.</p>
          </div>

          <button
            id="btn-submit-ticket"
            type="submit"
            disabled={submitting}
            className="w-full bg-gold hover:bg-gold-hover text-black rounded-sm py-3.5 font-bold uppercase tracking-[0.1em] transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <span className="inline-block animate-spin rounded-full h-4 w-4 border-t-2 border-r-2 border-black"></span>
            ) : (
              <PlusCircle className="w-5 h-5" />
            )}
            Enviar Ticket a Recepción
          </button>
        </form>
      </div>

      {/* Stylist Recent Activity Column */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-charcoal border border-border-dark text-[#E5E1DA] rounded-2xl shadow-sm p-6" id="stylist-helper-card">
          <h3 className="font-serif text-lg font-bold text-gold mb-2">Instrucciones Rápidas</h3>
          <p className="text-sm text-text-medium leading-relaxed mb-4">
            Como estilista, cuando termines de atender, llena este formulario ingresando el <strong>DNI del cliente</strong>.
          </p>
          <ul className="text-xs text-text-muted space-y-2 list-disc list-inside">
            <li>Si el cliente ya visitó el spa antes, su nombre se llenará automáticamente al escribir el DNI.</li>
            <li>Si es nuevo, asegúrate de ingresar su nombre completo.</li>
            <li>Recepción acumulará los servicios y cobrará el total en la caja central.</li>
          </ul>
        </div>

        {/* Historico del estilista del dia */}
        <div className="bg-panel-bg rounded-2xl shadow-sm border border-border-dark p-6" id="stylist-reports-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-white">Mis Servicios de Hoy</h3>
            {selectedStylist && (
              <span className="text-xs bg-charcoal border border-border-dark px-2.5 py-1 rounded-full text-text-bone font-bold">
                {stylistTodayTickets.length} tickets
              </span>
            )}
          </div>

          {!selectedStylist ? (
            <div className="py-8 text-center text-text-muted text-xs">
              <FileText className="w-8 h-8 mx-auto mb-2 text-text-darker" />
              Selecciona tu nombre de la lista para ver tus servicios de hoy de forma organizada.
            </div>
          ) : stylistTodayTickets.length === 0 ? (
            <div className="py-8 text-center text-text-muted text-xs">
              <FileText className="w-8 h-8 mx-auto mb-2 text-text-darker opacity-60" />
              No has enviado servicios el día de hoy con este nombre.
            </div>
          ) : (
            <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
              {stylistTodayTickets.map(t => (
                <div
                  key={t.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#0D0D0D] border border-border-dark hover:border-gold-border transition group"
                >
                  <div className="truncate pr-2">
                    <p className="text-xs font-bold text-white truncate">{t.clientName}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-text-muted font-mono">DNI: {t.dni}</span>
                      <span className="text-border-light">•</span>
                      <span className="text-[10px] text-text-medium font-medium max-w-[120px] truncate">{t.serviceName}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-extrabold text-[#E5E1DA] block">S/ {t.price.toFixed(2)}</span>
                    <span className={`inline-block text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider mt-1 ${
                      t.status === "completed" 
                        ? "bg-gold-light text-gold border border-gold-border"
                        : "bg-charcoal text-text-muted border border-border-dark animate-pulse"
                    }`}>
                      {t.status === "completed" ? "Cobrado" : "En Espera"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
