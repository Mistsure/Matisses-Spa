import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { SpaState, Ticket, ClientProfile, Visit, Stylist, Service } from "./src/types.js";
import { validateConnection, fetchFullState, syncDocumentWrite, syncDocumentDelete } from "./firebase-service.js";

// Safe ES Module globals derivation
const __filename = typeof fileURLToPath !== "undefined" ? fileURLToPath(import.meta.url) : "";
const __dirname = typeof __filename !== "undefined" ? path.dirname(__filename) : process.cwd();

const PORT = 3000;
const DB_PATH = path.join(process.cwd(), "spa-db.json");

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substring(2, 9);

// Default seed state
const defaultState: SpaState = {
  tickets: [
    {
      id: "t-1",
      dni: "11223344",
      clientName: "Valeria Mendoza",
      stylist: "Sofía Alva",
      serviceName: "Corte de Cabello Dama",
      price: 65,
      timestamp: new Date(Date.now() - 3600000 * 2).toISOString(), // 2 hours ago
      status: "pending"
    },
    {
      id: "t-2",
      dni: "11223344",
      clientName: "Valeria Mendoza",
      stylist: "Lucía Méndez",
      serviceName: "Manicure Express",
      price: 25,
      timestamp: new Date(Date.now() - 3600000 * 1.8).toISOString(), // 1.8 hours ago
      status: "pending"
    },
    {
      id: "t-3",
      dni: "77889900",
      clientName: "Roberto Palacios",
      stylist: "Carlos Ruiz",
      serviceName: "Corte y Lavado Caballero",
      price: 50,
      timestamp: new Date(Date.now() - 3600000 * 0.5).toISOString(), // 30 mins ago
      status: "pending"
    }
  ],
  clients: [
    { dni: "11223344", name: "Valeria Mendoza", createdAt: new Date(Date.now() - 30 * 24 * 3600000).toISOString() },
    { dni: "77889900", name: "Roberto Palacios", createdAt: new Date(Date.now() - 15 * 24 * 3600000).toISOString() },
    { dni: "87654321", name: "Renzo Pinedo", createdAt: new Date(Date.now() - 5 * 24 * 3600000).toISOString() },
    { dni: "44556677", name: "Clara Luna", createdAt: new Date(Date.now() - 60 * 24 * 3600000).toISOString() }
  ],
  visits: [
    {
      id: "v-1",
      dni: "87654321",
      clientName: "Renzo Pinedo",
      dateTime: new Date(Date.now() - 1 * 24 * 3600000).toISOString(), // 1 day ago
      tickets: [
        {
          id: "ht-1",
          dni: "87654321",
          clientName: "Renzo Pinedo",
          stylist: "Carlos Ruiz",
          serviceName: "Corte de Cabello Caballero",
          price: 45,
          timestamp: new Date(Date.now() - 1 * 24 * 3600000 - 1800000).toISOString(),
          status: "completed"
        }
      ],
      totalAmount: 45,
      paymentMethod: "Yape"
    },
    {
      id: "v-2",
      dni: "44556677",
      clientName: "Clara Luna",
      dateTime: new Date(Date.now() - 3 * 24 * 3600000).toISOString(), // 3 days ago
      tickets: [
        {
          id: "ht-2",
          dni: "44556677",
          clientName: "Clara Luna",
          stylist: "Ana Valdivia",
          serviceName: "Limpieza Facial Profunda",
          price: 120,
          timestamp: new Date(Date.now() - 3 * 24 * 3600000 - 3600000).toISOString(),
          status: "completed"
        },
        {
          id: "ht-3",
          dni: "44556677",
          clientName: "Clara Luna",
          stylist: "César Ramos",
          serviceName: "Masaje Relajante Express",
          price: 60,
          timestamp: new Date(Date.now() - 3 * 24 * 3600000 - 1800000).toISOString(),
          status: "completed"
        }
      ],
      totalAmount: 180,
      paymentMethod: "Tarjeta"
    }
  ],
  stylists: [
    { id: "stylist-1", name: "Sofía Alva", specialty: "Estilista", isActive: true, dni: "11111111" },
    { id: "stylist-2", name: "Carlos Ruiz", specialty: "Barbero", isActive: true, dni: "22222222" },
    { id: "stylist-3", name: "Ana Valdivia", specialty: "Cosmiatra", isActive: true, dni: "33333333" },
    { id: "stylist-4", name: "Lucía Méndez", specialty: "Manicurista", isActive: true, dni: "44444444" },
    { id: "stylist-5", name: "César Ramos", specialty: "Masajista", isActive: true, dni: "55555555" }
  ],
  receptionists: [
    { id: "rec-default", username: "admin", name: "Matisses Recepción", password: "admin" }
  ],
  services: [
    { id: "s-1", category: "Peluquería / Cabello", name: "Corte de Cabello Dama", price: 65 },
    { id: "s-2", category: "Peluquería / Cabello", name: "Corte de Cabello Caballero", price: 45 },
    { id: "s-3", category: "Peluquería / Cabello", name: "Lavado de Cabello", price: 15 },
    { id: "s-4", category: "Peluquería / Cabello", name: "Peinado / Ondas", price: 40 },
    { id: "s-5", category: "Peluquería / Cabello", name: "Tinte Completo", price: 120 },
    { id: "s-6", category: "Peluquería / Cabello", name: "Tratamiento de Keratina", price: 180 },
    { id: "s-7", category: "Masajes / Spa", name: "Masaje Relajante Completo (50 min)", price: 100 },
    { id: "s-8", category: "Masajes / Spa", name: "Masaje de Espalda y Cuello (25 min)", price: 60 },
    { id: "s-9", category: "Masajes / Spa", name: "Masaje con Piedras Calientes", price: 130 },
    { id: "s-10", category: "Cosmiatría / Rostro", name: "Limpieza Facial Profunda", price: 110 },
    { id: "s-11", category: "Cosmiatría / Rostro", name: "Mascarilla Hidratante Colágeno", price: 45 },
    { id: "s-12", category: "Cosmiatría / Rostro", name: "Exfoliación Facial Express", price: 50 },
    { id: "s-13", category: "Uñas (Manos & Pies)", name: "Manicure Spa", price: 35 },
    { id: "s-14", category: "Uñas (Manos & Pies)", name: "Pedicure Spa", price: 45 },
    { id: "s-15", category: "Uñas (Manos & Pies)", name: "Esmaltado Permanente", price: 50 }
  ]
};

