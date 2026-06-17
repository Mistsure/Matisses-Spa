import React, { useState } from "react";
import {
  ConciergeBell,
  Search,
  CheckCircle,
  FileText,
  Clock,
  Coins,
  CreditCard,
  Trash2,
  Calendar,
  Layers,
  User,
  Users,
  Smile,
  ShieldCheck,
  TrendingUp,
  Award
} from "lucide-react";
import { Ticket, ClientProfile, Visit, Service } from "../types";

interface ReceptionPanelProps {
  tickets: Ticket[];
  clients: ClientProfile[];
  visits: Visit[];
  onRemoveTicket: (id: string) => Promise<boolean>;
  onCheckout: (dni: string, paymentMethod: 'Efectivo' | 'Tarjeta' | 'Yape' | 'Plin') => Promise<boolean>;
  services: Service[];
  onAddService: (category: string, name: string, price: number) => Promise<boolean>;
  onRemoveService: (id: string) => Promise<boolean>;
}

export default function ReceptionPanel({
  tickets,
  clients,
  visits,
  onRemoveTicket,
  onCheckout,
  services,
  onAddService,
  onRemoveService
}: ReceptionPanelProps) {
  // Local state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClientDni, setSelectedClientDni] = useState<string | null>(null);
  const [checkoutDni, setCheckoutDni] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'Efectivo' | 'Tarjeta' | 'Yape' | 'Plin'>("Efectivo");
  const [processingCheckout, setProcessingCheckout] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sub-tab selection: 'checkout' (Caja y cola) or 'services' (Servicios config)
  const [receptionSubTab, setReceptionSubTab] = useState<'checkout' | 'services'>('checkout');

  // Service configuration form state
  const [newServiceName, setNewServiceName] = useState("");
  const [newServicePrice, setNewServicePrice] = useState("");
  const [newServiceCategory, setNewServiceCategory] = useState("Peluquería / Cabello");
  const [customCategoryInput, setCustomCategoryInput] = useState("");
  const [addingService, setAddingService] = useState(false);

  // Service helper submit
  const handleAddNewService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName.trim()) {
      setErrorMsg("El nombre del servicio no puede estar vacío.");
      return;
    }
    const priceNum = Number(newServicePrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      setErrorMsg("Por favor, ingrese un precio válido mayor a 0.");
      return;
    }

    const finalCategory = newServiceCategory === "custom" ? customCategoryInput.trim() : newServiceCategory;
    if (!finalCategory) {
      setErrorMsg("Ingrese un nombre de categoría válido.");
      return;
    }

    setAddingService(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const success = await onAddService(finalCategory, newServiceName.trim(), priceNum);
    setAddingService(false);

    if (success) {
      setSuccessMsg(`Servicio "${newServiceName}" agregado correctamente al catálogo.`);
      setNewServiceName("");
      setNewServicePrice("");
      setCustomCategoryInput("");
      if (newServiceCategory === "custom") {
        setNewServiceCategory("Peluquería / Cabello");
      }
    } else {
      setErrorMsg("Error al agregar el servicio o servicio duplicado.");
    }
  };

  const handleDeleteService = async (id: string, name: string) => {
    if (window.confirm(`¿Está seguro de que desea eliminar el servicio "${name}" del catálogo?`)) {
      setErrorMsg(null);
      setSuccessMsg(null);
      const success = await onRemoveService(id);
      if (success) {
        setSuccessMsg(`Servicio "${name}" eliminado correctamente del catálogo.`);
      } else {
        setErrorMsg(`Error al intentar eliminar el servicio "${name}".`);
      }
    }
  };

  // Group pending tickets by Client DNI
  const pendingTickets = tickets.filter(t => t.status === "pending");
  const dniGroups = pendingTickets.reduce<{ [dni: string]: Ticket[] }>((groups, ticket) => {
    if (!groups[ticket.dni]) {
      groups[ticket.dni] = [];
    }
    groups[ticket.dni].push(ticket);
    return groups;
  }, {});

  const pendingClientsList = Object.keys(dniGroups).map(dni => {
    const list = dniGroups[dni];
    const clientName = list[0]?.clientName || `Cliente DNI ${dni}`;
    const totalAmount = list.reduce((sum, t) => sum + t.price, 0);
    return {
      dni,
      clientName,
      totalAmount,
      tickets: list
    };
  });

  // Calculate high-level metrics for TODAY
  const todayStr = new Date().toDateString();
  const todayVisits = visits.filter(v => new Date(v.dateTime).toDateString() === todayStr);
  const todayRevenue = todayVisits.reduce((sum, v) => sum + v.totalAmount, 0);
  
  // Total services completed today + pending
  const completedTicketsToday = tickets.filter(t => t.status === "completed" && new Date(t.timestamp).toDateString() === todayStr).length;
  const pendingTicketsTodayCount = pendingTickets.length;

  // Find top stylist today (most tickets completed or pending today)
  const todayTicketsAll = tickets.filter(t => new Date(t.timestamp).toDateString() === todayStr);
  const stylistCounts = todayTicketsAll.reduce<{ [name: string]: number }>((acc, t) => {
    acc[t.stylist] = (acc[t.stylist] || 0) + 1;
    return acc;
  }, {});
  let topStylist = "Ninguno";
  let maxTickets = 0;
  Object.keys(stylistCounts).forEach(sh => {
    if (stylistCounts[sh] > maxTickets) {
      maxTickets = stylistCounts[sh];
      topStylist = sh;
    }
  });

  // Search filter for history
  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.dni.includes(searchQuery)
  );

  // Checkout Handler
  const handleProcessCheckout = async (dniValue: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setProcessingCheckout(true);

    try {
      const ok = await onCheckout(dniValue, paymentMethod);
      if (ok) {
        const clientObj = clients.find(c => c.dni === dniValue);
        const nameText = clientObj ? clientObj.name : `Cliente con DNI ${dniValue}`;
        setSuccessMsg(`¡Servicio cobrado con éxito! Se registró la visita de ${nameText} y el estado se ha sincronizado en tiempo real.`);
        setCheckoutDni(null);
        // Automatically select client history to view its details
        setSelectedClientDni(dniValue);
      } else {
        setErrorMsg("Error al guardar la transacción. Por favor, reintente.");
      }
    } catch (err) {
      setErrorMsg("Ocurrió un error al procesar el cierre de caja.");
    } finally {
      setProcessingCheckout(false);
    }
  };

  const handleTicketDelete = async (ticketId: string) => {
    if (window.confirm("¿Está seguro de eliminar este servicio del ticket?")) {
      await onRemoveTicket(ticketId);
    }
  };

  // Client Details helper for history modal/panel
  const getClientStats = (dniVal: string) => {
    const clientProfile = clients.find(c => c.dni === dniVal);
    const clientVisits = visits.filter(v => v.dni === dniVal).sort(
      (a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime()
    );
    const totalSpent = clientVisits.reduce((sum, v) => sum + v.totalAmount, 0);
    const averageSpent = clientVisits.length > 0 ? (totalSpent / clientVisits.length) : 0;

    return {
      profile: clientProfile,
      history: clientVisits,
      totalSpent,
      averageSpent,
      visitsCount: clientVisits.length
    };
  };

  const selectedClientData = selectedClientDni ? getClientStats(selectedClientDni) : null;

  return (
    <div className="space-y-8" id="reception-main">
      {/* 1. METRICS BOXES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" id="reception-metrics">
        {/* Metric 1 */}
        <div className="bg-panel-bg rounded-2xl p-5 border border-border-dark shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block">Recaudado Hoy</span>
            <span className="text-2xl font-extrabold text-white block mt-1 font-mono">S/ {todayRevenue.toFixed(2)}</span>
            <span className="text-[10px] text-gold bg-gold-light border border-gold-border px-2 py-0.5 rounded-full font-medium inline-block mt-2">
              {todayVisits.length} transacciones
            </span>
          </div>
          <div className="p-3 bg-charcoal rounded-xl text-gold border border-gold-border shrink-0">
            <Coins className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-panel-bg rounded-2xl p-5 border border-border-dark shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block">Clientes en atención</span>
            <span className="text-2xl font-extrabold text-white block mt-1 font-mono">{pendingClientsList.length}</span>
            <span className="text-[10px] text-gold bg-gold-light border border-gold-border px-2 py-0.5 rounded-full font-medium inline-block mt-2">
              En fila de cobro
            </span>
          </div>
          <div className="p-3 bg-charcoal rounded-xl text-gold border border-gold-border shrink-0">
            <ConciergeBell className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-panel-bg rounded-2xl p-5 border border-border-dark shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block">Servicios del Día</span>
            <span className="text-2xl font-extrabold text-white block mt-1 font-mono">{completedTicketsToday + pendingTicketsTodayCount}</span>
            <span className="text-[10px] text-text-medium bg-charcoal border border-border-dark px-2 py-0.5 rounded-full font-medium inline-block mt-2">
              {completedTicketsToday} pagos / {pendingTicketsTodayCount} espera
            </span>
          </div>
          <div className="p-3 bg-charcoal rounded-xl text-gold border border-gold-border shrink-0">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-panel-bg rounded-2xl p-5 border border-border-dark shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block">Personal Más Activo</span>
            <span className="text-sm font-black text-white truncate block mt-1 max-w-[140px]">{topStylist}</span>
            <span className="text-[10px] text-gold bg-gold-light border border-gold-border px-2 py-0.5 rounded-full font-medium inline-block mt-2">
              {maxTickets} atiendes hoy
            </span>
          </div>
          <div className="p-3 bg-gold text-black rounded-xl shrink-0 font-bold">
            <Award className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* SUCCESS ALERTS */}
      {successMsg && (
        <div className="p-4 bg-gold-light text-text-bone border border-gold-border rounded-xl flex items-start gap-3 shadow-md animate-fadeIn">
          <CheckCircle className="w-5 h-5 shrink-0 mt-0.5 text-gold" />
          <div>
            <h4 className="font-bold text-sm text-gold">Operación Exitosa</h4>
            <p className="text-xs text-text-medium mt-1">{successMsg}</p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-950/80 text-rose-200 border border-rose-800 rounded-xl flex items-start gap-3">
          <div className="w-2 h-2 rounded-full bg-rose-500 mt-2" />
          <p className="text-xs">{errorMsg}</p>
        </div>
      )}

      {/* 2. LOWER SECTION: ACTIVE QUEUE & COMPREHENSIVE CLIENT SEARCH */}
      <div className="flex border-b border-border-dark pb-0.5 gap-4 mb-6" id="reception-sub-tabs">
        <button
          onClick={() => setReceptionSubTab('checkout')}
          className={`pb-3 text-xs font-bold transition-all relative cursor-pointer px-1 flex items-center gap-2 ${
            receptionSubTab === 'checkout'
              ? "text-gold font-extrabold border-b-2 border-gold"
              : "text-text-muted hover:text-white"
          }`}
        >
          <ConciergeBell className="w-3.5 h-3.5" />
          Cola de Cobro y Caja
        </button>
        <button
          onClick={() => setReceptionSubTab('services')}
          className={`pb-3 text-xs font-bold transition-all relative cursor-pointer px-1 flex items-center gap-2 ${
            receptionSubTab === 'services'
              ? "text-gold font-extrabold border-b-2 border-gold"
              : "text-text-muted hover:text-white"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Configuración de Catálogo de Servicios
        </button>
      </div>

      {receptionSubTab === 'services' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadeIn" id="services-config-workspace">
          {/* LEFT COLUMN: REGISTER NEW SERVICE (4 COLS) */}
          <div className="lg:col-span-4" id="add-service-col">
            <div className="bg-panel-bg rounded-2xl border border-border-dark p-6 shadow-sm sticky top-6">
              <h3 className="font-serif text-lg font-bold text-white mb-2 font-serif italic text-base">Registrar Servicio</h3>
              <p className="text-[11px] text-text-muted mb-5 leading-relaxed">
                Cree un nuevo tipo de servicio con su precio base. Se habilitará inmediatamente en el panel de los estilistas.
              </p>

              <form onSubmit={handleAddNewService} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted mb-1.5 font-mono">
                    Categoría del Servicio
                  </label>
                  <select
                    value={newServiceCategory}
                    onChange={(e) => {
                      setNewServiceCategory(e.target.value);
                    }}
                    className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
                  >
                    <option value="Peluquería / Cabello">Peluquería / Cabello</option>
                    <option value="Masajes / Spa">Masajes / Spa</option>
                    <option value="Cosmiatría / Rostro">Cosmiatría / Rostro</option>
                    <option value="Uñas (Manos & Pies)">Uñas (Manos & Pies)</option>
                    <option value="Otros / Especial">Otros / Especial</option>
                    <option value="custom">-- Registrar nueva categoría --</option>
                  </select>
                </div>

                {newServiceCategory === 'custom' && (
                  <div className="animate-fadeIn">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted mb-1.5 font-mono">
                      Nombre de la Nueva Categoría
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: Depilación, Tintes especiales..."
                      value={customCategoryInput}
                      onChange={(e) => setCustomCategoryInput(e.target.value)}
                      required
                      className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted mb-1.5 font-mono">
                    Nombre del Servicio
                  </label>
                  <input
                    type="text"
                    value={newServiceName}
                    onChange={(e) => setNewServiceName(e.target.value)}
                    placeholder="Ej: Cejas HD, Peinado Trenzas..."
                    required
                    className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-2.5 text-xs text-white placeholder-text-darker focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted mb-1.5 font-mono">
                    Precio Estándar (S/)
                  </label>
                  <input
                    type="number"
                    value={newServicePrice}
                    onChange={(e) => setNewServicePrice(e.target.value)}
                    placeholder="65"
                    min="1"
                    required
                    className="w-full bg-charcoal border border-border-mid rounded-xl px-4 py-2.5 text-xs text-white placeholder-text-darker focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={addingService}
                  className="w-full bg-gold hover:bg-gold-hover text-black transition font-sans text-xs py-3 rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-50"
                >
                  {addingService ? "Guardando..." : "Agregar al Catálogo"}
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT COLUMN: SERVICES DIRECTORY WITH GROUPS (8 COLS) */}
          <div className="lg:col-span-8 space-y-6" id="services-list-col">
            <div className="bg-panel-bg rounded-2xl border border-border-dark p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-serif text-lg font-bold text-white">Catálogo de Servicios Habilitados</h3>
                  <p className="text-xs text-text-muted">Tipos de servicios que los estilistas pueden seleccionar desde sus terminales.</p>
                </div>
                <span className="text-[10px] bg-charcoal text-gold border border-gold-border px-3 py-1 rounded-full font-black uppercase tracking-wider">
                  {services.length} servicios totales
                </span>
              </div>

              {services.length === 0 ? (
                <div className="text-center py-12 text-text-muted text-xs font-bold">
                  No hay servicios registrados en este catálogo. Agregue algunos usando el formulario de la izquierda.
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Group services dynamically */}
                  {Array.from(new Set(services.map(s => s.category))).map(cat => {
                    const grouped = services.filter(s => s.category === cat);
                    return (
                      <div key={cat} className="space-y-2">
                        <h4 className="text-xs font-black text-gold uppercase tracking-wider border-b border-border-dark pb-1.5 mb-3 font-serif italic">
                          {cat}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {grouped.map(s => (
                            <div key={s.id} className="bg-charcoal px-4 py-3 rounded-xl border border-border-dark flex items-center justify-between">
                              <div className="truncate pr-2">
                                <span className="text-xs font-bold text-text-bone block truncate">{s.name}</span>
                                <span className="text-[9px] text-text-muted block mt-0.5 font-mono">ID: {s.id}</span>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <span className="text-xs font-bold font-mono text-gold bg-gold-light/20 px-2 py-0.5 rounded border border-gold-border/20">
                                  S/ {s.price.toFixed(2)}
                                </span>
                                <button
                                  onClick={() => handleDeleteService(s.id, s.name)}
                                  title="Eliminar servicio preset"
                                  className="p-1.5 text-text-muted hover:text-rose-400 hover:bg-rose-950/20 rounded-lg transition"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="reception-workspace">
        
        {/* LEFT COLUMN: ACTIVE SESSIONS AT CHECKOUT QUEUE (7 COLS) */}
        <div className="lg:col-span-7 space-y-6" id="active-sessions-col">
          <div className="bg-panel-bg rounded-2xl shadow-sm border border-border-dark p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <div className="h-2 w-2 rounded-full bg-gold animate-ping"></div>
                <h3 className="font-serif text-lg font-bold text-white">Cola de Cobro Activa ({pendingClientsList.length})</h3>
              </div>
              <span className="text-[10px] text-gold bg-gold-light border border-gold-border px-2.5 py-1 rounded-full font-extrabold uppercase tracking-wider">
                Sincronización digital automática
              </span>
            </div>

            {pendingClientsList.length === 0 ? (
              <div className="py-16 text-center text-text-muted max-w-sm mx-auto">
                <ConciergeBell className="w-12 h-12 mx-auto mb-4 text-border-light opacity-60" />
                <h4 className="font-bold text-text-bone mb-1">Caja Central Libre</h4>
                <p className="text-xs text-text-muted leading-relaxed">
                  No hay tickets de estilistas pendientes de cobro en este momento. Los servicios enviados por los estilistas desde sus cuentas se reflejarán aquí al instante.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingClientsList.map(group => {
                  const isBeingCheckedOut = checkoutDni === group.dni;
                  return (
                    <div
                      key={group.dni}
                      className={`rounded-xl border transition-all ${
                        isBeingCheckedOut
                          ? "border-gold ring-2 ring-gold/10 bg-lead"
                          : "border-border-dark hover:border-border-mid bg-[#0D0D0D]"
                      }`}
                    >
                      {/* Accordion header / Core details */}
                      <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-white text-sm">{group.clientName}</h4>
                            <span className="text-[10px] text-text-muted font-mono bg-charcoal px-2 py-0.5 rounded">DNI: {group.dni}</span>
                          </div>
                          
                          <p className="text-xs text-text-muted mt-1 font-medium">
                            {group.tickets.length} servicio(s) acumulado(s) de: {Array.from(new Set(group.tickets.map(t => t.stylist))).join(", ")}
                          </p>
                        </div>

                        <div className="flex items-center gap-4 justify-between sm:justify-end">
                          <div className="text-right">
                            <span className="text-[10px] text-text-muted block uppercase font-bold">Total a Pagar</span>
                            <span className="text-lg font-extrabold text-gold font-mono">S/ {group.totalAmount.toFixed(2)}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              id={`btn-checkout-trigger-${group.dni}`}
                              onClick={() => {
                                setCheckoutDni(isBeingCheckedOut ? null : group.dni);
                                setSuccessMsg(null);
                              }}
                              className={`px-4 py-2 text-xs rounded-lg font-bold font-sans cursor-pointer transition ${
                                isBeingCheckedOut
                                  ? "bg-charcoal text-white border border-border-light"
                                  : "bg-gold hover:bg-gold-hover text-black shadow-sm"
                              }`}
                            >
                              {isBeingCheckedOut ? "Cerrar" : "Procesar Caja"}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Expandable checkout drawer */}
                      {isBeingCheckedOut && (
                        <div className="border-t border-border-dark p-4 bg-[#111111] rounded-b-xl space-y-4 animate-slideDownDeep">
                          <h5 className="text-[10px] font-extrabold uppercase tracking-wider text-text-muted">Desglose de servicios de la visita</h5>
                          
                          {/* Inner tickets detail */}
                          <div className="space-y-2">
                            {group.tickets.map(tick => (
                              <div key={tick.id} className="flex items-center justify-between text-xs py-2 px-3 bg-charcoal rounded-lg border border-border-dark">
                                <div>
                                  <span className="font-bold text-text-bone">{tick.serviceName}</span>
                                  <span className="text-border-light mx-2">|</span>
                                  <span className="text-[10px] text-text-muted">Hecho por: <strong className="text-gold">{tick.stylist}</strong></span>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="font-mono font-bold text-gold">S/ {tick.price.toFixed(2)}</span>
                                  <button
                                    id={`btn-delete-ticket-${tick.id}`}
                                    onClick={() => handleTicketDelete(tick.id)}
                                    title="Eliminar servicio"
                                    className="p-1 text-text-muted hover:text-rose-500 hover:bg-rose-955 rounded-md transition"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Checkout Configuration */}
                          <div className="pt-2 grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                            <div>
                              <label className="block text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-1.5">
                                Método de Pago
                              </label>
                              <div className="grid grid-cols-4 gap-1.5">
                                {["Efectivo", "Tarjeta", "Yape", "Plin"].map(method => {
                                  const isSel = paymentMethod === method;
                                  return (
                                    <button
                                      key={method}
                                      type="button"
                                      id={`payment-${method}`}
                                      onClick={() => setPaymentMethod(method as any)}
                                      className={`py-2 px-1 text-center text-[10px] rounded-lg font-bold border transition cursor-pointer ${
                                        isSel
                                          ? "bg-gold-light border-gold text-gold"
                                          : "bg-[#181818] border-border-mid text-text-muted hover:bg-charcoal"
                                      }`}
                                    >
                                      {method === "Tarjeta" && <CreditCard className="w-3.5 h-3.5 mx-auto mb-1 opacity-80" />}
                                      {method === "Efectivo" && <Coins className="w-3.5 h-3.5 mx-auto mb-1 opacity-80" />}
                                      {(method === "Yape" || method === "Plin") && <Coins className="w-3.5 h-3.5 mx-auto mb-1 opacity-80 text-gold" />}
                                      {method}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="flex flex-col gap-2">
                              <div className="flex items-center justify-between bg-charcoal p-2.5 rounded-lg border border-border-dark text-xs">
                                <span className="text-text-muted font-medium">Subtotal general:</span>
                                <strong className="text-gold font-mono text-sm">S/ {group.totalAmount.toFixed(2)}</strong>
                              </div>

                              <button
                                id={`btn-checkout-confirm-${group.dni}`}
                                onClick={() => handleProcessCheckout(group.dni)}
                                disabled={processingCheckout}
                                className="w-full bg-gold hover:bg-gold-hover font-sans text-black text-xs py-3 rounded-lg font-bold flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
                              >
                                {processingCheckout ? "Cargando..." : "Confirmar Recepción y Pago"}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: CLIENT DIRECTORY & DETAILED PAST VISITS HISTORY (5 COLS) */}
        <div className="lg:col-span-5 space-y-6" id="client-directory-col">
          <div className="bg-panel-bg rounded-2xl shadow-sm border border-border-dark p-6">
            <h3 className="font-serif text-lg font-bold text-white mb-2">Historial y Directorio</h3>
            <p className="text-xs text-text-muted mb-4">Busca a cualquier cliente para ver el historial consolidado de visitas anteriores</p>

            {/* Search Input */}
            <div className="relative mb-5">
              <input
                id="reception-client-search"
                type="text"
                placeholder="Buscar por DNI o Nombre..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-charcoal border border-border-mid rounded-xl pl-9 pr-4 py-2.5 text-xs text-text-medium focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold transition"
              />
              <Search className="w-4 h-4 text-text-darker absolute left-3 top-3" />
            </div>

            {/* Directory mini list */}
            <div className="space-y-2 max-h-[190px] overflow-y-auto pr-1">
              {filteredClients.map(c => {
                const isSelected = selectedClientDni === c.dni;
                return (
                  <button
                    key={c.dni}
                    id={`btn-client-history-${c.dni}`}
                    onClick={() => setSelectedClientDni(isSelected ? null : c.dni)}
                    className={`w-full text-left p-3 rounded-xl border flex items-center justify-between transition cursor-pointer ${
                      isSelected 
                        ? "bg-gold-light border-gold text-gold" 
                        : "bg-lead border border-border-dark hover:bg-charcoal text-text-medium"
                    }`}
                  >
                    <div className="truncate pr-2">
                      <p className="text-xs font-bold truncate">{c.name}</p>
                      <span className={`text-[10px] font-mono block mt-0.5 ${isSelected ? "text-gold" : "text-text-muted"}`}>
                        DNI: {c.dni}
                      </span>
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      isSelected ? "bg-gold text-black font-extrabold" : "bg-[#222] text-text-bone"
                    }`}>
                      Ver Ficha
                    </span>
                  </button>
                );
              })}

              {filteredClients.length === 0 && (
                <div className="text-center py-6 text-text-muted text-xs">
                  Ningún cliente registrado coincide con los criterios de búsqueda.
                </div>
              )}
            </div>
          </div>

          {/* Client Past Visits Detailed Log Card, only visible when a client is selected! */}
          {selectedClientData && (
            <div className="bg-panel-bg rounded-2xl shadow-sm border border-border-dark p-6 animate-fadeIn" id="past-visits-panel">
              <div className="flex items-center justify-between border-b border-border-dark pb-4 mb-4">
                <div>
                  <span className="text-[9px] font-black uppercase tracking-widest text-gold bg-gold-light border border-gold-border px-2 py-0.5 rounded-full font-sans">
                    Ficha Técnica de Cliente
                  </span>
                  <h4 className="font-serif text-lg font-bold text-white mt-1">{selectedClientData.profile?.name}</h4>
                  <p className="text-[10px] text-text-muted font-mono mt-0.5">DNI de registro: {selectedClientData.profile?.dni}</p>
                </div>
                <button
                  id="btn-close-fiche"
                  onClick={() => setSelectedClientDni(null)}
                  className="p-1 px-2.5 rounded-sm border border-border-mid hover:bg-charcoal text-text-bone text-xs font-bold cursor-pointer transition"
                >
                  Cerrar
                </button>
              </div>

              {/* Stats Grid inside Profile Fiche */}
              <div className="grid grid-cols-3 gap-2 text-center mb-5">
                <div className="bg-charcoal p-2.5 rounded-xl border border-border-dark">
                  <span className="text-[9px] text-text-muted font-bold block uppercase">Visitas</span>
                  <span className="text-md font-extrabold text-white font-mono block mt-0.5">{selectedClientData.visitsCount}</span>
                </div>
                <div className="bg-charcoal p-2.5 rounded-xl border border-border-dark">
                  <span className="text-[9px] text-text-muted font-bold block uppercase">Inversión</span>
                  <span className="text-md font-extrabold text-gold font-mono block mt-0.5">S/ {selectedClientData.totalSpent.toFixed(0)}</span>
                </div>
                <div className="bg-charcoal p-2.5 rounded-xl border border-border-dark">
                  <span className="text-[9px] text-text-muted font-bold block uppercase">Frecuencia</span>
                  <span className="text-[9px] font-semibold text-gold block mt-1 truncate">
                    {selectedClientData.visitsCount >= 3 ? "⭐ Excelente" : selectedClientData.visitsCount > 0 ? "Normal" : "Ninguna"}
                  </span>
                </div>
              </div>

              {/* Past Visits List */}
              <div className="space-y-4">
                <h5 className="text-[10px] font-extrabold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-text-darker" />
                  Listado de Visitas Anteriores ({selectedClientData.visitsCount})
                </h5>

                <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1 font-sans">
                  {selectedClientData.history.map((v, index) => {
                    const visitDate = new Date(v.dateTime);
                    return (
                      <div key={v.id} className="p-3.5 rounded-xl bg-lead border border-border-dark relative overflow-hidden">
                        <div className="absolute right-0 top-0 text-[35px] font-black text-white/[0.03] pointer-events-none select-none font-sans leading-none pr-2 pt-1 font-mono">
                          #{selectedClientData.visitsCount - index}
                        </div>
                        
                        <div className="flex items-center justify-between relative z-10">
                          <span className="text-xs font-bold text-text-bone flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-text-darker" />
                            {visitDate.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                          <span className="text-xs font-extrabold text-gold font-mono">
                            S/ {v.totalAmount.toFixed(2)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-text-muted mt-1 relative z-10">
                          <span>Hora de pago: {visitDate.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}</span>
                          <span className="font-bold underline text-gold">Caja: {v.paymentMethod}</span>
                        </div>

                        {/* List of sub-tickets for this visit is critical for "de forma detallada" */}
                        <div className="mt-2.5 pt-2 border-t border-border-dark/60 space-y-1 block relative z-10">
                          {v.tickets.map(t => (
                            <div key={t.id} className="flex justify-between text-[11px] leading-relaxed">
                              <span className="text-text-medium font-medium">
                                • {t.serviceName}
                              </span>
                              <span className="text-text-muted italic">
                                ({t.stylist}) — S/ {t.price.toFixed(0)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}

                  {selectedClientData.visitsCount === 0 && (
                    <div className="text-center py-6 bg-lead/50 rounded-xl border border-dashed border-border-dark text-text-muted text-xs">
                      No se encuentran visitas históricas cobradas para este cliente. Finalice un cobro en la cola izquierda para que aparezca aquí.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
      )}
    </div>
  );
}
