import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  updateDoc,
  query,
  where,
  onSnapshot
} from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";
import { Ticket, ClientProfile, Visit, Stylist, Service, Receptionist, SpaState } from "./types";

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || "(default)");

const generateId = () => Math.random().toString(36).substring(2, 9);

export const defaultState = {
  tickets: [
    {
      id: "t-1",
      dni: "11223344",
      clientName: "Valeria Mendoza",
      stylist: "Sofía Alva",
      serviceName: "Corte de Cabello Dama",
      price: 65,
      timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
      status: "pending" as const
    },
    {
      id: "t-2",
      dni: "11223344",
      clientName: "Valeria Mendoza",
      stylist: "Lucía Méndez",
      serviceName: "Manicure Express",
      price: 25,
      timestamp: new Date(Date.now() - 3600000 * 1.8).toISOString(),
      status: "pending" as const
    },
    {
      id: "t-3",
      dni: "77889900",
      clientName: "Roberto Palacios",
      stylist: "Carlos Ruiz",
      serviceName: "Corte y Lavado Caballero",
      price: 50,
      timestamp: new Date(Date.now() - 3600000 * 0.5).toISOString(),
      status: "pending" as const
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
      dateTime: new Date(Date.now() - 1 * 24 * 3600000).toISOString(),
      tickets: [
        {
          id: "ht-1",
          dni: "87654321",
          clientName: "Renzo Pinedo",
          stylist: "Carlos Ruiz",
          serviceName: "Corte de Cabello Caballero",
          price: 45,
          timestamp: new Date(Date.now() - 1 * 24 * 3600000 - 1800000).toISOString(),
          status: "completed" as const
        }
      ],
      totalAmount: 45,
      paymentMethod: "Yape" as const
    },
    {
      id: "v-2",
      dni: "44556677",
      clientName: "Clara Luna",
      dateTime: new Date(Date.now() - 3 * 24 * 3600000).toISOString(),
      tickets: [
        {
          id: "ht-2",
          dni: "44556677",
          clientName: "Clara Luna",
          stylist: "Ana Valdivia",
          serviceName: "Limpieza Facial Profunda",
          price: 120,
          timestamp: new Date(Date.now() - 3 * 24 * 3600000 - 3600000).toISOString(),
          status: "completed" as const
        },
        {
          id: "ht-3",
          dni: "44556677",
          clientName: "Clara Luna",
          stylist: "César Ramos",
          serviceName: "Masaje Relajante Express",
          price: 60,
          timestamp: new Date(Date.now() - 3 * 24 * 3600000 - 1800000).toISOString(),
          status: "completed" as const
        }
      ],
      totalAmount: 180,
      paymentMethod: "Tarjeta" as const
    }
  ],
  stylists: [
    { id: "stylist-1", name: "Sofía Alva", specialty: "Estilista" as const, isActive: true, dni: "11111111" },
    { id: "stylist-2", name: "Carlos Ruiz", specialty: "Barbero" as const, isActive: true, dni: "22222222" },
    { id: "stylist-3", name: "Ana Valdivia", specialty: "Cosmiatra" as const, isActive: true, dni: "33333333" },
    { id: "stylist-4", name: "Lucía Méndez", specialty: "Manicurista" as const, isActive: true, dni: "44444444" },
    { id: "stylist-5", name: "César Ramos", specialty: "Masajista" as const, isActive: true, dni: "55555555" }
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

// Check if collections are empty and seed defaultState data
export async function seedIfNeeded() {
  try {
    const checkColl = async (name: string, dataArray: any[]) => {
      const snap = await getDocs(collection(db, name));
      if (snap.empty) {
        console.log(`[SEED] Seeding collection: ${name}`);
        const promises = dataArray.map(item => {
          const docId = name === "clients" ? item.dni : item.id;
          return setDoc(doc(db, name, docId), item);
        });
        await Promise.all(promises);
      }
    };
    
    await checkColl("receptionists", defaultState.receptionists);
    await checkColl("services", defaultState.services);
    await checkColl("stylists", defaultState.stylists);
    await checkColl("clients", defaultState.clients);
    await checkColl("tickets", defaultState.tickets);
    await checkColl("visits", defaultState.visits);
  } catch (error) {
    console.error("Error during database seeding:", error);
  }
}

// Subscribe to real-time updates for all collections
export function subscribeToSpaState(onUpdate: (state: SpaState) => void) {
  let tickets: Ticket[] = [];
  let clients: ClientProfile[] = [];
  let visits: Visit[] = [];
  let stylists: Stylist[] = [];
  let receptionists: Receptionist[] = [];
  let services: Service[] = [];

  const triggerUpdate = () => {
    onUpdate({
      tickets: [...tickets].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
      clients,
      visits: [...visits].sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime()),
      stylists,
      receptionists,
      services
    });
  };

  const unsubTickets = onSnapshot(collection(db, "tickets"), (snap) => {
    tickets = snap.docs.map(d => d.data() as Ticket);
    triggerUpdate();
  });

  const unsubClients = onSnapshot(collection(db, "clients"), (snap) => {
    clients = snap.docs.map(d => d.data() as ClientProfile);
    triggerUpdate();
  });

  const unsubVisits = onSnapshot(collection(db, "visits"), (snap) => {
    visits = snap.docs.map(d => d.data() as Visit);
    triggerUpdate();
  });

  const unsubStylists = onSnapshot(collection(db, "stylists"), (snap) => {
    stylists = snap.docs.map(d => d.data() as Stylist);
    triggerUpdate();
  });

  const unsubReceptionists = onSnapshot(collection(db, "receptionists"), (snap) => {
    receptionists = snap.docs.map(d => d.data() as Receptionist);
    triggerUpdate();
  });

  const unsubServices = onSnapshot(collection(db, "services"), (snap) => {
    services = snap.docs.map(d => d.data() as Service);
    triggerUpdate();
  });

  return () => {
    unsubTickets();
    unsubClients();
    unsubVisits();
    unsubStylists();
    unsubReceptionists();
    unsubServices();
  };
}

// 1. ADD TICKET
export async function addTicket(ticketData: {
  dni: string;
  clientName: string;
  stylist: string;
  serviceName: string;
  price: number;
}): Promise<boolean> {
  try {
    const cleanDni = String(ticketData.dni).trim();
    const cleanClientName = ticketData.clientName ? String(ticketData.clientName).trim() : `Cliente ${cleanDni.substring(Math.max(0, cleanDni.length - 4))}`;
    
    // Check if client exists
    const clientRef = doc(db, "clients", cleanDni);
    const clientSanity = await getDoc(clientRef);
    let finalClientName = cleanClientName;

    if (!clientSanity.exists()) {
      const newClient = {
        dni: cleanDni,
        name: cleanClientName,
        createdAt: new Date().toISOString()
      };
      await setDoc(clientRef, newClient);
    } else {
      const clientData = clientSanity.data() as ClientProfile;
      finalClientName = clientData.name;
    }

    const ticketId = `t-${generateId()}`;
    const newTicket: Ticket = {
      id: ticketId,
      dni: cleanDni,
      clientName: finalClientName,
      stylist: ticketData.stylist,
      serviceName: String(ticketData.serviceName).trim(),
      price: Number(ticketData.price),
      timestamp: new Date().toISOString(),
      status: "pending"
    };

    await setDoc(doc(db, "tickets", ticketId), newTicket);
    return true;
  } catch (error) {
    console.error("Error adding ticket client-side:", error);
    return false;
  }
}

// 2. DELETE TICKET
export async function removeTicket(id: string): Promise<boolean> {
  try {
    const ticketRef = doc(db, "tickets", id);
    const ticketSnap = await getDoc(ticketRef);
    if (!ticketSnap.exists()) return false;
    
    const ticket = ticketSnap.data() as Ticket;
    if (ticket.status === "completed") {
      console.warn("Cannot delete checked-out ticket");
      return false;
    }

    await deleteDoc(ticketRef);
    return true;
  } catch (error) {
    console.error("Error deleting ticket client-side:", error);
    return false;
  }
}

// 3. CHECKOUT TICKETS FOR CLIENT
export async function checkout(dni: string, paymentMethod: string): Promise<boolean> {
  try {
    const cleanDni = String(dni).trim();
    
    // Find all outstanding tickets for this client
    const ticketsSnap = await getDocs(collection(db, "tickets"));
    const pendingTickets = ticketsSnap.docs
      .map(d => d.data() as Ticket)
      .filter(t => t.dni === cleanDni && t.status === "pending");

    if (pendingTickets.length === 0) return false;

    // Get client name
    const clientRef = doc(db, "clients", cleanDni);
    const clientSnap = await getDoc(clientRef);
    const clientName = clientSnap.exists() ? (clientSnap.data() as ClientProfile).name : `Cliente ${cleanDni}`;

    const totalAmount = pendingTickets.reduce((sum, t) => sum + t.price, 0);
    const visitId = `v-${generateId()}`;

    // Bulk update tickets status to completed and set checkoutId
    const updatePromises = pendingTickets.map(t => {
      return setDoc(doc(db, "tickets", t.id), {
        ...t,
        status: "completed",
        checkoutId: visitId
      });
    });
    await Promise.all(updatePromises);

    // Save visit document
    const newVisit: Visit = {
      id: visitId,
      dni: cleanDni,
      clientName,
      dateTime: new Date().toISOString(),
      tickets: pendingTickets.map(t => ({ ...t, status: "completed", checkoutId: visitId })),
      totalAmount,
      paymentMethod: paymentMethod as any
    };
    await setDoc(doc(db, "visits", visitId), newVisit);
    return true;
  } catch (error) {
    console.error("Error checking out client-side:", error);
    return false;
  }
}

// 4. REGISTER RECEPTIONIST
export async function registerReceptionist(payload: any): Promise<any> {
  try {
    const cleanUsername = String(payload.username).trim().toLowerCase();
    
    // Check if duplicate username
    const recsSnap = await getDocs(collection(db, "receptionists"));
    const exists = recsSnap.docs.some(d => (d.data() as Receptionist).username.toLowerCase() === cleanUsername);
    if (exists) {
      throw new Error("El usuario ya existe");
    }

    const recId = `rec-${generateId()}`;
    const newReceptionist: Receptionist = {
      id: recId,
      username: cleanUsername,
      name: String(payload.name).trim(),
      password: String(payload.password)
    };
    await setDoc(doc(db, "receptionists", recId), newReceptionist);
    return { success: true, receptionist: { id: recId, username: cleanUsername, name: newReceptionist.name } };
  } catch (error: any) {
    console.error("Error registering receptionist client-side:", error);
    return { success: false, error: error.message };
  }
}

// 5. LOGIN RECEPTIONIST
export async function loginReceptionist(payload: any): Promise<any> {
  try {
    const cleanUsername = String(payload.username).trim().toLowerCase();
    const recsSnap = await getDocs(collection(db, "receptionists"));
    
    const foundDoc = recsSnap.docs.find(d => {
      const data = d.data() as Receptionist;
      return data.username.toLowerCase() === cleanUsername && data.password === String(payload.password);
    });

    if (foundDoc) {
      const data = foundDoc.data() as Receptionist;
      return {
        success: true,
        user: { id: data.id, username: data.username, name: data.name, role: "receptionist" }
      };
    }
    return { success: false, error: "Usuario o contraseña de recepción incorrectos." };
  } catch (error: any) {
    console.error("Error logging in receptionist client-side:", error);
    return { success: false, error: error.message };
  }
}

// 6. LOGIN STYLIST WITH DNI
export async function loginStylist(dni: string): Promise<any> {
  try {
    const cleanDni = String(dni).trim();
    const stylistsSnap = await getDocs(collection(db, "stylists"));
    const stylistDoc = stylistsSnap.docs.find(d => (d.data() as Stylist).dni === cleanDni);

    if (!stylistDoc) {
      return { success: false, error: "DNI no coincide con ningún estilista registrado." };
    }

    const stylist = stylistDoc.data() as Stylist;
    if (!stylist.isActive) {
      return { success: false, error: `El estilista ${stylist.name} se encuentra suspendido.` };
    }

    return {
      success: true,
      user: { id: stylist.id, name: stylist.name, specialty: stylist.specialty, dni: stylist.dni, role: "stylist" }
    };
  } catch (error: any) {
    console.error("Error logging in stylist client-side:", error);
    return { success: false, error: error.message };
  }
}

// 7. TOGGLE STYLIST ACTIVE/SUSPENDED
export async function toggleStylist(id: string): Promise<boolean> {
  try {
    const stylistRef = doc(db, "stylists", id);
    const stylistSnap = await getDoc(stylistRef);
    if (!stylistSnap.exists()) return false;

    const stylist = stylistSnap.data() as Stylist;
    await setDoc(stylistRef, {
      ...stylist,
      isActive: !stylist.isActive
    });
    return true;
  } catch (error) {
    console.error("Error toggling stylist client-side:", error);
    return false;
  }
}

// 8. ADD STYLIST
export async function addStylist(payload: any): Promise<any> {
  try {
    const cleanName = String(payload.name).trim();
    const cleanDni = String(payload.dni).trim();
    
    const stylistsSnap = await getDocs(collection(db, "stylists"));
    const duplicatedName = stylistsSnap.docs.some(d => (d.data() as Stylist).name.toLowerCase() === cleanName.toLowerCase());
    const duplicatedDni = stylistsSnap.docs.some(d => (d.data() as Stylist).dni === cleanDni);

    if (duplicatedName) {
      return { success: false, error: `El estilista "${cleanName}" ya está registrado.` };
    }
    if (duplicatedDni) {
      return { success: false, error: `El DNI ${cleanDni} ya está asignado a otro estilista.` };
    }

    const stylistId = `stylist-${generateId()}`;
    const newStylist: Stylist = {
      id: stylistId,
      name: cleanName,
      specialty: payload.specialty,
      isActive: true,
      dni: cleanDni
    };

    await setDoc(doc(db, "stylists", stylistId), newStylist);
    return { success: true, stylist: newStylist };
  } catch (error: any) {
    console.error("Error adding stylist client-side:", error);
    return { success: false, error: error.message };
  }
}

// 9. DELETE STYLIST
export async function deleteStylist(id: string): Promise<boolean> {
  try {
    await deleteDoc(doc(db, "stylists", id));
    return true;
  } catch (error) {
    console.error("Error deleting stylist client-side:", error);
    return false;
  }
}

// 10. ADD SERVICE
export async function addService(category: string, name: string, price: number): Promise<any> {
  try {
    const cleanCategory = String(category).trim();
    const cleanName = String(name).trim();
    const cleanPrice = Number(price);

    const servicesSnap = await getDocs(collection(db, "services"));
    const isDuplicate = servicesSnap.docs.some(d => {
      const s = d.data() as Service;
      return s.category.toLowerCase() === cleanCategory.toLowerCase() && s.name.toLowerCase() === cleanName.toLowerCase();
    });

    if (isDuplicate) {
      return { success: false, error: `El servicio "${cleanName}" ya está registrado en la categoría "${cleanCategory}".` };
    }

    const serviceId = `service-${generateId()}`;
    const newService: Service = {
      id: serviceId,
      category: cleanCategory,
      name: cleanName,
      price: cleanPrice
    };

    await setDoc(doc(db, "services", serviceId), newService);
    return { success: true, service: newService };
  } catch (error: any) {
    console.error("Error adding service client-side:", error);
    return { success: false, error: error.message };
  }
}

// 11. REMOVE SERVICE
export async function removeService(id: string): Promise<boolean> {
  try {
    await deleteDoc(doc(db, "services", id));
    return true;
  } catch (error) {
    console.error("Error removing service client-side:", error);
    return false;
  }
}

// 12. UPDATE CLIENT PROFILE
export async function updateClientProfile(dni: string, name: string): Promise<boolean> {
  try {
    const cleanDni = String(dni).trim();
    const cleanName = String(name).trim();

    const clientRef = doc(db, "clients", cleanDni);
    await setDoc(clientRef, {
      dni: cleanDni,
      name: cleanName,
      createdAt: new Date().toISOString()
    });

    // Also update all pending tickets for this client
    const ticketsSnap = await getDocs(collection(db, "tickets"));
    const pendingTickets = ticketsSnap.docs
      .map(d => d.data() as Ticket)
      .filter(t => t.dni === cleanDni && t.status === "pending");

    const updatePromises = pendingTickets.map(t => {
      return setDoc(doc(db, "tickets", t.id), {
        ...t,
        clientName: cleanName
      });
    });
    await Promise.all(updatePromises);

    return true;
  } catch (error) {
    console.error("Error updating client profile client-side:", error);
    return false;
  }
}