// Local helper to read local file state (failsafe / fallback)
function readLocalState(): SpaState {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, "utf-8");
      const parsed = JSON.parse(data) as SpaState;
      let modified = false;
      if (!parsed.receptionists) {
        parsed.receptionists = [...defaultState.receptionists];
        modified = true;
      }
      if (!parsed.services) {
        parsed.services = [...defaultState.services];
        modified = true;
      }
      if (parsed.stylists) {
        parsed.stylists.forEach((s, idx) => {
          if (!s.dni) {
            s.dni = String(10000000 + idx);
            modified = true;
          }
        });
      }
      if (modified) {
        fs.writeFileSync(DB_PATH, JSON.stringify(parsed, null, 2), "utf-8");
      }
      return parsed;
    }
  } catch (error) {
    console.error("Error reading local database file:", error);
  }
  return defaultState;
}

// Global in-memory cache for ultra-fast, non-blocking requests
let globalCachedState: SpaState = defaultState;

// Sync diffs between old State and new State into individual docs in Firestore
async function syncGlobalStateToFirestore(newState: SpaState, oldState: SpaState) {
  try {
    const promises: Promise<void>[] = [];

    // 1. Sync tickets
    newState.tickets.forEach(ticket => {
      const oldTicket = oldState.tickets?.find(t => t.id === ticket.id);
      if (!oldTicket || JSON.stringify(oldTicket) !== JSON.stringify(ticket)) {
        promises.push(syncDocumentWrite("tickets", ticket.id, ticket));
      }
    });
    oldState.tickets?.forEach(ticket => {
      if (!newState.tickets.some(t => t.id === ticket.id)) {
        promises.push(syncDocumentDelete("tickets", ticket.id));
      }
    });

    // 2. Sync clients
    newState.clients.forEach(client => {
      const oldClient = oldState.clients?.find(c => c.dni === client.dni);
      if (!oldClient || JSON.stringify(oldClient) !== JSON.stringify(client)) {
        promises.push(syncDocumentWrite("clients", client.dni, client));
      }
    });

    // 3. Sync visits
    newState.visits.forEach(visit => {
      const oldVisit = oldState.visits?.find(v => v.id === visit.id);
      if (!oldVisit || JSON.stringify(oldVisit) !== JSON.stringify(visit)) {
        promises.push(syncDocumentWrite("visits", visit.id, visit));
      }
    });

    // 4. Sync stylists
    newState.stylists.forEach(stylist => {
      const oldStylist = oldState.stylists?.find(s => s.id === stylist.id);
      if (!oldStylist || JSON.stringify(oldStylist) !== JSON.stringify(stylist)) {
        promises.push(syncDocumentWrite("stylists", stylist.id, stylist));
      }
    });
    oldState.stylists?.forEach(stylist => {
      if (!newState.stylists.some(s => s.id === stylist.id)) {
        promises.push(syncDocumentDelete("stylists", stylist.id));
      }
    });

    // 5. Sync receptionists
    if (newState.receptionists) {
      newState.receptionists.forEach(rec => {
        const oldRec = oldState.receptionists?.find(r => r.id === rec.id);
        if (!oldRec || JSON.stringify(oldRec) !== JSON.stringify(rec)) {
          promises.push(syncDocumentWrite("receptionists", rec.id, rec));
        }
      });
    }

    // 6. Sync services
    newState.services.forEach(serv => {
      const oldServ = oldState.services?.find(s => s.id === serv.id);
      if (!oldServ || JSON.stringify(oldServ) !== JSON.stringify(serv)) {
        promises.push(syncDocumentWrite("services", serv.id, serv));
      }
    });
    oldState.services?.forEach(serv => {
      if (!newState.services.some(s => s.id === serv.id)) {
        promises.push(syncDocumentDelete("services", serv.id));
      }
    });

    if (promises.length > 0) {
      console.log(`[Firebase] Sincronizando ${promises.length} operaciones incrementales...`);
      await Promise.all(promises);
    }
  } catch (error) {
    console.error("[Firebase] Error en sincronización incremental:", error);
  }
}

