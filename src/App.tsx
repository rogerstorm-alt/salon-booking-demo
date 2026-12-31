import { CheckCircle2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SALON_INFO, SERVICES } from './data/salonData';
import { BookingFlow } from './components/BookingFlow';
import { Header } from './components/Header';
import { SalonDashboard } from './components/SalonDashboard';
import { SalonShowcase } from './components/SalonShowcase';
import { Appointment, AppView, BookingDraft } from './types';
import { formatLongDate, formatMinutesToTime, getFirstOpenDateISO } from './utils/scheduling';
import { loadAppointments, resetAppointmentsToSeed, saveAppointments } from './utils/storage';

export default function App() {
  const [appointments, setAppointments] = useState<Appointment[]>(() => loadAppointments());
  const [activeView, setActiveView] = useState<AppView>('home');
  const [showDemoBanner, setShowDemoBanner] = useState(true);

  const firstOpenDate = useMemo(() => getFirstOpenDateISO(SALON_INFO.openDays), []);
  const [dashboardDateISO, setDashboardDateISO] = useState<string>(firstOpenDate);
  const [highlightedAppointmentId, setHighlightedAppointmentId] = useState<string | null>(null);

  const [bookingPreset, setBookingPreset] = useState<Partial<BookingDraft> | undefined>(undefined);
  const [bookingSessionKey, setBookingSessionKey] = useState(0);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveAppointments(appointments);
  }, [appointments]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg: string) => setToastMessage(msg);

  const handleNavigate = (view: AppView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'book') {
      setBookingPreset(undefined);
      setBookingSessionKey((k) => k + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStartBooking = (preset?: {
    serviceId?: string;
    stylistId?: string;
    dateISO?: string;
    startMin?: number;
  }) => {
    setBookingPreset({
      serviceId: preset?.serviceId ?? null,
      stylistSelection: preset?.stylistId ?? null,
      dateISO: preset?.dateISO ?? firstOpenDate,
      startMin: preset?.startMin ?? null,
    });
    setBookingSessionKey((k) => k + 1);
    setActiveView('book');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmBooking = (newAppointment: Appointment) => {
    setAppointments((prev) => [...prev, newAppointment]);
    setHighlightedAppointmentId(newAppointment.id);
    showToast(
      `Demo booking ${newAppointment.referenceCode} saved locally for ${formatLongDate(
        newAppointment.dateISO
      )}.`
    );
  };

  const handleViewInDashboard = (dateISO: string, appointmentId: string) => {
    setDashboardDateISO(dateISO);
    setHighlightedAppointmentId(appointmentId);
    setActiveView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReschedule = (
    appointmentId: string,
    updates: { dateISO: string; startMin: number; stylistId: string }
  ) => {
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === appointmentId
          ? {
              ...a,
              dateISO: updates.dateISO,
              startMin: updates.startMin,
              stylistId: updates.stylistId,
              status: 'rescheduled',
              updatedAt: new Date().toISOString(),
            }
          : a
      )
    );
    setHighlightedAppointmentId(appointmentId);
    showToast(
      `Appointment moved to ${formatLongDate(updates.dateISO)} at ${formatMinutesToTime(
        updates.startMin
      )}.`
    );
  };

  const handleCancel = (appointmentId: string) => {
    const target = appointments.find((a) => a.id === appointmentId);
    const serviceName = target
      ? SERVICES.find((s) => s.id === target.serviceId)?.name
      : 'Appointment';
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === appointmentId
          ? { ...a, status: 'cancelled', updatedAt: new Date().toISOString() }
          : a
      )
    );
    showToast(`${serviceName} cancelled — time slot is now open.`);
  };

  const handleRestore = (appointmentId: string) => {
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === appointmentId
          ? { ...a, status: 'confirmed', updatedAt: new Date().toISOString() }
          : a
      )
    );
    showToast('Appointment restored to confirmed.');
  };

  const handleResetDemoData = () => {
    const fresh = resetAppointmentsToSeed();
    setAppointments(fresh);
    setHighlightedAppointmentId(null);
    setDashboardDateISO(firstOpenDate);
    showToast('Demo schedule reset to sample appointments.');
  };

  const activeAppointmentCount = useMemo(
    () => appointments.filter((a) => a.status !== 'cancelled').length,
    [appointments]
  );

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        showDemoBanner={showDemoBanner}
        onDismissDemoBanner={() => setShowDemoBanner(false)}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <SalonShowcase
            onStartBooking={handleStartBooking}
            onOpenDashboard={() => handleNavigate('dashboard')}
            upcomingCount={activeAppointmentCount}
          />
        )}

        {activeView === 'book' && (
          <BookingFlow
            key={bookingSessionKey}
            appointments={appointments}
            initialDraft={bookingPreset}
            onConfirmBooking={handleConfirmBooking}
            onViewInDashboard={handleViewInDashboard}
            onBackHome={() => handleNavigate('home')}
          />
        )}

        {activeView === 'dashboard' && (
          <SalonDashboard
            appointments={appointments}
            selectedDateISO={dashboardDateISO}
            highlightedAppointmentId={highlightedAppointmentId}
            onDateChange={setDashboardDateISO}
            onNewBooking={handleStartBooking}
            onReschedule={handleReschedule}
            onCancel={handleCancel}
            onRestore={handleRestore}
            onResetDemoData={handleResetDemoData}
          />
        )}
      </main>

      {/* Non-blocking accessible toast notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-ink text-white px-4 py-3 rounded-lg shadow-lg flex items-start gap-2.5 text-sm animate-soft-in"
        >
          <CheckCircle2 className="w-4 h-4 text-[#9fd4b1] shrink-0 mt-0.5" aria-hidden="true" />
          <span className="leading-snug flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="text-white/70 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Calm editorial footer */}
      <footer className="border-t border-stone-line mt-16 bg-surface/60">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="font-serif text-lg text-ink mb-1">{SALON_INFO.name}</p>
            <p className="text-xs text-ink-secondary">
              {SALON_INFO.address}, {SALON_INFO.cityState} · {SALON_INFO.phone}
            </p>
            <p className="text-xs text-ink-muted mt-1">
              Fictional salon demonstration. All bookings and contact details stay local in your
              browser.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-ink-secondary">
            <button
              type="button"
              onClick={() => handleNavigate('home', 'services-section')}
              className="hover:text-ink transition-colors"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('home', 'stylists-section')}
              className="hover:text-ink transition-colors"
            >
              Stylists
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('book')}
              className="hover:text-ink transition-colors"
            >
              Book Visit
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="hover:text-ink transition-colors"
            >
              Dashboard
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
