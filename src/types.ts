export type ServiceCategory = 'cuts' | 'color' | 'treatments';

export interface Service {
  id: string;
  name: string;
  category: ServiceCategory;
  description: string;
  durationMin: number;
  price: number;
}

export interface Stylist {
  id: string;
  name: string;
  role: string;
  specialty: string;
  bio: string;
  experienceYears: number;
  imageUrl: string;
  /** 0 = Sunday, 1 = Monday, ... 6 = Saturday */
  workingDays: number[];
  /** Minutes from midnight */
  shiftStartMin: number;
  shiftEndMin: number;
  serviceIds: string[];
}

export type AppointmentStatus = 'confirmed' | 'rescheduled' | 'cancelled';

export interface Appointment {
  id: string;
  referenceCode: string;
  serviceId: string;
  stylistId: string;
  requestedAnyStylist: boolean;
  /** Local YYYY-MM-DD */
  dateISO: string;
  /** Minutes from midnight */
  startMin: number;
  durationMin: number;
  price: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  notes: string;
  status: AppointmentStatus;
  source: 'sample' | 'demo';
  createdAt: string;
  updatedAt?: string;
}

export type AppView = 'home' | 'book' | 'dashboard';

export type BookingStep = 1 | 2 | 3 | 4 | 5;

export interface BookingDraft {
  serviceId: string | null;
  /** 'any' or stylist id */
  stylistSelection: 'any' | string | null;
  dateISO: string | null;
  startMin: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  notes: string;
}

export interface AvailableSlot {
  startMin: number;
  availableStylistIds: string[];
}

export interface SalonInfo {
  name: string;
  tagline: string;
  address: string;
  cityState: string;
  phone: string;
  email: string;
  hoursSummary: string;
  closedNote: string;
  heroImageUrl: string;
  /** Salon schedule window in minutes from midnight */
  openMin: number;
  closeMin: number;
  /** Slot increment in minutes */
  slotStepMin: number;
  /** 0 = Sunday ... 6 = Saturday */
  openDays: number[];
}
