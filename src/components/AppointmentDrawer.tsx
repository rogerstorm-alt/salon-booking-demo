import {
  AlertCircle,
  CalendarDays,
  Check,
  Clock,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SALON_INFO, SERVICES, STYLISTS } from '../data/salonData';
import { Appointment } from '../types';
import {
  formatCurrency,
  formatDuration,
  formatLongDate,
  formatMinutesToTime,
  formatTimeRange,
  getAvailableSlots,
  getDayOfWeek,
  getEligibleStylists,
  getFirstOpenDateISO,
  hasAppointmentOverlap,
  isStylistWorkingOnDate,
} from '../utils/scheduling';
import { StatusLabel } from './StatusLabel';

interface AppointmentDrawerProps {
  appointment: Appointment | null;
  appointments: Appointment[];
  onClose: () => void;
  onReschedule: (
    appointmentId: string,
    updates: { dateISO: string; startMin: number; stylistId: string }
  ) => void;
  onCancel: (appointmentId: string) => void;
  onRestore: (appointmentId: string) => void;
}

type DrawerMode = 'view' | 'reschedule' | 'confirm-cancel';

export function AppointmentDrawer({
  appointment,
  appointments,
  onClose,
  onReschedule,
  onCancel,
  onRestore,
}: AppointmentDrawerProps) {
  const [mode, setMode] = useState<DrawerMode>('view');
  const [targetDate, setTargetDate] = useState<string>('');
  const [targetStylistId, setTargetStylistId] = useState<string>('');
  const [targetStartMin, setTargetStartMin] = useState<number | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  useEffect(() => {
    if (appointment) {
      setMode('view');
      setTargetDate(appointment.dateISO);
      setTargetStylistId(appointment.stylistId);
      setTargetStartMin(null);
      setFeedbackError(null);
    }
  }, [appointment]);

  useEffect(() => {
    if (!appointment) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appointment, onClose]);

  const service = useMemo(
    () => (appointment ? SERVICES.find((s) => s.id === appointment.serviceId) ?? null : null),
    [appointment]
  );

  const stylist = useMemo(
    () => (appointment ? STYLISTS.find((s) => s.id === appointment.stylistId) ?? null : null),
    [appointment]
  );

  const eligibleStylists = useMemo(
    () => (service ? getEligibleStylists(STYLISTS, service.id) : []),
    [service]
  );

  const targetStylist = useMemo(
    () => STYLISTS.find((s) => s.id === targetStylistId) ?? null,
    [targetStylistId]
  );

  const isTargetDayOpen = targetDate
    ? SALON_INFO.openDays.includes(getDayOfWeek(targetDate))
    : false;

  const isTargetStylistWorking =
    targetStylist && targetDate ? isStylistWorkingOnDate(targetStylist, targetDate) : false;

  const rescheduleSlots = useMemo(() => {
    if (!appointment || !service || !targetDate || !targetStylistId || !isTargetDayOpen) {
      return [];
    }
    return getAvailableSlots({
      appointments,
      stylists: STYLISTS,
      service,
      dateISO: targetDate,
      stylistSelection: targetStylistId,
      slotStepMin: SALON_INFO.slotStepMin,
      excludeAppointmentId: appointment.id,
    });
  }, [appointment, appointments, service, targetDate, targetStylistId, isTargetDayOpen]);

  const restoreHasConflict = useMemo(() => {
    if (!appointment || appointment.status !== 'cancelled') return false;
    return hasAppointmentOverlap(
      appointments,
      appointment.stylistId,
      appointment.dateISO,
      appointment.startMin,
      appointment.durationMin,
      appointment.id
    );
  }, [appointment, appointments]);

  if (!appointment || !service || !stylist) return null;

  const handleSaveReschedule = () => {
    if (!targetDate || targetStartMin === null || !targetStylistId) {
      setFeedbackError('Please choose a valid date and open time slot.');
      return;
    }
    const overlap = hasAppointmentOverlap(
      appointments,
      targetStylistId,
      targetDate,
      targetStartMin,
      appointment.durationMin,
      appointment.id
    );
    if (overlap) {
      setFeedbackError(
        'That time conflicts with another booking for this stylist. Please pick a different slot.'
      );
      return;
    }
    onReschedule(appointment.id, {
      dateISO: targetDate,
      startMin: targetStartMin,
      stylistId: targetStylistId,
    });
    setMode('view');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-appointment-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-ink/30 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <div className="relative w-full max-w-[460px] h-full bg-surface border-l border-stone-line shadow-xl flex flex-col animate-drawer-in overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-stone-line flex items-start justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <span className="font-mono text-xs text-ink-muted">{appointment.referenceCode}</span>
              <span aria-hidden="true" className="text-stone-strong">
                ·
              </span>
              <StatusLabel status={appointment.status} />
            </div>
            <h2
              id="drawer-appointment-title"
              className="font-serif text-2xl text-ink leading-tight"
            >
              {appointment.customerName}
            </h2>
            <p className="text-xs text-ink-muted mt-1">
              {appointment.source === 'demo' ? 'Created in this demo' : 'Sample appointment'}
              {appointment.requestedAnyStylist ? ' · Requested any stylist' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close appointment details"
            className="p-2 -mr-2 text-ink-muted hover:text-ink hover:bg-stone-soft rounded-md transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Core Summary */}
          <dl className="space-y-4 text-sm">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-stone-line">
              <div>
                <dt className="text-xs text-ink-muted mb-1">Service</dt>
                <dd className="font-semibold text-ink">{service.name}</dd>
                <dd className="text-xs text-ink-secondary tabular-nums mt-0.5">
                  {formatDuration(appointment.durationMin)}
                </dd>
              </div>
              <dd className="font-semibold text-ink tabular-nums shrink-0">
                {formatCurrency(appointment.price)}
              </dd>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-stone-line">
              <div>
                <dt className="text-xs text-ink-muted mb-1">Current Date & Time</dt>
                <dd className="font-medium text-ink">{formatLongDate(appointment.dateISO)}</dd>
                <dd className="text-ink-secondary tabular-nums mt-0.5">
                  {formatTimeRange(appointment.startMin, appointment.durationMin)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted mb-1">Stylist</dt>
                <dd className="font-medium text-ink">{stylist.name}</dd>
                <dd className="text-xs text-ink-secondary mt-0.5">{stylist.role}</dd>
              </div>
            </div>

            <div className="pb-4 border-b border-stone-line space-y-1">
              <dt className="text-xs text-ink-muted mb-1">Contact Details (Local Demo)</dt>
              <dd className="text-ink break-all">{appointment.customerEmail}</dd>
              <dd className="text-ink-secondary tabular-nums">{appointment.customerPhone}</dd>
            </div>

            <div>
              <dt className="text-xs text-ink-muted mb-1">Appointment Notes</dt>
              <dd className="text-ink-secondary leading-relaxed">
                {appointment.notes || 'No notes provided.'}
              </dd>
            </div>
          </dl>

          {/* Feedback error */}
          {feedbackError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#fbecec] border border-[#ebcaca] text-xs sm:text-sm text-[#7e1f1f] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{feedbackError}</span>
            </div>
          )}

          {/* Reschedule Editor */}
          {mode === 'reschedule' && (
            <div className="pt-5 border-t border-stone-line space-y-5 animate-soft-in">
              <div>
                <h3 className="text-sm font-semibold text-ink mb-1">Reschedule appointment</h3>
                <p className="text-xs text-ink-secondary">
                  Only open, conflict-free {formatDuration(appointment.durationMin)} windows are
                  shown.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reschedule-date"
                    className="block text-xs font-medium text-ink-muted mb-1.5"
                  >
                    New date
                  </label>
                  <input
                    id="reschedule-date"
                    type="date"
                    min={getFirstOpenDateISO(SALON_INFO.openDays)}
                    value={targetDate}
                    onChange={(e) => {
                      setTargetDate(e.target.value);
                      setTargetStartMin(null);
                      setFeedbackError(null);
                    }}
                    className="w-full px-3 py-2 text-sm text-ink bg-canvas border border-stone-strong focus:border-pine rounded-md min-h-[42px] tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reschedule-stylist"
                    className="block text-xs font-medium text-ink-muted mb-1.5"
                  >
                    Stylist
                  </label>
                  <select
                    id="reschedule-stylist"
                    value={targetStylistId}
                    onChange={(e) => {
                      setTargetStylistId(e.target.value);
                      setTargetStartMin(null);
                      setFeedbackError(null);
                    }}
                    className="w-full px-3 py-2 text-sm text-ink bg-canvas border border-stone-strong focus:border-pine rounded-md min-h-[42px]"
                  >
                    {eligibleStylists.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-ink-muted mb-2">
                  Available times ({rescheduleSlots.length})
                </p>
                {!isTargetDayOpen ? (
                  <p className="text-xs text-[#7b4d08] bg-[#fbf3e4] rounded-md p-3">
                    Atelier Mara is closed on Mondays. Please select Tuesday through Sunday.
                  </p>
                ) : !isTargetStylistWorking ? (
                  <p className="text-xs text-[#7b4d08] bg-[#fbf3e4] rounded-md p-3">
                    {targetStylist?.name} is off on this day. Try another date or switch stylists.
                  </p>
                ) : rescheduleSlots.length === 0 ? (
                  <p className="text-xs text-ink-secondary bg-stone-soft rounded-md p-3">
                    No open slots left for {targetStylist?.name} on this date.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 max-h-[210px] overflow-y-auto pr-1">
                    {rescheduleSlots.map((slot) => {
                      const isCurrent =
                        targetDate === appointment.dateISO &&
                        targetStylistId === appointment.stylistId &&
                        slot.startMin === appointment.startMin;
                      const selected = targetStartMin === slot.startMin;
                      return (
                        <button
                          key={slot.startMin}
                          type="button"
                          onClick={() => {
                            setTargetStartMin(slot.startMin);
                            setFeedbackError(null);
                          }}
                          aria-pressed={selected}
                          className={`px-2 py-2.5 text-xs font-medium rounded-md border tabular-nums transition-colors min-h-[40px] ${
                            selected
                              ? 'bg-pine text-white border-pine'
                              : isCurrent
                              ? 'bg-stone-soft text-ink border-stone-strong'
                              : 'bg-surface text-ink border-stone-line hover:border-pine'
                          }`}
                        >
                          {formatMinutesToTime(slot.startMin)}
                          {isCurrent && !selected && (
                            <span className="block text-[10px] text-ink-muted">Current</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={targetStartMin === null}
                  onClick={handleSaveReschedule}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-pine hover:bg-pine-hover disabled:bg-stone-strong disabled:text-ink-muted disabled:cursor-not-allowed rounded-md transition-colors min-h-[42px]"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Save New Time</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('view');
                    setFeedbackError(null);
                  }}
                  className="px-4 py-2.5 text-sm font-medium text-ink-secondary hover:text-ink rounded-md transition-colors min-h-[42px]"
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {/* Inline Cancel Confirmation */}
          {mode === 'confirm-cancel' && (
            <div className="p-4 rounded-lg bg-[#fbecec] border border-[#ebcaca] space-y-4 animate-soft-in">
              <div>
                <h3 className="text-sm font-semibold text-[#7e1f1f] mb-1">
                  Cancel this demo appointment?
                </h3>
                <p className="text-xs text-[#7e1f1f]/90 leading-relaxed">
                  {stylist.name}&apos;s slot on {formatLongDate(appointment.dateISO)} at{' '}
                  {formatMinutesToTime(appointment.startMin)} will immediately open up for new
                  bookings. You can restore it later if the slot stays free.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onCancel(appointment.id);
                    setMode('view');
                  }}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#8e2424] hover:bg-[#731c1c] rounded-md transition-colors min-h-[38px]"
                >
                  Yes, Cancel Appointment
                </button>
                <button
                  type="button"
                  onClick={() => setMode('view')}
                  className="px-4 py-2 text-xs font-medium text-ink bg-surface border border-stone-line hover:border-stone-strong rounded-md transition-colors min-h-[38px]"
                >
                  Keep Booking
                </button>
              </div>
            </div>
          )}

          {/* Restore Conflict Warning */}
          {appointment.status === 'cancelled' && restoreHasConflict && mode === 'view' && (
            <div className="p-3.5 rounded-lg bg-[#fbf3e4] border border-[#e6cfa2] text-xs text-[#6b4306] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                This original time slot is now occupied by another appointment. Use Reschedule to
                book a different open time.
              </span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {mode === 'view' && (
          <div className="px-6 py-4 border-t border-stone-line bg-canvas flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setTargetDate(appointment.dateISO);
                setTargetStylistId(appointment.stylistId);
                setTargetStartMin(null);
                setFeedbackError(null);
                setMode('reschedule');
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-pine hover:bg-pine-hover rounded-md transition-colors min-h-[42px]"
            >
              {appointment.status === 'cancelled' ? (
                <CalendarDays className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Clock className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{appointment.status === 'cancelled' ? 'Rebook Time' : 'Reschedule'}</span>
            </button>

            {appointment.status !== 'cancelled' ? (
              <button
                type="button"
                onClick={() => setMode('confirm-cancel')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#8e2424] bg-surface border border-[#e5c5c5] hover:bg-[#fbecec] rounded-md transition-colors min-h-[42px]"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Cancel</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={restoreHasConflict}
                onClick={() => onRestore(appointment.id)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-ink bg-surface border border-stone-line hover:border-pine disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors min-h-[42px]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Restore</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
