import { createSeedAppointments } from '../data/salonData';
import { Appointment } from '../types';

const STORAGE_KEY = 'atelier-mara-demo-appointments-v1';

export function loadAppointments(): Appointment[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedAppointments();
      saveAppointments(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seed = createSeedAppointments();
      saveAppointments(seed);
      return seed;
    }
    return parsed as Appointment[];
  } catch {
    return createSeedAppointments();
  }
}

export function saveAppointments(appointments: Appointment[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function resetAppointmentsToSeed(): Appointment[] {
  const seed = createSeedAppointments();
  saveAppointments(seed);
  return seed;
}
