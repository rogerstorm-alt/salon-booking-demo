import { Appointment, AvailableSlot, Service, Stylist } from '../types';

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateISO(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateISO(dateISO: string): Date {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDaysISO(dateISO: string, days: number): string {
  const dt = parseDateISO(dateISO);
  dt.setDate(dt.getDate() + days);
  return formatDateISO(dt);
}

export function getDayOfWeek(dateISO: string): number {
  return parseDateISO(dateISO).getDay();
}

export function getTodayISO(): string {
  return formatDateISO(new Date());
}

export function getFirstOpenDateISO(openDays: number[], fromDateISO?: string): string {
  const start = fromDateISO ?? getTodayISO();
  for (let i = 0; i < 14; i++) {
    const candidate = addDaysISO(start, i);
    if (openDays.includes(getDayOfWeek(candidate))) {
      return candidate;
    }
  }
  return start;
}

export function getUpcomingDates(startDateISO: string, count: number): string[] {
  const dates: string[] = [];
  for (let i = 0; i < count; i++) {
    dates.push(addDaysISO(startDateISO, i));
  }
  return dates;
}

export function formatWeekdayShort(dateISO: string): string {
  return parseDateISO(dateISO).toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatMonthDay(dateISO: string): string {
  return parseDateISO(dateISO).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatDayNumber(dateISO: string): string {
  return String(parseDateISO(dateISO).getDate());
}

export function formatLongDate(dateISO: string): string {
  return parseDateISO(dateISO).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDateWithWeekday(dateISO: string): string {
  return parseDateISO(dateISO).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatMinutesToTime(totalMinutes: number): string {
  const hours24 = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${pad2(mins)} ${period}`;
}

export function formatTimeRange(startMin: number, durationMin: number): string {
  return `${formatMinutesToTime(startMin)} – ${formatMinutesToTime(startMin + durationMin)}`;
}

export function formatDuration(durationMin: number): string {
  if (durationMin < 60) return `${durationMin} min`;
  const hrs = Math.floor(durationMin / 60);
  const rem = durationMin % 60;
  if (rem === 0) return `${hrs} hr`;
  return `${hrs} hr ${rem} min`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getEligibleStylists(stylists: Stylist[], serviceId: string | null): Stylist[] {
  if (!serviceId) return stylists;
  return stylists.filter((s) => s.serviceIds.includes(serviceId));
}

export function isStylistWorkingOnDate(stylist: Stylist, dateISO: string): boolean {
  return stylist.workingDays.includes(getDayOfWeek(dateISO));
}

/**
 * Overlap rule: [startMin, endMin) overlaps [a.startMin, a.startMin + a.durationMin)
 * iff startMin < existingEnd && endMin > existingStart.
 * Adjacent back-to-back bookings (e.g. 10:00–11:00 and 11:00–12:00) do NOT overlap.
 */
export function hasAppointmentOverlap(
  appointments: Appointment[],
  stylistId: string,
  dateISO: string,
  startMin: number,
  durationMin: number,
  excludeAppointmentId?: string
): boolean {
  const endMin = startMin + durationMin;
  return appointments.some((appt) => {
    if (appt.status === 'cancelled') return false;
    if (excludeAppointmentId && appt.id === excludeAppointmentId) return false;
    if (appt.stylistId !== stylistId || appt.dateISO !== dateISO) return false;
    const existingEnd = appt.startMin + appt.durationMin;
    return startMin < existingEnd && endMin > appt.startMin;
  });
}

export function getAvailableSlots(params: {
  appointments: Appointment[];
  stylists: Stylist[];
  service: Service;
  dateISO: string;
  stylistSelection: 'any' | string;
  slotStepMin: number;
  excludeAppointmentId?: string;
}): AvailableSlot[] {
  const {
    appointments,
    stylists,
    service,
    dateISO,
    stylistSelection,
    slotStepMin,
    excludeAppointmentId,
  } = params;

  const eligible =
    stylistSelection === 'any'
      ? getEligibleStylists(stylists, service.id)
      : stylists.filter((s) => s.id === stylistSelection && s.serviceIds.includes(service.id));

  const workingToday = eligible.filter((s) => isStylistWorkingOnDate(s, dateISO));
  if (workingToday.length === 0) return [];

  const earliestOpen = Math.min(...workingToday.map((s) => s.shiftStartMin));
  const latestClose = Math.max(...workingToday.map((s) => s.shiftEndMin));

  const slots: AvailableSlot[] = [];

  for (let start = earliestOpen; start + service.durationMin <= latestClose; start += slotStepMin) {
    const freeIds: string[] = [];
    for (const stylist of workingToday) {
      if (start < stylist.shiftStartMin || start + service.durationMin > stylist.shiftEndMin) {
        continue;
      }
      const conflict = hasAppointmentOverlap(
        appointments,
        stylist.id,
        dateISO,
        start,
        service.durationMin,
        excludeAppointmentId
      );
      if (!conflict) {
        freeIds.push(stylist.id);
      }
    }
    if (freeIds.length > 0) {
      slots.push({ startMin: start, availableStylistIds: freeIds });
    }
  }

  return slots;
}

/**
 * Picks the available stylist with the fewest booked minutes on that date
 * for balanced scheduling when the customer selects "Any Available Stylist".
 */
export function pickBalancedStylistId(
  appointments: Appointment[],
  availableStylistIds: string[],
  dateISO: string
): string | null {
  if (availableStylistIds.length === 0) return null;
  if (availableStylistIds.length === 1) return availableStylistIds[0];

  let bestId = availableStylistIds[0];
  let bestMinutes = Infinity;

  for (const id of availableStylistIds) {
    const bookedMinutes = appointments
      .filter((a) => a.stylistId === id && a.dateISO === dateISO && a.status !== 'cancelled')
      .reduce((sum, a) => sum + a.durationMin, 0);
    if (bookedMinutes < bestMinutes) {
      bestMinutes = bookedMinutes;
      bestId = id;
    }
  }

  return bestId;
}

export function generateReferenceCode(existingCodes: Set<string>): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = 'AM-';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!existingCodes.has(code)) return code;
  }
  return `AM-${Date.now().toString().slice(-4)}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function formatDayNameList(days: number[]): string {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const sorted = [...days].sort((a, b) => a - b);
  return sorted.map((d) => names[d]).join(', ');
}