// Exported standard state helper functions
function readState(): SpaState {
  return globalCachedState;
}

function writeState(state: SpaState) {
  const previousState = { ...globalCachedState };
  // 1. Update memory cache immediately
  globalCachedState = state;
  // 2. Persist local backup file asynchronously (non-blocking)
  fs.writeFile(DB_PATH, JSON.stringify(state, null, 2), "utf-8", (err) => {
    if (err) console.error("Error al guardar respaldo local JSON:", err);
  });
  // 3. Sync changes incrementally with Firestore in the background (non-blocking)
  syncGlobalStateToFirestore(state, previousState).catch(err => {
    console.error("[Firebase] Error al sincronizar el estado en segundo plano:", err);
  });
}

async function startServer() {
  // Validate connection and load state from Cloud Firestore
  await validateConnection();
  globalCachedState = await fetchFullState(readLocalState());

  const app = express();
  app.use(express.json());

  // API Endpoints
  
  // Get entire DB state
  app.get("/api/state", (req, res) => {
    const state = readState();
    res.json(state);
  });

  // Create a new Ticket from a Stylist
  app.post("/api/tickets", (req, res) => {
    const { dni, clientName, stylist, serviceName, price } = req.body;

    if (!dni || !stylist || !serviceName || price === undefined) {
      return res.status(400).json({ error: "Faltan campos obligatorios" });
    }

    const cleanDni = String(dni).trim();
    const cleanClientName = clientName ? String(clientName).trim() : `Cliente ${cleanDni.substring(Math.max(0, cleanDni.length - 4))}`;
    const formattedPrice = Number(price);

    const state = readState();

    // Ensure client profile exists, or create/update it
    let client = state.clients.find(c => c.dni === cleanDni);
    if (!client) {
      client = {
        dni: cleanDni,
        name: cleanClientName,
        createdAt: new Date().toISOString()
      };
      state.clients.push(client);
    } else if (clientName && client.name.startsWith("Cliente ")) {
      // If client existed with a generic name, update with the new specified name
      client.name = cleanClientName;
    }

    // Since we want all active/pending tickets for this DNI to share the same clientName,
    // let's update any existing pending tickets with this name for consistency.
    state.tickets.forEach(t => {
      if (t.dni === cleanDni && t.status === "pending") {
        t.clientName = client?.name || cleanClientName;
      }
    });

    // Create the new ticket
    const newTicket: Ticket = {
      id: `t-${generateId()}`,
      dni: cleanDni,
      clientName: client.name,
      stylist,
      serviceName: String(serviceName).trim(),
      price: formattedPrice,
      timestamp: new Date().toISOString(),
      status: "pending"
    };

    state.tickets.push(newTicket);
    writeState(state);

    res.status(201).json({ ticket: newTicket, client });
  });

  // Delete a pending ticket (correcciones/errores)
  app.post("/api/tickets/delete", (req, res) => {
    const { id } = req.body;
    if (!id) return res.status(400).json({ error: "ID de ticket requerido" });

    const state = readState();
    const index = state.tickets.findIndex(t => t.id === id);

    if (index === -1) {
      return res.status(404).json({ error: "Ticket no encontrado" });
    }

    if (state.tickets[index].status === "completed") {
      return res.status(400).json({ error: "No se puede eliminar un ticket cobrado" });
    }

    // Remove the ticket
    state.tickets.splice(index, 1);
    writeState(state);

    res.json({ success: true, message: "Ticket eliminado exitosamente" });
  });

  // Finalize/Checkout pending tickets for a DNI
  app.post("/api/checkout", (req, res) => {
    const { dni, paymentMethod } = req.body;
    if (!dni) return res.status(400).json({ error: "DNI de cliente requerido" });

    const cleanDni = String(dni).trim();
    const state = readState();

    // Find all pending tickets for this client
    const pendingTickets = state.tickets.filter(t => t.dni === cleanDni && t.status === "pending");

    if (pendingTickets.length === 0) {
      return res.status(400).json({ error: "No hay servicios pendientes para cobrar con este DNI" });
    }

    const client = state.clients.find(c => c.dni === cleanDni);
    const clientName = client ? client.name : `Cliente ${cleanDni}`;
    const totalAmount = pendingTickets.reduce((sum, t) => sum + t.price, 0);
    const visitId = `v-${generateId()}`;

    // Create completed tickets with Checkout IDs
    pendingTickets.forEach(t => {
      t.status = "completed";
      t.checkoutId = visitId;
    });

    const newVisit: Visit = {
      id: visitId,
      dni: cleanDni,
      clientName,
      dateTime: new Date().toISOString(),
      tickets: JSON.parse(JSON.stringify(pendingTickets)), // Clone
      totalAmount,
      paymentMethod: paymentMethod || "Efectivo"
    };

    state.visits.push(newVisit);
    writeState(state);

    res.json({ success: true, visit: newVisit });
  });

  // Update client information
  app.post("/api/clients/update", (req, res) => {
    const { dni, name } = req.body;
    if (!dni || !name) return res.status(400).json({ error: "DNI y nombre requeridos" });

    const cleanDni = String(dni).trim();
    const cleanName = String(name).trim();

    const state = readState();
    const client = state.clients.find(c => c.dni === cleanDni);

    if (client) {
      client.name = cleanName;
      // Also update pending tickets
      state.tickets.forEach(t => {
        if (t.dni === cleanDni && t.status === "pending") {
          t.clientName = cleanName;
        }
      });
      writeState(state);
      return res.json({ success: true, client });
    }

    // Otherwise, create a new profile spacer
    const newClient: ClientProfile = {
      dni: cleanDni,
      name: cleanName,
      createdAt: new Date().toISOString()
    };
    state.clients.push(newClient);
    writeState(state);
    res.json({ success: true, client: newClient });
  });

  // Toggle active status, add or delete raw Stylist
  app.post("/api/stylists", (req, res) => {
    const { name, specialty, dni, action } = req.body;

    const state = readState();

    if (action === "toggle") {
      const { id } = req.body;
      const stylist = state.stylists.find(s => s.id === id);
      if (stylist) {
        stylist.isActive = !stylist.isActive;
        writeState(state);
        return res.json({ success: true, stylist });
      }
      return res.status(404).json({ error: "Personal no encontrado" });
    }

    if (action === "delete") {
      const { id } = req.body;
      const index = state.stylists.findIndex(s => s.id === id);
      if (index !== -1) {
        const deleted = state.stylists.splice(index, 1)[0];
        writeState(state);
        return res.json({ success: true, message: `Colaborador ${deleted.name} eliminado.` });
      }
      return res.status(404).json({ error: "Personal no encontrado" });
    }

    if (!name || !specialty || !dni) {
      return res.status(400).json({ error: "Faltan datos del personal (Nombre, Especialidad y DNI)" });
    }

    const cleanName = String(name).trim();
    const cleanDni = String(dni).trim();

    // Prevent duplicates
    if (state.stylists.some(s => s.name.toLowerCase() === cleanName.toLowerCase())) {
      return res.status(400).json({ error: `El estilista "${cleanName}" ya está registrado.` });
    }
    if (state.stylists.some(s => s.dni === cleanDni)) {
      return res.status(400).json({ error: `El DNI ${cleanDni} ya está asignado a otro estilista.` });
    }

    const newStylist: Stylist = {
      id: `stylist-${generateId()}`,
      name: cleanName,
      specialty,
      isActive: true,
      dni: cleanDni
    };

    state.stylists.push(newStylist);
    writeState(state);

    res.status(201).json({ success: true, stylist: newStylist });
  });

  // Receptionist account registration
  app.post("/api/receptionists/register", (req, res) => {
    const { username, name, password } = req.body;
    if (!username || !name || !password) {
      return res.status(400).json({ error: "Faltan completar campos obligatorios de registro" });
    }

    const state = readState();
    const cleanUsername = String(username).trim().toLowerCase();

    if (state.receptionists && state.receptionists.some(r => r.username.toLowerCase() === cleanUsername)) {
      return res.status(400).json({ error: "El nombre de usuario para recepción ya está registrado" });
    }

    const newReceptionist = {
      id: `rec-${generateId()}`,
      username: cleanUsername,
      name: String(name).trim(),
      password: String(password)
    };

    if (!state.receptionists) {
      state.receptionists = [];
    }
    state.receptionists.push(newReceptionist);
    writeState(state);

    res.status(201).json({ 
      success: true, 
      receptionist: { id: newReceptionist.id, username: newReceptionist.username, name: newReceptionist.name } 
    });
  });

  // Receptionist login
  app.post("/api/receptionists/login", (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Ingrese usuario y contraseña de recepción" });
    }

    const state = readState();
    const cleanUsername = String(username).trim().toLowerCase();
    const receptionist = state.receptionists && state.receptionists.find(
      r => r.username.toLowerCase() === cleanUsername && r.password === String(password)
    );

    if (receptionist) {
      return res.json({ 
        success: true, 
        user: { id: receptionist.id, username: receptionist.username, name: receptionist.name, role: "receptionist" } 
      });
    }

    res.status(401).json({ error: "Usuario o contraseña de recepción incorrectos" });
  });

  // Stylist self login using their registered DNI
  app.post("/api/stylists/login", (req, res) => {
    const { dni } = req.body;
    if (!dni) {
      return res.status(400).json({ error: "Ingrese su documento DNI de estilista" });
    }

    const state = readState();
    const cleanDni = String(dni).trim();
    const stylist = state.stylists.find(s => s.dni === cleanDni);

    if (!stylist) {
      return res.status(401).json({ error: "Código de verificación (DNI) no coincide con ningún estilista registrado." });
    }

    if (!stylist.isActive) {
      return res.status(401).json({ error: `El estilista ${stylist.name} se encuentra suspendido.` });
    }

    res.json({ 
      success: true, 
      user: { id: stylist.id, name: stylist.name, specialty: stylist.specialty, dni: stylist.dni, role: "stylist" } 
    });
  });

  // Add a new service
  app.post("/api/services", (req, res) => {
    const { category, name, price } = req.body;

    if (!category || !name || price === undefined) {
      return res.status(400).json({ error: "Faltan datos obligatorios del servicio (Categoría, Nombre y Precio)" });
    }

    const cleanCategory = String(category).trim();
    const cleanName = String(name).trim();
    const cleanPrice = Number(price);

    if (isNaN(cleanPrice) || cleanPrice <= 0) {
      return res.status(400).json({ error: "El precio debe ser un número válido mayor a 0." });
    }

    const state = readState();

    // Prevent duplicates in same category
    const isDuplicate = state.services.some(
      s => s.category.toLowerCase() === cleanCategory.toLowerCase() && s.name.toLowerCase() === cleanName.toLowerCase()
    );

    if (isDuplicate) {
      return res.status(400).json({ error: `El servicio "${cleanName}" ya está registrado en la categoría "${cleanCategory}".` });
    }

    const newService: Service = {
      id: `service-${generateId()}`,
      category: cleanCategory,
      name: cleanName,
      price: cleanPrice
    };

    state.services.push(newService);
    writeState(state);

    res.status(201).json({ success: true, service: newService });
  });

  // Delete a service
  app.delete("/api/services/:id", (req, res) => {
    const { id } = req.params;
    const state = readState();
    
    const initialLength = state.services.length;
    state.services = state.services.filter(s => s.id !== id);

    if (state.services.length === initialLength) {
      return res.status(404).json({ error: "Servicio no encontrado" });
    }

    writeState(state);
    res.json({ success: true });
  });

  // Setup Vite Dev Server / Static Asset Handler
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production serves compiled files from dist/
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
