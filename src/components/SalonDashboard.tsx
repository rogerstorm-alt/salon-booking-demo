import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  List,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SALON_INFO, SERVICES, STYLISTS } from '../data/salonData';
import { Appointment, AppointmentStatus } from '../types';
import {
  addDaysISO,
  formatCurrency,
  formatDuration,
  formatLongDate,
  formatMinutesToTime,
  formatTimeRange,
  getDayOfWeek,
  getFirstOpenDateISO,
  isStylistWorkingOnDate,
} from '../utils/scheduling';
import { AppointmentDrawer } from './AppointmentDrawer';
import { StatusLabel } from './StatusLabel';

interface SalonDashboardProps {
  appointments: Appointment[];
  selectedDateISO: string;
  highlightedAppointmentId: string | null;
  onDateChange: (dateISO: string) => void;
  onNewBooking: (preset?: { stylistId?: string; dateISO?: string; startMin?: number }) => void;
  onReschedule: (
    appointmentId: string,
    updates: { dateISO: string; startMin: number; stylistId: string }
  ) => void;
  onCancel: (appointmentId: string) => void;
  onRestore: (appointmentId: string) => void;
  onResetDemoData: () => void;
}

const SLOT_ROW_HEIGHT = 44; // pixels per 30-min row in timeline
const TIMELINE_START = SALON_INFO.openMin; // 9:00 AM
const TIMELINE_END = SALON_INFO.closeMin; // 7:00 PM
const ROW_MINUTES = 30;
const TOTAL_ROWS = (TIMELINE_END - TIMELINE_START) / ROW_MINUTES;

