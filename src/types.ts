/**
 * Types and interfaces for the Spa Salon Management app.
 */

export interface Ticket {
  id: string;
  dni: string;
  clientName: string;
  stylist: string;
  serviceName: string;
  price: number;
  timestamp: string;
  status: 'pending' | 'completed'; // 'pending' means currently being accumulated in reception; 'completed' means paid & closed
  checkoutId?: string; // links to a completed Visit
}

export interface ClientProfile {
  dni: string;
  name: string;
  createdAt: string;
}

export interface Visit {
  id: string;
  dni: string;
  clientName: string;
  dateTime: string;
  tickets: Ticket[];
  totalAmount: number;
  paymentMethod: 'Efectivo' | 'Tarjeta' | 'Yape' | 'Plin';
}

export interface Stylist {
  id: string;
  name: string;
  specialty: 'Estilista' | 'Cosmiatra' | 'Manicurista' | 'Barbero' | 'Masajista';
  isActive: boolean;
  dni: string; // The DNI used as the verification code for login
}

export interface Service {
  id: string;
  category: string;
  name: string;
  price: number;
}

export interface Receptionist {
  id: string;
  username: string;
  name: string;
  password?: string;
}

export interface SpaState {
  tickets: Ticket[];
  clients: ClientProfile[];
  visits: Visit[];
  stylists: Stylist[];
  receptionists: Receptionist[];
  services: Service[];
}
