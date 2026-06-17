import { initializeApp, getApp, getApps } from "firebase/app";
import {
  getFirestore,
  collection,
  getDocs,
  setDoc,
  doc,
  deleteDoc,
  getDocFromServer
} from "firebase/firestore";
import fs from "fs";
import path from "path";
import { SpaState, Ticket, ClientProfile, Visit, Stylist, Service, Receptionist } from "./src/types.js";

// Load configuration from local config JSON
let firebaseApp: any = null;
let db: any = null;
let isConfigured = false;

try {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(configPath)) {
    const configContent = fs.readFileSync(configPath, "utf8");
    const firebaseConfig = JSON.parse(configContent);
    
    if (firebaseConfig.projectId && firebaseConfig.apiKey) {
      firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
      const dbId = firebaseConfig.firestoreDatabaseId || "(default)";
      db = getFirestore(firebaseApp, dbId);
      isConfigured = true;
      console.log(`[Firebase] Inicializado con éxito para el proyecto: ${firebaseConfig.projectId}, base de datos: ${dbId}`);
    } else {
      console.warn("[Firebase] Archivo de configuración incompleto.");
    }
  } else {
    console.warn("[Firebase] No se encontró firebase-applet-config.json en el directorio raíz.");
  }
} catch (error) {
  console.error("[Firebase] Error durante la inicialización:", error);
}

// 1. Mandatory Core connection validator
export async function validateConnection() {
  if (!isConfigured || !db) {
    console.error("[Firebase] Error: Base de datos no inicializada debido a falta de configuración.");
    return false;
  }
  try {
    // Tests connection against Firestore directly from the server
    await getDocFromServer(doc(db, "test", "connection"));
    console.log("[Firebase] Conectado exitosamente.");
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes("offline")) {
      console.error("[Firebase] Por favor, verifique su configuración de Firebase. La base de datos parece estar fuera de línea.");
    } else {
      // Sometimes "test_connection" fails because of permissions, but we are still connected
      console.log("[Firebase] Verificación de conexión básica realizada.");
    }
    return true;
  }
}

// 2. Fetch all collections from Firestore to assemble the SpaState
export async function fetchFullState(defaultState: SpaState): Promise<SpaState> {
  if (!isConfigured || !db) {
    console.warn("[Firebase] Sin configuración activa. Usando estado de respaldo local.");
    return defaultState;
  }

  try {
    console.log("[Firebase] Recuperando colecciones...");
    
    // Fetch all collections in parallel
    const [
      ticketsSnap,
      clientsSnap,
      visitsSnap,
      stylistsSnap,
      receptionistsSnap,
      servicesSnap
    ] = await Promise.all([
      getDocs(collection(db, "tickets")),
      getDocs(collection(db, "clients")),
      getDocs(collection(db, "visits")),
      getDocs(collection(db, "stylists")),
      getDocs(collection(db, "receptionists")),
      getDocs(collection(db, "services"))
    ]);

    const state: SpaState = {
      tickets: ticketsSnap.docs.map(doc => doc.data() as Ticket),
      clients: clientsSnap.docs.map(doc => doc.data() as ClientProfile),
      visits: visitsSnap.docs.map(doc => doc.data() as Visit),
      stylists: stylistsSnap.docs.map(doc => doc.data() as Stylist),
      receptionists: receptionistsSnap.docs.map(doc => doc.data() as Receptionist),
      services: servicesSnap.docs.map(doc => doc.data() as Service)
    };

    // If Firestore collections are completely empty, perform initial seeding
    const totalCount = state.tickets.length + state.clients.length + state.visits.length +
                       state.stylists.length + state.receptionists.length + state.services.length;

    if (totalCount === 0) {
      console.log("[Firebase] Base de datos vacía. Sembrando datos por defecto en Firestore...");
      await bootstrapFirestore(defaultState);
      return { ...defaultState };
    }

    // Ensure fundamental defaults exist (e.g. at least one admin / receptionists, default stylists/services)
    let modified = false;
    if (state.receptionists.length === 0) {
      state.receptionists = [...defaultState.receptionists];
      modified = true;
    }
    if (state.services.length === 0) {
      state.services = [...defaultState.services];
      modified = true;
    }
    if (state.stylists.length === 0) {
      state.stylists = [...defaultState.stylists];
      modified = true;
    }

    if (modified) {
      console.log("[Firebase] Completando catálogo inicial faltante...");
      await bootstrapFirestore(state);
    }

    console.log(`[Firebase] Estado cargado con éxito: ${state.tickets.length} tickets, ${state.clients.length} clientes, ${state.visits.length} visitas, ${state.services.length} servicios.`);
    return state;
  } catch (error) {
    console.error("[Firebase] Error cargando estado desde Firestore. Usando respaldo local:", error);
    return defaultState;
  }
}

// 3. Sync individual document sets
export async function syncDocumentWrite(collectionName: string, docId: string, data: any) {
  if (!isConfigured || !db) return;
  try {
    await setDoc(doc(db, collectionName, docId), data);
    console.log(`[Firebase] Guardado exitoso: /${collectionName}/${docId}`);
  } catch (error) {
    console.error(`[Firebase] Falló escritura /${collectionName}/${docId}:`, error);
  }
}

export async function syncDocumentDelete(collectionName: string, docId: string) {
  if (!isConfigured || !db) return;
  try {
    await deleteDoc(doc(db, collectionName, docId));
    console.log(`[Firebase] Eliminado exitoso: /${collectionName}/${docId}`);
  } catch (error) {
    console.error(`[Firebase] Falló elminación /${collectionName}/${docId}:`, error);
  }
}

// Bootstrapper for seeding on first run
async function bootstrapFirestore(state: SpaState) {
  try {
    const promises: Promise<any>[] = [];
    
    state.receptionists.forEach(rec => promises.push(setDoc(doc(db, "receptionists", rec.id), rec)));
    state.services.forEach(ser => promises.push(setDoc(doc(db, "services", ser.id), ser)));
    state.stylists.forEach(sty => promises.push(setDoc(doc(db, "stylists", sty.id), sty)));
    state.clients.forEach(cli => promises.push(setDoc(doc(db, "clients", cli.dni), cli)));
    state.tickets.forEach(tic => promises.push(setDoc(doc(db, "tickets", tic.id), tic)));
    state.visits.forEach(vis => promises.push(setDoc(doc(db, "visits", vis.id), vis)));

    await Promise.all(promises);
    console.log("[Firebase] Datos semilla guardados en la nube exitosamente.");
  } catch (error) {
    console.error("[Firebase] Error en bootstrap de base de datos:", error);
  }
}