export function SalonDashboard({
  appointments,
  selectedDateISO,
  highlightedAppointmentId,
  onDateChange,
  onNewBooking,
  onReschedule,
  onCancel,
  onRestore,
  onResetDemoData,
}: SalonDashboardProps) {
  const [viewMode, setViewMode] = useState<'timeline' | 'list'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'list' : 'timeline'
  );
  const [stylistFilter, setStylistFilter] = useState<'all' | string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const firstOpenDate = useMemo(() => getFirstOpenDateISO(SALON_INFO.openDays), []);

  // Automatically open newly highlighted appointment? No — highlight clearly in place
  // so user sees the schedule visually first, and can click to open drawer.
  useEffect(() => {
    if (highlightedAppointmentId) {
      setStatusFilter('all');
      setStylistFilter('all');
      setSearchQuery('');
    }
  }, [highlightedAppointmentId]);

  const selectedAppointment = useMemo(
    () => appointments.find((a) => a.id === selectedAppointmentId) ?? null,
    [appointments, selectedAppointmentId]
  );

  const dayOfWeek = getDayOfWeek(selectedDateISO);
  const isSalonOpen = SALON_INFO.openDays.includes(dayOfWeek);

  const appointmentsForDay = useMemo(
    () =>
      appointments
        .filter((a) => a.dateISO === selectedDateISO)
        .sort((a, b) => a.startMin - b.startMin),
    [appointments, selectedDateISO]
  );

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return appointmentsForDay.filter((appt) => {
      if (stylistFilter !== 'all' && appt.stylistId !== stylistFilter) return false;
      if (statusFilter !== 'all' && appt.status !== statusFilter) return false;
      if (q) {
        const svc = SERVICES.find((s) => s.id === appt.serviceId)?.name.toLowerCase() ?? '';
        const sty = STYLISTS.find((s) => s.id === appt.stylistId)?.name.toLowerCase() ?? '';
        const hay = `${appt.customerName} ${appt.referenceCode} ${svc} ${sty}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [appointmentsForDay, stylistFilter, statusFilter, searchQuery]);

  // Day metrics (active = non-cancelled)
  const metrics = useMemo(() => {
    const active = appointmentsForDay.filter((a) => a.status !== 'cancelled');
    const cancelledCount = appointmentsForDay.length - active.length;
    const totalMinutes = active.reduce((sum, a) => sum + a.durationMin, 0);
    const revenue = active.reduce((sum, a) => sum + a.price, 0);
    const demoAdded = active.filter((a) => a.source === 'demo').length;
    return {
      activeCount: active.length,
      bookedHours: (totalMinutes / 60).toFixed(1).replace(/\.0$/, ''),
      revenue,
      cancelledCount,
      demoAdded,
    };
  }, [appointmentsForDay]);

  const displayedStylists = useMemo(
    () =>
      stylistFilter === 'all' ? STYLISTS : STYLISTS.filter((s) => s.id === stylistFilter),
    [stylistFilter]
  );

  const timeTicks = useMemo(() => {
    const ticks: number[] = [];
    for (let m = TIMELINE_START; m < TIMELINE_END; m += ROW_MINUTES) {
      ticks.push(m);
    }
    return ticks;
  }, []);

  // Quick upcoming dates strip that have appointments or are open
  const quickDates = useMemo(() => {
    const unique = new Set<string>([firstOpenDate]);
    for (let i = 1; i <= 4; i++) {
      unique.add(addDaysISO(firstOpenDate, i));
    }
    appointments.forEach((a) => unique.add(a.dateISO));
    return Array.from(unique).sort().slice(0, 6);
  }, [appointments, firstOpenDate]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 animate-soft-in">
      {/* Top Heading Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
        <div>
          <p className="text-xs font-medium text-ink-muted mb-1.5">
            Salon Staff View · Local Demo Data
          </p>
          <h1 className="font-serif text-3xl sm:text-[38px] leading-tight text-ink">
            Day schedule
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {confirmReset ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#fbecec] border border-[#ebcaca] rounded-md text-xs text-[#7e1f1f]">
              <span>Reset to original sample data?</span>
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setConfirmReset(false);
                  setSelectedAppointmentId(null);
                }}
                className="font-semibold underline hover:no-underline"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-ink-secondary hover:text-ink"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-ink-secondary bg-surface border border-stone-line hover:border-stone-strong hover:text-ink rounded-md transition-colors min-h-[42px]"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset Demo Data</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNewBooking({ dateISO: isSalonOpen ? selectedDateISO : firstOpenDate })}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-medium text-white bg-pine hover:bg-pine-hover rounded-md transition-colors min-h-[42px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Booking</span>
          </button>
        </div>
      </div>

      {/* Day Navigation Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center border border-stone-line bg-surface rounded-md overflow-hidden">
            <button
              type="button"
              onClick={() => onDateChange(addDaysISO(selectedDateISO, -1))}
              aria-label="Previous day"
              className="p-2.5 text-ink-secondary hover:text-ink hover:bg-stone-soft transition-colors min-h-[42px] min-w-[42px] flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onDateChange(firstOpenDate)}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-ink border-x border-stone-line hover:bg-stone-soft transition-colors min-h-[42px] whitespace-nowrap"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => onDateChange(addDaysISO(selectedDateISO, 1))}
              aria-label="Next day"
              className="p-2.5 text-ink-secondary hover:text-ink hover:bg-stone-soft transition-colors min-h-[42px] min-w-[42px] flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <input
            type="date"
            aria-label="Select schedule date"
            value={selectedDateISO}
            onChange={(e) => {
              if (e.target.value) onDateChange(e.target.value);
            }}
            className="px-3 py-2 text-sm text-ink bg-surface border border-stone-line focus:border-pine rounded-md min-h-[42px] tabular-nums"
          />

          <div className="ml-1">
            <p className="text-sm sm:text-base font-semibold text-ink">
              {formatLongDate(selectedDateISO)}
            </p>
            <p className="text-xs text-ink-muted">
              {isSalonOpen ? 'Studio open · 9:00 AM–7:00 PM' : 'Closed Mondays'}
            </p>
          </div>
        </div>

        {/* Quick date shortcuts showing booking counts */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {quickDates.map((d) => {
            const count = appointments.filter(
              (a) => a.dateISO === d && a.status !== 'cancelled'
            ).length;
            const active = d === selectedDateISO;
            const label = new Date(`${d}T12:00:00`).toLocaleDateString('en-US', {
              weekday: 'short',
              day: 'numeric',
            });
            return (
              <button
                key={d}
                type="button"
                onClick={() => onDateChange(d)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 tabular-nums transition-colors min-h-[36px] ${
                  active
                    ? 'bg-pine text-white border-pine'
                    : 'bg-surface text-ink-secondary border-stone-line hover:border-pine hover:text-ink'
                }`}
              >
                {label}
                {count > 0 && (
                  <span className={`ml-1.5 ${active ? 'text-white/80' : 'text-ink-muted'}`}>
                    ({count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Single-Row Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-5 border-y border-stone-line mb-6">
        <div>
          <p className="text-xs text-ink-muted mb-1">Active Appointments</p>
          <p className="font-serif text-2xl text-ink tabular-nums">
            {metrics.activeCount}
            {metrics.demoAdded > 0 && (
              <span className="font-sans text-xs font-medium text-pine ml-2">
                ({metrics.demoAdded} new demo)
              </span>
            )}
          </p>
        </div>
        <div>
          <p className="text-xs text-ink-muted mb-1">Booked Hours</p>
          <p className="font-serif text-2xl text-ink tabular-nums">{metrics.bookedHours} hrs</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted mb-1">Demo Revenue</p>
          <p className="font-serif text-2xl text-ink tabular-nums">
            {formatCurrency(metrics.revenue)}
          </p>
        </div>
        <div>
          <p className="text-xs text-ink-muted mb-1">Cancelled</p>
          <p className="font-serif text-2xl text-ink tabular-nums">{metrics.cancelledCount}</p>
        </div>
      </div>

      {/* Filter & View Switch Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Search guest, service, or code..."
              aria-label="Search appointments"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm text-ink bg-surface border border-stone-line focus:border-pine rounded-md min-h-[40px]"
            />
          </div>

          <select
            aria-label="Filter by stylist"
            value={stylistFilter}
            onChange={(e) => setStylistFilter(e.target.value)}
            className="px-3 py-2 text-sm text-ink bg-surface border border-stone-line focus:border-pine rounded-md min-h-[40px]"
          >
            <option value="all">All stylists</option>
            {STYLISTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | AppointmentStatus)}
            className="px-3 py-2 text-sm text-ink bg-surface border border-stone-line focus:border-pine rounded-md min-h-[40px]"
          >
            <option value="all">All statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="rescheduled">Rescheduled</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {/* View Toggle */}
        <div
          role="group"
          aria-label="Schedule display mode"
          className="inline-flex items-center gap-1 p-1 bg-stone-soft rounded-lg self-start lg:self-auto"
        >
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            aria-pressed={viewMode === 'timeline'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors min-h-[34px] ${
              viewMode === 'timeline'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Timeline</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors min-h-[34px] ${
              viewMode === 'list'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <List className="w-3.5 h-3.5" aria-hidden="true" />
            <span>List</span>
          </button>
        </div>
      </div>

      {/* Closed Day Notice */}
      {!isSalonOpen ? (
        <div className="bg-surface border border-stone-line rounded-xl p-10 text-center">
          <p className="font-serif text-2xl text-ink mb-2">Studio closed on Mondays</p>
          <p className="text-sm text-ink-secondary mb-5 max-w-[44ch] mx-auto">
            No appointments are scheduled on Mondays. Jump to the next open day to inspect the
            staff calendar or add a booking.
          </p>
          <button
            type="button"
            onClick={() => onDateChange(getFirstOpenDateISO(SALON_INFO.openDays, selectedDateISO))}
            className="px-5 py-2.5 text-sm font-medium text-white bg-pine hover:bg-pine-hover rounded-md transition-colors min-h-[42px]"
          >
            Go to Next Open Day
          </button>
        </div>
      ) : viewMode === 'timeline' ? (
        /* TIMELINE GRID VIEW */
        <div className="bg-surface border border-stone-line rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[760px]">
              {/* Stylist Column Headers */}
              <div
                className="grid border-b border-stone-line bg-stone-soft/60"
                style={{
                  gridTemplateColumns: `76px repeat(${displayedStylists.length}, minmax(170px, 1fr))`,
                }}
              >
                <div className="p-3 text-[11px] font-medium text-ink-muted flex items-end">
                  Time
                </div>
                {displayedStylists.map((stylist) => {
                  const working = isStylistWorkingOnDate(stylist, selectedDateISO);
                  const count = appointmentsForDay.filter(
                    (a) => a.stylistId === stylist.id && a.status !== 'cancelled'
                  ).length;
                  return (
                    <div key={stylist.id} className="p-3.5 border-l border-stone-line">
                      <p className="text-sm font-semibold text-ink truncate">{stylist.name}</p>
                      <p className="text-[11px] text-ink-muted tabular-nums mt-0.5 truncate">
                        {working
                          ? `${formatMinutesToTime(stylist.shiftStartMin)}–${formatMinutesToTime(
                              stylist.shiftEndMin
                            )} · ${count} booked`
                          : 'Off duty'}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Time Rows + Appointment Overlay */}
              <div
                className="grid relative"
                style={{
                  gridTemplateColumns: `76px repeat(${displayedStylists.length}, minmax(170px, 1fr))`,
                }}
              >
                {/* Left Time Axis */}
                <div className="relative" style={{ height: `${TOTAL_ROWS * SLOT_ROW_HEIGHT}px` }}>
                  {timeTicks.map((tickMin, idx) => (
                    <div
                      key={tickMin}
                      style={{ top: `${idx * SLOT_ROW_HEIGHT}px`, height: `${SLOT_ROW_HEIGHT}px` }}
                      className="absolute inset-x-0 px-2.5 pt-1.5 text-[11px] text-ink-muted tabular-nums border-t border-stone-line/70 first:border-t-0"
                    >
                      {tickMin % 60 === 0 ? formatMinutesToTime(tickMin) : ''}
                    </div>
                  ))}
                </div>

                {/* Stylist Columns */}
                {displayedStylists.map((stylist) => {
                  const working = isStylistWorkingOnDate(stylist, selectedDateISO);
                  const colAppts = filteredAppointments.filter(
                    (a) => a.stylistId === stylist.id
                  );

                  return (
                    <div
                      key={stylist.id}
                      className={`relative border-l border-stone-line ${
                        working ? 'bg-surface' : 'bg-stone-soft/60'
                      }`}
                      style={{ height: `${TOTAL_ROWS * SLOT_ROW_HEIGHT}px` }}
                    >
                      {/* Background 30-min clickable slots */}
                      {timeTicks.map((tickMin, idx) => {
                        const withinShift =
                          working &&
                          tickMin >= stylist.shiftStartMin &&
                          tickMin + ROW_MINUTES <= stylist.shiftEndMin;

                        return (
                          <button
                            key={tickMin}
                            type="button"
                            disabled={!withinShift}
                            onClick={() =>
                              onNewBooking({
                                stylistId: stylist.id,
                                dateISO: selectedDateISO,
                                startMin: tickMin,
                              })
                            }
                            aria-label={
                              withinShift
                                ? `Book with ${stylist.name} on ${formatLongDate(
                                    selectedDateISO
                                  )} at ${formatMinutesToTime(tickMin)}`
                                : `${stylist.name} unavailable at ${formatMinutesToTime(tickMin)}`
                            }
                            style={{
                              top: `${idx * SLOT_ROW_HEIGHT}px`,
                              height: `${SLOT_ROW_HEIGHT}px`,
                            }}
                            className={`absolute inset-x-0 border-t border-stone-line/70 first:border-t-0 text-left px-2.5 text-[11px] transition-colors group ${
                              withinShift
                                ? 'hover:bg-pine-tint/60'
                                : 'bg-stone-soft/50 cursor-default'
                            }`}
                          >
                            {withinShift && (
                              <span className="opacity-0 group-hover:opacity-100 text-pine font-medium transition-opacity">
                                + Book {formatMinutesToTime(tickMin)}
                              </span>
                            )}
                          </button>
                        );
                      })}

                      {/* Appointment Blocks */}
                      {colAppts.map((appt) => {
                        const service = SERVICES.find((s) => s.id === appt.serviceId);
                        const topPx =
                          ((appt.startMin - TIMELINE_START) / ROW_MINUTES) * SLOT_ROW_HEIGHT;
                        const heightPx = Math.max(
                          (appt.durationMin / ROW_MINUTES) * SLOT_ROW_HEIGHT - 3,
                          36
                        );
                        const isHighlighted = appt.id === highlightedAppointmentId;
                        const isCancelled = appt.status === 'cancelled';

                        const blockStyle = isCancelled
                          ? 'bg-[#fbf4f4] border-[#e4c8c8] text-[#7e1f1f]'
                          : appt.status === 'rescheduled'
                          ? 'bg-[#fcf6ea] border-[#e5d1a6] text-ink'
                          : appt.source === 'demo'
                          ? 'bg-pine-tint border-pine text-ink'
                          : 'bg-[#f4f6f4] border-[#cbd5cd] text-ink';

                        return (
                          <button
                            key={appt.id}
                            type="button"
                            onClick={() => setSelectedAppointmentId(appt.id)}
                            style={{
                              top: `${topPx + 1.5}px`,
                              height: `${heightPx}px`,
                            }}
                            className={`absolute inset-x-1.5 z-10 rounded-lg border px-2.5 py-1.5 text-left transition-shadow overflow-hidden flex flex-col justify-between ${blockStyle} ${
                              isHighlighted
                                ? 'ring-2 ring-pine ring-offset-1 shadow-md'
                                : 'hover:shadow-sm'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-start justify-between gap-1.5">
                                <span
                                  className={`text-xs font-semibold truncate ${
                                    isCancelled ? 'line-through' : ''
                                  }`}
                                >
                                  {appt.customerName}
                                </span>
                                {appt.source === 'demo' && !isCancelled && (
                                  <span className="text-[10px] font-semibold text-pine-text whitespace-nowrap shrink-0">
                                    New
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-ink-secondary truncate leading-snug">
                                {service?.name}
                              </p>
                            </div>
                            {heightPx >= 52 && (
                              <div className="flex items-center justify-between gap-1.5 pt-0.5">
                                <span className="text-[10px] text-ink-muted tabular-nums truncate">
                                  {formatTimeRange(appt.startMin, appt.durationMin)}
                                </span>
                                <StatusLabel status={appt.status} compact />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="px-4 py-3 bg-stone-soft/50 border-t border-stone-line flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
            <span>Click any appointment to view details, reschedule, or cancel.</span>
            <span>Click any empty open slot to start a new booking for that stylist and time.</span>
          </div>
        </div>
      ) : (
        /* LIST / TABLE VIEW */
        <div className="bg-surface border border-stone-line rounded-xl overflow-hidden">
          {filteredAppointments.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-base font-medium text-ink mb-1">No matching appointments</p>
              <p className="text-sm text-ink-secondary mb-5">
                {appointmentsForDay.length === 0
                  ? 'There are no appointments scheduled for this day yet.'
                  : 'Try clearing your search or status filter to view all bookings.'}
              </p>
              {appointmentsForDay.length === 0 ? (
                <button
                  type="button"
                  onClick={() => onNewBooking({ dateISO: selectedDateISO })}
                  className="px-4 py-2.5 text-sm font-medium text-white bg-pine hover:bg-pine-hover rounded-md transition-colors min-h-[42px]"
                >
                  Create Demo Booking
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setStylistFilter('all');
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2.5 text-sm font-medium text-ink bg-surface border border-stone-line hover:border-pine rounded-md transition-colors min-h-[42px]"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-line bg-stone-soft/60 text-xs font-medium text-ink-muted">
                    <th className="py-3 px-4 whitespace-nowrap">Time</th>
                    <th className="py-3 px-4 whitespace-nowrap">Guest</th>
                    <th className="py-3 px-4 whitespace-nowrap">Service</th>
                    <th className="py-3 px-4 whitespace-nowrap">Stylist</th>
                    <th className="py-3 px-4 whitespace-nowrap text-right">Price</th>
                    <th className="py-3 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3 px-4 whitespace-nowrap text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-line text-sm">
                  {filteredAppointments.map((appt) => {
                    const service = SERVICES.find((s) => s.id === appt.serviceId);
                    const stylist = STYLISTS.find((s) => s.id === appt.stylistId);
                    const isHighlighted = appt.id === highlightedAppointmentId;
                    const isCancelled = appt.status === 'cancelled';

                    return (
                      <tr
                        key={appt.id}
                        className={`transition-colors ${
                          isHighlighted
                            ? 'bg-pine-tint'
                            : 'hover:bg-stone-soft/45'
                        }`}
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="font-medium text-ink tabular-nums">
                            {formatMinutesToTime(appt.startMin)}
                          </span>
                          <span className="block text-xs text-ink-muted tabular-nums">
                            {formatDuration(appt.durationMin)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-medium text-ink ${
                                isCancelled ? 'line-through text-ink-muted' : ''
                              }`}
                            >
                              {appt.customerName}
                            </span>
                            {appt.source === 'demo' && (
                              <span className="text-[11px] font-medium text-pine-text">
                                New demo
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-[11px] text-ink-muted">
                            {appt.referenceCode}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-ink-secondary">{service?.name}</td>
                        <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap">
                          {stylist?.name}
                        </td>
                        <td className="py-3.5 px-4 text-right font-medium text-ink tabular-nums whitespace-nowrap">
                          {formatCurrency(appt.price)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusLabel status={appt.status} />
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedAppointmentId(appt.id)}
                            className="px-3 py-1.5 text-xs font-medium text-pine hover:bg-pine-tint rounded-md transition-colors min-h-[34px]"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Detail / Reschedule / Cancel Drawer */}
      <AppointmentDrawer
        appointment={selectedAppointment}
        appointments={appointments}
        onClose={() => setSelectedAppointmentId(null)}
        onReschedule={(id, updates) => {
          onReschedule(id, updates);
          if (updates.dateISO !== selectedDateISO) {
            onDateChange(updates.dateISO);
          }
        }}
        onCancel={onCancel}
        onRestore={onRestore}
      />
    </div>
  );
}
