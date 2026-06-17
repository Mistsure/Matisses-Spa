import React, { useState, useEffect } from "react";
import { 
  ConciergeBell, 
  Scissors, 
  Settings, 
  RefreshCw, 
  Wifi, 
  Sparkles, 
  Info,
  Calendar,
  Clock,
  ExternalLink,
  LogOut,
  Copy,
  AlertCircle,
  Check
} from "lucide-react";
import { Ticket, ClientProfile, Visit, Stylist, SpaState } from "./types";
import StylistPanel from "./components/StylistPanel";
import ReceptionPanel from "./components/ReceptionPanel";
import StaffPanel from "./components/StaffPanel";
import LoginScreen from "./components/LoginScreen";

export default function App() {
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string; username?: string; dni?: string; role: 'receptionist' | 'stylist'; specialty?: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'reception' | 'stylist' | 'config'>('reception');
  
  // Try to restore user session on mount
  useEffect(() => {
    const cached = localStorage.getItem("spa_logged_user");
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setCurrentUser(parsed);
        if (parsed.role === 'stylist') {
          setActiveTab('stylist');
        }
      } catch (e) {
        localStorage.removeItem("spa_logged_user");
      }
    }
  }, []);

  const handleLoginSuccess = (user: any) => {
    setCurrentUser(user);
    localStorage.setItem("spa_logged_user", JSON.stringify(user));
    if (user.role === 'stylist') {
      setActiveTab('stylist');
    } else {
      setActiveTab('reception');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("spa_logged_user");
  };

  const [state, setState] = useState<SpaState>({
    tickets: [],
    clients: [],
    visits: [],
    stylists: [],
    services: []
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date>(new Date());
  const [serverOnline, setServerOnline] = useState<boolean>(true);

  // Fetch full state from backend Express API
  const fetchState = async (showSyncIndicator = false) => {
    if (showSyncIndicator) setSyncing(true);
    try {
      const response = await fetch("/api/state");
      if (response.ok) {
        const data: SpaState = await response.json();
        setState(data);
        setLastSyncTime(new Date());
        setServerOnline(true);
      } else {
        console.error("Failed to load state from API");
        setServerOnline(false);
      }
    } catch (err) {
      console.error("Network error sync:", err);
      setServerOnline(false);
    } finally {
      setLoading(false);
      if (showSyncIndicator) {
        // Soft timeout to appreciate the visual syncing feedback
        setTimeout(() => setSyncing(false), 600);
      }
    }
  };

  // Initial load and periodic polling every 3 seconds
  useEffect(() => {
    fetchState();
    const interval = setInterval(() => {
      fetchState(true); // show mild flashing syncing indicator in background
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  // Action callbacks

  // Registered by Stylist Panel
  const handleAddTicket = async (ticketData: {
    dni: string;
    clientName: string;
    stylist: string;
    serviceName: string;
    price: number;
  }): Promise<boolean> => {
    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ticketData)
      });
      if (response.ok) {
        await fetchState();
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // Ticket deletions from pending session (Reception/Caja)
  const handleRemoveTicket = async (id: string): Promise<boolean> => {
    try {
      const response = await fetch("/api/tickets/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      if (response.ok) {
        await fetchState();
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // Final Checkout (Cierre y Cobro de Caja)
  const handleCheckout = async (dni: string, paymentMethod: 'Efectivo' | 'Tarjeta' | 'Yape' | 'Plin'): Promise<boolean> => {
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dni, paymentMethod })
      });
      if (response.ok) {
        await fetchState();
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // Toggle staff active/inactive
  const handleToggleStylist = async (id: string): Promise<boolean> => {
    try {
      const response = await fetch("/api/stylists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle", id })
      });
      if (response.ok) {
        await fetchState();
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // Add new staff member
  const handleAddStylist = async (
    name: string, 
    specialty: 'Estilista' | 'Cosmiatra' | 'Manicurista' | 'Barbero' | 'Masajista',
    dni: string
  ): Promise<boolean> => {
    try {
      const response = await fetch("/api/stylists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, specialty, dni })
      });
      if (response.ok) {
        await fetchState();
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // Delete staff member
  const handleDeleteStylist = async (id: string): Promise<boolean> => {
    try {
      const response = await fetch("/api/stylists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", id })
      });
      if (response.ok) {
        await fetchState();
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // Add new service preset
  const handleAddService = async (category: string, name: string, price: number): Promise<boolean> => {
    try {
      const response = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, name, price })
      });
      if (response.ok) {
        await fetchState();
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // Remove service preset
  const handleRemoveService = async (id: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/services/${id}`, {
        method: "DELETE"
      });
      if (response.ok) {
        await fetchState();
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-dark-bg font-sans text-text-bone select-none flex flex-col">
      
      {/* BRAND & COORDINATION HEADER */}
      <header className="bg-panel-bg border-b border-border-dark relative z-30" id="spa-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between py-5 gap-4">
            
            {/* Elegant brand identity */}
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 bg-charcoal text-gold rounded-xl flex items-center justify-center border border-gold-border shadow-md shrink-0">
                <Sparkles className="w-5.5 h-5.5 leading-none" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-extrabold font-serif tracking-tight text-white italic">
                    Matisses Spa
                  </h1>
                  <span className="text-[10px] bg-gold-light text-gold px-2 py-0.5 rounded-full font-black uppercase tracking-wider border border-gold-border">
                    {currentUser.role === 'receptionist' ? "Recepción" : "Estilista"}
                  </span>
                </div>
                <p className="text-xs text-text-muted mt-0.5">Control Central y Registro de Servicios</p>
              </div>
            </div>

            {/* Sync indicators and Server Offline warning */}
            <div className="flex items-center gap-3" id="sync-indicator">
              <div className="flex items-center gap-2 bg-charcoal py-1.5 px-3 rounded-xl border border-border-dark">
                <div className={`h-2 w-2 rounded-full transition-all ${
                  serverOnline 
                    ? syncing ? "bg-gold scale-125 duration-100" : "bg-emerald-500"
                    : "bg-rose-500 animate-pulse"
                }`}></div>
                
                <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block">
                  {serverOnline ? "Sincronizado" : "Desconectado"}
                </span>

                <button 
                  onClick={() => fetchState(true)}
                  aria-label="Sincronizar ahora"
                  className={`p-1 text-text-muted hover:text-gold hover:bg-lead rounded transition cursor-pointer ${
                    syncing ? "animate-spin text-gold" : ""
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Status and LogOut */}
              <div className="flex items-center gap-3">
                <div className="hidden sm:block text-right">
                  <span className="text-[9px] text-text-muted block font-mono">
                    Conectado: <strong className="text-white">{currentUser.name}</strong>
                  </span>
                  <span className="text-[8px] text-text-darker block font-bold leading-none mt-0.5 font-mono">
                    ID: {currentUser.role === 'receptionist' ? currentUser.username : currentUser.dni}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  title="Cerrar Sesión"
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#442E2E]/25 text-rose-300 border border-red-900/30 rounded-xl hover:bg-[#5C3232]/50 hover:text-white transition cursor-pointer text-[11px] font-bold"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-400 font-bold" />
                  Salir
                </button>
              </div>
            </div>

          </div>
          
          {/* NAVIGATION BAR AND VIEW CONTROLLER */}
          {currentUser.role === 'receptionist' ? (
            <div className="flex border-t border-border-dark pt-2 pb-1 gap-2 overflow-x-auto scroller-none">
              
              {/* View Tab 1: Reception */}
              <button
                id="tab-reception"
                onClick={() => setActiveTab('reception')}
                className={`flex items-center gap-2 px-5 py-3 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  activeTab === 'reception'
                    ? "bg-charcoal text-gold rounded-sm border-b-2 border-gold shadow-md relative"
                    : "text-text-muted hover:text-gold hover:bg-lead"
                }`}
              >
                <ConciergeBell className="w-4 h-4 shrink-0" />
                Panel de Recepción (Caja)
                {state.tickets.filter(t => t.status === "pending").length > 0 && (
                  <span className={`inline-block h-5 text-[10px] min-w-[20px] px-1.5 text-center leading-5 rounded-full font-black ml-1.5 ${
                    activeTab === 'reception' ? "bg-gold text-black font-extrabold" : "bg-[#C5A05930] text-gold animate-pulse"
                  }`}>
                    {state.tickets.filter(t => t.status === "pending").length}
                  </span>
                )}
              </button>

              {/* View Tab 2: Stylist Terminal */}
              <button
                id="tab-stylist"
                onClick={() => setActiveTab('stylist')}
                className={`flex items-center gap-2 px-5 py-3 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  activeTab === 'stylist'
                    ? "bg-charcoal text-gold rounded-sm border-b-2 border-gold shadow-md"
                    : "text-text-muted hover:text-gold hover:bg-lead"
                }`}
              >
                <Scissors className="w-4 h-4 shrink-0" />
                Terminal de Estilistas
              </button>

              {/* View Tab 3: Configuration (Admins) */}
              <button
                id="tab-config"
                onClick={() => setActiveTab('config')}
                className={`flex items-center gap-2 px-5 py-3 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  activeTab === 'config'
                    ? "bg-charcoal text-gold rounded-sm border-b-2 border-gold shadow-md"
                    : "text-text-muted hover:text-gold hover:bg-lead"
                }`}
              >
                <Settings className="w-4 h-4 shrink-0" />
                Configurar Personal ({state.stylists.filter(s => s.isActive).length} activos)
              </button>

            </div>
          ) : (
            <div className="border-t border-border-dark pt-3 pb-2.5 text-xs flex flex-row items-center justify-between text-text-muted">
              <span className="flex items-center gap-2 font-bold">
                <span className="h-2 w-2 rounded-full bg-gold animate-pulse"></span>
                Terminal del Estilista: <span className="text-white font-serif italic text-sm">{currentUser.name}</span>
                {currentUser.specialty && (
                  <span className="bg-charcoal text-gold border border-gold-border px-2 py-0.5 rounded-md text-[9px] uppercase font-bold">
                    {currentUser.specialty}
                  </span>
                )}
              </span>
              <span className="text-[10px] font-mono">Verificación por DNI activo: <strong className="text-gold">{currentUser.dni}</strong></span>
            </div>
          )}
        </div>
      </header>

      {/* VIEW WARNINGS FOR DESCONNECTED SERVER */}
      {!serverOnline && (
        <div className="bg-rose-950/85 border-b border-rose-800 py-3 text-center text-xs text-rose-200 font-bold px-4" id="network-warning">
          El servidor de sincronización está respondiendo de forma inestable. Los estilistas y recepción podrían no verse sincronizados. Intentando reconectar automáticamente...
        </div>
      )}

      {/* CORE FRAME LAYOUT AREA */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        
        {loading ? (
          /* Loading overlay */
          <div className="py-24 text-center" id="spa-loading-screen">
            <div className="relative inline-block w-12 h-12">
              <div className="absolute top-0 left-0 w-full h-full border-t-2 border-r-2 border-gold rounded-full animate-spin"></div>
            </div>
            <p className="text-xs text-text-muted font-bold mt-4">Iniciando base de datos del SPA...</p>
          </div>
        ) : (
          /* Active panel route */
          <div>
            {activeTab === 'reception' && currentUser.role === 'receptionist' && (
              <div className="animate-fadeIn">
                <ReceptionPanel
                  tickets={state.tickets}
                  clients={state.clients}
                  visits={state.visits}
                  onRemoveTicket={handleRemoveTicket}
                  onCheckout={handleCheckout}
                  services={state.services || []}
                  onAddService={handleAddService}
                  onRemoveService={handleRemoveService}
                />
              </div>
            )}

            {activeTab === 'stylist' && (
              <div className="animate-fadeIn">
                <StylistPanel
                  tickets={state.tickets}
                  clients={state.clients}
                  stylists={state.stylists}
                  onAddTicket={handleAddTicket}
                  loggedStylist={currentUser.role === 'stylist' ? currentUser : null}
                  services={state.services || []}
                  onAddService={handleAddService}
                />
              </div>
            )}

            {activeTab === 'config' && currentUser.role === 'receptionist' && (
              <div className="animate-fadeIn">
                <StaffPanel
                  stylists={state.stylists}
                  onToggleStylist={handleToggleStylist}
                  onAddStylist={handleAddStylist}
                  onDeleteStylist={handleDeleteStylist}
                />
              </div>
            )}
          </div>
        )}

      </main>

      {/* PREMIUM STYLING FOOTER */}
      <footer className="bg-panel-bg border-t border-border-dark text-text-muted py-6 text-xs mt-auto" id="applet-footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="font-bold text-text-bone">© 2026 Matisses Spa — Sistema de Gestión Integrado</p>
            <p className="text-[10px] text-text-darker mt-1">
              Desarrollado para la interconexión inmediata de estilistas con la recepción principal por medio de DNI identificativo.
            </p>
          </div>
          <div className="flex items-center gap-4 text-text-muted font-bold">
            <span className="flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5 text-gold" />
              Sincronización Activa
            </span>
            <span className="text-border-light">|</span>
            <span className="bg-gold-light text-gold px-2 py-0.5 rounded font-black font-serif text-[9px] uppercase tracking-wider border border-gold-border">
              Cerrado de Caja Integrado
            </span>
          </div>
        </div>
      </footer>

    </div>
  );
}
