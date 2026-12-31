import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SALON_INFO, SERVICE_CATEGORY_LABELS, SERVICES, STYLISTS } from '../data/salonData';
import { Appointment, BookingDraft, BookingStep, ServiceCategory } from '../types';
import {
  formatCurrency,
  formatDayNameList,
  formatDayNumber,
  formatDuration,
  formatLongDate,
  formatMinutesToTime,
  formatMonthDay,
  formatShortDateWithWeekday,
  formatTimeRange,
  formatWeekdayShort,
  generateReferenceCode,
  getAvailableSlots,
  getDayOfWeek,
  getEligibleStylists,
  getFirstOpenDateISO,
  getUpcomingDates,
  isStylistWorkingOnDate,
  isValidEmail,
  isValidPhone,
  pickBalancedStylistId,
} from '../utils/scheduling';
import { SalonImage } from './SalonImage';

interface BookingFlowProps {
  appointments: Appointment[];
  initialDraft?: Partial<BookingDraft>;
  onConfirmBooking: (appointment: Appointment) => void;
  onViewInDashboard: (dateISO: string, appointmentId: string) => void;
  onBackHome: () => void;
}

const STEPS: { id: BookingStep; label: string }[] = [
  { id: 1, label: 'Service' },
  { id: 2, label: 'Stylist' },
  { id: 3, label: 'Date & Time' },
  { id: 4, label: 'Details' },
  { id: 5, label: 'Review' },
];

interface FormErrors {
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
}

export function BookingFlow({
  appointments,
  initialDraft,
  onConfirmBooking,
  onViewInDashboard,
  onBackHome,
}: BookingFlowProps) {
  const defaultDate = getFirstOpenDateISO(SALON_INFO.openDays);

  const [step, setStep] = useState<BookingStep>(() => {
    if (initialDraft?.serviceId && initialDraft?.stylistSelection && initialDraft?.dateISO && initialDraft?.startMin !== undefined && initialDraft?.startMin !== null) {
      return 4;
    }
    if (initialDraft?.serviceId && initialDraft?.stylistSelection) {
      return 3;
    }
    if (initialDraft?.serviceId) {
      return 2;
    }
    return 1;
  });

  const [categoryFilter, setCategoryFilter] = useState<'all' | ServiceCategory>('all');
  const [draft, setDraft] = useState<BookingDraft>({
    serviceId: initialDraft?.serviceId ?? null,
    stylistSelection: initialDraft?.stylistSelection ?? null,
    dateISO: initialDraft?.dateISO ?? defaultDate,
    startMin: initialDraft?.startMin ?? null,
    customerName: initialDraft?.customerName ?? '',
    customerEmail: initialDraft?.customerEmail ?? '',
    customerPhone: initialDraft?.customerPhone ?? '',
    notes: initialDraft?.notes ?? '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [slotNotice, setSlotNotice] = useState<string | null>(null);
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);
  const [mobileSummaryExpanded, setMobileSummaryExpanded] = useState(false);

  const selectedService = useMemo(
    () => SERVICES.find((s) => s.id === draft.serviceId) ?? null,
    [draft.serviceId]
  );

  const eligibleStylists = useMemo(
    () => getEligibleStylists(STYLISTS, draft.serviceId),
    [draft.serviceId]
  );

  const selectedStylist = useMemo(() => {
    if (!draft.stylistSelection || draft.stylistSelection === 'any') return null;
    return STYLISTS.find((s) => s.id === draft.stylistSelection) ?? null;
  }, [draft.stylistSelection]);

  const upcomingDates = useMemo(() => getUpcomingDates(defaultDate, 14), [defaultDate]);

  const availableSlots = useMemo(() => {
    if (!selectedService || !draft.dateISO || !draft.stylistSelection) return [];
    return getAvailableSlots({
      appointments,
      stylists: STYLISTS,
      service: selectedService,
      dateISO: draft.dateISO,
      stylistSelection: draft.stylistSelection,
      slotStepMin: SALON_INFO.slotStepMin,
    });
  }, [appointments, selectedService, draft.dateISO, draft.stylistSelection]);

  const morningSlots = useMemo(
    () => availableSlots.filter((s) => s.startMin < 12 * 60),
    [availableSlots]
  );
  const afternoonSlots = useMemo(
    () => availableSlots.filter((s) => s.startMin >= 12 * 60),
    [availableSlots]
  );

  // If the selected startMin is no longer valid due to service/stylist/date change, clear it
  useEffect(() => {
    if (draft.startMin !== null && step <= 3 && selectedService && draft.stylistSelection) {
      const stillValid = availableSlots.some((slot) => slot.startMin === draft.startMin);
      if (!stillValid) {
        setDraft((prev) => ({ ...prev, startMin: null }));
        setSlotNotice(
          'Your previously selected time is no longer available with this selection. Please choose another open time.'
        );
      }
    }
  }, [availableSlots, draft.startMin, draft.stylistSelection, selectedService, step]);

  const filteredServices = useMemo(
    () =>
      categoryFilter === 'all'
        ? SERVICES
        : SERVICES.filter((s) => s.category === categoryFilter),
    [categoryFilter]
  );

  const selectedSlotInfo = useMemo(
    () => availableSlots.find((s) => s.startMin === draft.startMin) ?? null,
    [availableSlots, draft.startMin]
  );

  const maxReachableStep: BookingStep = useMemo(() => {
    if (!draft.serviceId) return 1;
    if (!draft.stylistSelection) return 2;
    if (!draft.dateISO || draft.startMin === null) return 3;
    const detailsValid =
      draft.customerName.trim().length >= 2 &&
      isValidEmail(draft.customerEmail) &&
      isValidPhone(draft.customerPhone);
    if (!detailsValid) return 4;
    return 5;
  }, [draft]);

  const scrollTopSmooth = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectService = (serviceId: string) => {
    setSlotNotice(null);
    setDraft((prev) => {
      let nextStylist = prev.stylistSelection;
      if (nextStylist && nextStylist !== 'any') {
        const stylist = STYLISTS.find((s) => s.id === nextStylist);
        if (!stylist || !stylist.serviceIds.includes(serviceId)) {
          nextStylist = null;
        }
      }
      return {
        ...prev,
        serviceId,
        stylistSelection: nextStylist,
        startMin: prev.serviceId === serviceId ? prev.startMin : null,
      };
    });
  };

  const handleSelectStylist = (stylistSelection: 'any' | string) => {
    setSlotNotice(null);
    setDraft((prev) => ({
      ...prev,
      stylistSelection,
      startMin: prev.stylistSelection === stylistSelection ? prev.startMin : null,
    }));
  };

  const handleSelectDate = (dateISO: string) => {
    setSlotNotice(null);
    setDraft((prev) => ({
      ...prev,
      dateISO,
      startMin: null,
    }));
  };

  const handleSelectSlot = (startMin: number) => {
    setSlotNotice(null);
    setDraft((prev) => ({ ...prev, startMin }));
  };

  const validateDetails = (): boolean => {
    const nextErrors: FormErrors = {};
    if (draft.customerName.trim().length < 2) {
      nextErrors.customerName = 'Please enter your full name (at least 2 characters).';
    }
    if (!draft.customerEmail.trim()) {
      nextErrors.customerEmail = 'Please enter an email address for your demo summary.';
    } else if (!isValidEmail(draft.customerEmail)) {
      nextErrors.customerEmail = 'Please enter a valid email address (e.g., name@example.com).';
    }
    if (!draft.customerPhone.trim()) {
      nextErrors.customerPhone = 'Please enter a phone number.';
    } else if (!isValidPhone(draft.customerPhone)) {
      nextErrors.customerPhone = 'Please enter a valid 10-digit phone number.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && draft.serviceId) {
      setStep(2);
      scrollTopSmooth();
    } else if (step === 2 && draft.stylistSelection) {
      setStep(3);
      scrollTopSmooth();
    } else if (step === 3 && draft.dateISO && draft.startMin !== null) {
      setStep(4);
      scrollTopSmooth();
    } else if (step === 4) {
      if (validateDetails()) {
        setStep(5);
        scrollTopSmooth();
      }
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep((step - 1) as BookingStep);
      scrollTopSmooth();
    } else {
      onBackHome();
    }
  };

  const handleConfirm = () => {
    if (!selectedService || !draft.dateISO || draft.startMin === null || !draft.stylistSelection) {
      return;
    }

    // Re-check live availability immediately before finalizing
    const freshSlots = getAvailableSlots({
      appointments,
      stylists: STYLISTS,
      service: selectedService,
      dateISO: draft.dateISO,
      stylistSelection: draft.stylistSelection,
      slotStepMin: SALON_INFO.slotStepMin,
    });
    const matched = freshSlots.find((s) => s.startMin === draft.startMin);
    if (!matched) {
      setDraft((prev) => ({ ...prev, startMin: null }));
      setSlotNotice(
        'That time slot was just filled in the demo schedule. Please choose another available time.'
      );
      setStep(3);
      scrollTopSmooth();
      return;
    }

    const assignedStylistId =
      draft.stylistSelection === 'any'
        ? pickBalancedStylistId(appointments, matched.availableStylistIds, draft.dateISO)
        : draft.stylistSelection;

    if (!assignedStylistId) {
      setSlotNotice('No stylist is available for that slot. Please choose another time.');
      setStep(3);
      return;
    }

    const existingCodes = new Set(appointments.map((a) => a.referenceCode));
    const newAppointment: Appointment = {
      id: `demo-${Date.now()}`,
      referenceCode: generateReferenceCode(existingCodes),
      serviceId: selectedService.id,
      stylistId: assignedStylistId,
      requestedAnyStylist: draft.stylistSelection === 'any',
      dateISO: draft.dateISO,
      startMin: draft.startMin,
      durationMin: selectedService.durationMin,
      price: selectedService.price,
      customerName: draft.customerName.trim(),
      customerEmail: draft.customerEmail.trim(),
      customerPhone: draft.customerPhone.trim(),
      notes: draft.notes.trim(),
      status: 'confirmed',
      source: 'demo',
      createdAt: new Date().toISOString(),
    };

    onConfirmBooking(newAppointment);
    setConfirmedAppointment(newAppointment);
    scrollTopSmooth();
  };

  const handleStartFresh = () => {
    setConfirmedAppointment(null);
    setErrors({});
    setSlotNotice(null);
    setCategoryFilter('all');
    setDraft({
      serviceId: null,
      stylistSelection: null,
      dateISO: defaultDate,
      startMin: null,
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      notes: '',
    });
    setStep(1);
    scrollTopSmooth();
  };

  const getDateAvailabilityCount = (dateISO: string): number => {
    if (!selectedService || !draft.stylistSelection) return 0;
    return getAvailableSlots({
      appointments,
      stylists: STYLISTS,
      service: selectedService,
      dateISO,
      stylistSelection: draft.stylistSelection,
      slotStepMin: SALON_INFO.slotStepMin,
    }).length;
  };

  // Confirmation View
  if (confirmedAppointment) {
    const bookedService = SERVICES.find((s) => s.id === confirmedAppointment.serviceId);
    const assignedStylist = STYLISTS.find((s) => s.id === confirmedAppointment.stylistId);

    return (
      <section className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 animate-soft-in">
        <div className="bg-surface border border-stone-line rounded-xl p-6 sm:p-10">
          <div className="flex items-start gap-4 mb-6 pb-6 border-b border-stone-line">
            <div className="w-11 h-11 rounded-full bg-pine-tint text-pine-text flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-medium text-ink-muted mb-1">
                Demo Reservation Saved Locally
              </p>
              <h1 className="font-serif text-3xl sm:text-[34px] leading-tight text-ink mb-2">
                You&apos;re booked for this demo.
              </h1>
              <p className="text-sm text-ink-secondary leading-relaxed">
                Reference{' '}
                <span className="font-mono font-medium text-ink">
                  {confirmedAppointment.referenceCode}
                </span>{' '}
                has been added to the Atelier Mara demo schedule. No payment was taken and no
                confirmation email or text message was sent.
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 mb-8 text-sm">
            <div>
              <dt className="text-xs text-ink-muted mb-1">Service</dt>
              <dd className="font-semibold text-ink">{bookedService?.name}</dd>
              <dd className="text-ink-secondary tabular-nums mt-0.5">
                {formatDuration(confirmedAppointment.durationMin)} ·{' '}
                {formatCurrency(confirmedAppointment.price)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted mb-1">Stylist</dt>
              <dd className="font-semibold text-ink">{assignedStylist?.name}</dd>
              <dd className="text-ink-secondary mt-0.5">
                {confirmedAppointment.requestedAnyStylist
                  ? 'Assigned from available stylists'
                  : assignedStylist?.role}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted mb-1">Date & Time</dt>
              <dd className="font-semibold text-ink">
                {formatLongDate(confirmedAppointment.dateISO)}
              </dd>
              <dd className="text-ink-secondary tabular-nums mt-0.5">
                {formatTimeRange(confirmedAppointment.startMin, confirmedAppointment.durationMin)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted mb-1">Guest Details</dt>
              <dd className="font-semibold text-ink">{confirmedAppointment.customerName}</dd>
              <dd className="text-ink-secondary mt-0.5 break-all">
                {confirmedAppointment.customerEmail}
              </dd>
              <dd className="text-ink-secondary tabular-nums">
                {confirmedAppointment.customerPhone}
              </dd>
            </div>
            {confirmedAppointment.notes && (
              <div className="sm:col-span-2 pt-4 border-t border-stone-line">
                <dt className="text-xs text-ink-muted mb-1">Appointment Notes</dt>
                <dd className="text-ink-secondary leading-relaxed">{confirmedAppointment.notes}</dd>
              </div>
            )}
          </dl>

          <div className="bg-stone-soft rounded-lg p-4 mb-8 flex items-start gap-3 text-xs sm:text-[13px] text-ink-secondary">
            <Info className="w-4 h-4 text-ink-muted shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              This appointment is stored only in your browser&apos;s local demo data. Open the
              Salon Dashboard to inspect it on the day schedule, reschedule it, or cancel it.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() =>
                onViewInDashboard(confirmedAppointment.dateISO, confirmedAppointment.id)
              }
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-pine hover:bg-pine-hover rounded-md transition-colors min-h-[44px]"
            >
              <CalendarDays className="w-4 h-4" aria-hidden="true" />
              <span>View on Salon Dashboard</span>
            </button>
            <button
              type="button"
              onClick={handleStartFresh}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-ink bg-surface border border-stone-line hover:border-pine hover:text-pine rounded-md transition-colors min-h-[44px]"
            >
              <span>Book Another Appointment</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const canProceed =
    (step === 1 && Boolean(draft.serviceId)) ||
    (step === 2 && Boolean(draft.stylistSelection)) ||
    (step === 3 && Boolean(draft.dateISO) && draft.startMin !== null) ||
    step === 4;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 animate-soft-in">
      {/* Page Heading & Stepper */}
      <div className="mb-8">
        <div className="flex items-center justify-between gap-4 mb-4">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink transition-colors min-h-[36px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{step === 1 ? 'Back to Salon' : 'Previous Step'}</span>
          </button>
          <span className="text-xs text-ink-muted tabular-nums">Step {step} of 5</span>
        </div>

        <h1 className="font-serif text-3xl sm:text-[38px] leading-tight text-ink mb-6">
          Book an appointment
        </h1>

        {/* Accessible step navigation bar */}
        <ol
          aria-label="Booking progress"
          className="grid grid-cols-5 gap-2 sm:gap-4 border-b border-stone-line pb-4"
        >
          {STEPS.map((item) => {
            const isActive = item.id === step;
            const isCompleted = item.id < step;
            const isClickable = item.id <= maxReachableStep;
            return (
              <li key={item.id} className="min-w-0">
                <button
                  type="button"
                  disabled={!isClickable}
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => {
                    if (isClickable) {
                      setStep(item.id);
                      scrollTopSmooth();
                    }
                  }}
                  className={`w-full text-left group transition-colors disabled:cursor-not-allowed ${
                    isActive
                      ? 'text-ink'
                      : isCompleted
                      ? 'text-pine hover:opacity-80'
                      : 'text-ink-muted'
                  }`}
                >
                  <div
                    className={`h-1 w-full rounded-full mb-2.5 transition-colors ${
                      isActive ? 'bg-pine' : isCompleted ? 'bg-pine/55' : 'bg-stone-line'
                    }`}
                  />
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isCompleted && (
                      <Check className="w-3.5 h-3.5 shrink-0 text-pine" aria-hidden="true" />
                    )}
                    <span className="text-[11px] sm:text-xs font-medium truncate">
                      <span className="hidden sm:inline">{item.id}. </span>
                      {item.label}
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Mobile collapsible booking summary */}
      {selectedService && (
        <div className="lg:hidden mb-6 bg-surface border border-stone-line rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setMobileSummaryExpanded((v) => !v)}
            aria-expanded={mobileSummaryExpanded}
            className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left min-h-[48px]"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink truncate">{selectedService.name}</p>
              <p className="text-xs text-ink-secondary tabular-nums">
                {formatDuration(selectedService.durationMin)} ·{' '}
                {formatCurrency(selectedService.price)}
                {draft.startMin !== null && draft.dateISO
                  ? ` · ${formatMonthDay(draft.dateISO)}, ${formatMinutesToTime(draft.startMin)}`
                  : ''}
              </p>
            </div>
            {mobileSummaryExpanded ? (
              <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
            )}
          </button>
          {mobileSummaryExpanded && (
            <div className="px-4 pb-4 pt-2 border-t border-stone-line text-xs text-ink-secondary space-y-1.5">
              <p>
                <span className="text-ink-muted">Stylist: </span>
                <span className="text-ink font-medium">
                  {draft.stylistSelection === 'any'
                    ? 'Any available stylist'
                    : selectedStylist?.name ?? 'Not selected yet'}
                </span>
              </p>
              <p>
                <span className="text-ink-muted">When: </span>
                <span className="text-ink font-medium tabular-nums">
                  {draft.dateISO && draft.startMin !== null
                    ? `${formatShortDateWithWeekday(draft.dateISO)} · ${formatTimeRange(
                        draft.startMin,
                        selectedService.durationMin
                      )}`
                    : 'Not selected yet'}
                </span>
              </p>
              <p className="pt-1 text-ink-muted">Demo reservation only · No payment required</p>
            </div>
          )}
        </div>
      )}

      {/* Main Content + Sticky Desktop Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-8 min-w-0">
          {/* STEP 1: Choose Service */}
          {step === 1 && (
            <div className="animate-soft-in">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-serif text-2xl text-ink mb-1">Choose a service</h2>
                  <p className="text-sm text-ink-secondary">
                    All times include consultation, wash, and finishing. Sample demo pricing.
                  </p>
                </div>
                <div
                  role="tablist"
                  aria-label="Filter booking services"
                  className="inline-flex items-center gap-1 p-1 bg-stone-soft rounded-lg self-start overflow-x-auto max-w-full"
                >
                  {(['all', 'cuts', 'color', 'treatments'] as const).map((cat) => {
                    const active = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                          active
                            ? 'bg-surface text-ink shadow-xs'
                            : 'text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {cat === 'all' ? 'All' : SERVICE_CATEGORY_LABELS[cat]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="divide-y divide-stone-line border-y border-stone-line bg-surface rounded-xl overflow-hidden border-x">
                {filteredServices.map((service) => {
                  const selected = draft.serviceId === service.id;
                  const incompatibleWithPreset =
                    draft.stylistSelection &&
                    draft.stylistSelection !== 'any' &&
                    !STYLISTS.find((s) => s.id === draft.stylistSelection)?.serviceIds.includes(
                      service.id
                    );

                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => handleSelectService(service.id)}
                      aria-pressed={selected}
                      className={`w-full text-left p-5 sm:p-6 transition-colors flex items-start justify-between gap-4 ${
                        selected ? 'bg-pine-tint' : 'bg-surface hover:bg-stone-soft/60'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2.5 mb-1">
                          <h3 className="text-base font-semibold text-ink">{service.name}</h3>
                          {selected && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-pine-text shrink-0">
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              Selected
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-ink-secondary leading-relaxed mb-2.5 max-w-[60ch]">
                          {service.description}
                        </p>
                        <p className="text-xs text-ink-muted tabular-nums">
                          {SERVICE_CATEGORY_LABELS[service.category]}
                          <span aria-hidden="true" className="mx-1.5">
                            ·
                          </span>
                          {formatDuration(service.durationMin)}
                          {incompatibleWithPreset && (
                            <>
                              <span aria-hidden="true" className="mx-1.5">
                                ·
                              </span>
                              <span className="text-[#7b4d08]">
                                Will let you pick a matching stylist next
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-base font-semibold text-ink tabular-nums">
                          {formatCurrency(service.price)}
                        </p>
                        <p className="text-xs text-ink-muted tabular-nums mt-0.5">
                          {service.durationMin} min
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: Choose Stylist */}
          {step === 2 && selectedService && (
            <div className="animate-soft-in">
              <div className="mb-6">
                <h2 className="font-serif text-2xl text-ink mb-1">Choose a stylist</h2>
                <p className="text-sm text-ink-secondary">
                  Showing stylists who offer{' '}
                  <span className="font-medium text-ink">{selectedService.name}</span>.
                </p>
              </div>

              {/* Any Available Stylist Option */}
              <button
                type="button"
                onClick={() => handleSelectStylist('any')}
                aria-pressed={draft.stylistSelection === 'any'}
                className={`w-full text-left p-5 sm:p-6 rounded-xl border transition-colors mb-5 flex items-center gap-4 ${
                  draft.stylistSelection === 'any'
                    ? 'bg-pine-tint border-pine'
                    : 'bg-surface border-stone-line hover:border-stone-strong'
                }`}
              >
                <div
                  className={`w-14 h-14 rounded-lg flex items-center justify-center shrink-0 ${
                    draft.stylistSelection === 'any'
                      ? 'bg-pine text-white'
                      : 'bg-stone-soft text-ink-secondary'
                  }`}
                >
                  <Users className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-base font-semibold text-ink">Any Available Stylist</h3>
                    {draft.stylistSelection === 'any' && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-pine-text shrink-0">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Selected
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-ink-secondary mt-1">
                    Fastest availability across {eligibleStylists.length} matching{' '}
                    {eligibleStylists.length === 1 ? 'stylist' : 'stylists'}. We automatically
                    assign the stylist with the lightest schedule for your chosen time.
                  </p>
                </div>
              </button>

              {/* Individual Stylists */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {STYLISTS.map((stylist) => {
                  const offersService = stylist.serviceIds.includes(selectedService.id);
                  const selected = draft.stylistSelection === stylist.id;

                  return (
                    <button
                      key={stylist.id}
                      type="button"
                      disabled={!offersService}
                      onClick={() => handleSelectStylist(stylist.id)}
                      aria-pressed={selected}
                      className={`text-left p-4 rounded-xl border transition-colors flex gap-4 items-start ${
                        !offersService
                          ? 'bg-stone-soft/60 border-stone-line opacity-60 cursor-not-allowed'
                          : selected
                          ? 'bg-pine-tint border-pine'
                          : 'bg-surface border-stone-line hover:border-stone-strong'
                      }`}
                    >
                      <div className="w-16 h-20 rounded-lg overflow-hidden bg-stone-soft shrink-0 border border-stone-line">
                        <SalonImage
                          src={stylist.imageUrl}
                          alt={stylist.name}
                          fallbackTitle={stylist.name.split(' ')[0]}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-[15px] font-semibold text-ink">{stylist.name}</h3>
                          {selected && (
                            <Check className="w-4 h-4 text-pine shrink-0 mt-0.5" aria-hidden="true" />
                          )}
                        </div>
                        <p className="text-xs text-ink-muted mb-1.5">{stylist.role}</p>
                        <p className="text-xs text-ink-secondary leading-relaxed mb-2">
                          {offersService
                            ? stylist.specialty
                            : `Does not offer ${selectedService.name}`}
                        </p>
                        <p className="text-[11px] text-ink-muted tabular-nums">
                          {formatDayNameList(stylist.workingDays)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: Pick Date & Available Time */}
          {step === 3 && selectedService && draft.stylistSelection && (
            <div className="animate-soft-in">
              <div className="mb-6">
                <h2 className="font-serif text-2xl text-ink mb-1">Pick a date & time</h2>
                <p className="text-sm text-ink-secondary tabular-nums">
                  Open {formatDuration(selectedService.durationMin)} slots for{' '}
                  <span className="font-medium text-ink">
                    {draft.stylistSelection === 'any'
                      ? 'Any Available Stylist'
                      : selectedStylist?.name}
                  </span>
                  . Conflicts with existing bookings are automatically hidden.
                </p>
              </div>

              {slotNotice && (
                <div
                  role="alert"
                  className="mb-5 p-4 rounded-lg bg-[#fbf3e4] border border-[#e6cfa2] text-sm text-[#6b4306] flex items-start gap-2.5"
                >
                  <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{slotNotice}</span>
                </div>
              )}

              {/* 14-day Date Picker Strip */}
              <div className="mb-8">
                <p className="text-xs font-medium text-ink-muted mb-3">
                  Select a date (next 14 days)
                </p>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {upcomingDates.map((dateISO) => {
                    const isSalonOpen = SALON_INFO.openDays.includes(getDayOfWeek(dateISO));
                    const isStylistWorking =
                      draft.stylistSelection === 'any'
                        ? isSalonOpen &&
                          eligibleStylists.some((s) => isStylistWorkingOnDate(s, dateISO))
                        : selectedStylist
                        ? isStylistWorkingOnDate(selectedStylist, dateISO)
                        : false;
                    const slotCount = isStylistWorking ? getDateAvailabilityCount(dateISO) : 0;
                    const selected = draft.dateISO === dateISO;
                    const disabled = !isSalonOpen || !isStylistWorking;

                    return (
                      <button
                        key={dateISO}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleSelectDate(dateISO)}
                        aria-pressed={selected}
                        aria-label={`${formatLongDate(dateISO)}${
                          !isSalonOpen
                            ? ', salon closed'
                            : !isStylistWorking
                            ? ', stylist off'
                            : `, ${slotCount} open slots`
                        }`}
                        className={`p-2.5 rounded-lg border text-center transition-colors min-h-[76px] flex flex-col items-center justify-center ${
                          selected
                            ? 'bg-pine text-white border-pine'
                            : disabled
                            ? 'bg-stone-soft/50 border-stone-line text-ink-muted/70 cursor-not-allowed'
                            : 'bg-surface border-stone-line text-ink hover:border-pine'
                        }`}
                      >
                        <span
                          className={`text-[11px] font-medium ${
                            selected ? 'text-white/80' : 'text-ink-muted'
                          }`}
                        >
                          {formatWeekdayShort(dateISO)}
                        </span>
                        <span className="text-lg font-semibold tabular-nums leading-tight my-0.5">
                          {formatDayNumber(dateISO)}
                        </span>
                        <span
                          className={`text-[11px] tabular-nums whitespace-nowrap ${
                            selected ? 'text-white/85' : 'text-ink-muted'
                          }`}
                        >
                          {!isSalonOpen
                            ? 'Closed'
                            : !isStylistWorking
                            ? 'Off'
                            : slotCount === 0
                            ? 'Full'
                            : `${slotCount} open`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Available Time Slots */}
              <div>
                <div className="flex items-baseline justify-between gap-4 mb-4">
                  <h3 className="text-sm font-semibold text-ink">
                    {draft.dateISO ? formatLongDate(draft.dateISO) : 'Select a date'}
                  </h3>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {availableSlots.length} {availableSlots.length === 1 ? 'time' : 'times'}{' '}
                    available
                  </span>
                </div>

                {availableSlots.length === 0 ? (
                  <div className="bg-surface border border-stone-line rounded-xl p-8 text-center">
                    <Clock
                      className="w-6 h-6 text-ink-muted mx-auto mb-2.5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <p className="text-sm font-medium text-ink mb-1">
                      No open times left on this day
                    </p>
                    <p className="text-xs text-ink-secondary mb-4 max-w-[38ch] mx-auto">
                      Try selecting another date above, or switch to Any Available Stylist for more
                      open windows.
                    </p>
                    {draft.stylistSelection !== 'any' && (
                      <button
                        type="button"
                        onClick={() => handleSelectStylist('any')}
                        className="px-4 py-2 text-xs font-medium text-pine border border-pine rounded-md hover:bg-pine-tint transition-colors min-h-[38px]"
                      >
                        Check Any Available Stylist
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {morningSlots.length > 0 && (
                      <div>
                        <p className="text-xs text-ink-muted mb-2.5">Morning</p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {morningSlots.map((slot) => {
                            const selected = draft.startMin === slot.startMin;
                            return (
                              <button
                                key={slot.startMin}
                                type="button"
                                onClick={() => handleSelectSlot(slot.startMin)}
                                aria-pressed={selected}
                                className={`px-3 py-3 rounded-lg border text-center transition-colors min-h-[48px] ${
                                  selected
                                    ? 'bg-pine text-white border-pine'
                                    : 'bg-surface text-ink border-stone-line hover:border-pine'
                                }`}
                              >
                                <span className="block text-sm font-medium tabular-nums">
                                  {formatMinutesToTime(slot.startMin)}
                                </span>
                                {draft.stylistSelection === 'any' && (
                                  <span
                                    className={`block text-[11px] tabular-nums mt-0.5 ${
                                      selected ? 'text-white/80' : 'text-ink-muted'
                                    }`}
                                  >
                                    {slot.availableStylistIds.length}{' '}
                                    {slot.availableStylistIds.length === 1 ? 'stylist' : 'stylists'}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {afternoonSlots.length > 0 && (
                      <div>
                        <p className="text-xs text-ink-muted mb-2.5">Afternoon</p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {afternoonSlots.map((slot) => {
                            const selected = draft.startMin === slot.startMin;
                            return (
                              <button
                                key={slot.startMin}
                                type="button"
                                onClick={() => handleSelectSlot(slot.startMin)}
                                aria-pressed={selected}
                                className={`px-3 py-3 rounded-lg border text-center transition-colors min-h-[48px] ${
                                  selected
                                    ? 'bg-pine text-white border-pine'
                                    : 'bg-surface text-ink border-stone-line hover:border-pine'
                                }`}
                              >
                                <span className="block text-sm font-medium tabular-nums">
                                  {formatMinutesToTime(slot.startMin)}
                                </span>
                                {draft.stylistSelection === 'any' && (
                                  <span
                                    className={`block text-[11px] tabular-nums mt-0.5 ${
                                      selected ? 'text-white/80' : 'text-ink-muted'
                                    }`}
                                  >
                                    {slot.availableStylistIds.length}{' '}
                                    {slot.availableStylistIds.length === 1 ? 'stylist' : 'stylists'}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: Customer Details */}
          {step === 4 && (
            <div className="animate-soft-in">
              <div className="mb-6">
                <h2 className="font-serif text-2xl text-ink mb-1">Your details</h2>
                <p className="text-sm text-ink-secondary">
                  Enter sample or mock contact information to complete the demo flow. Nothing is
                  transmitted or messaged.
                </p>
              </div>

              <div className="bg-surface border border-stone-line rounded-xl p-5 sm:p-8 space-y-5">
                <div>
                  <label
                    htmlFor="customer-name"
                    className="block text-sm font-medium text-ink mb-1.5"
                  >
                    Full name <span className="text-[#8e2424]">*</span>
                  </label>
                  <input
                    id="customer-name"
                    type="text"
                    autoComplete="name"
                    placeholder="e.g., Jordan Alvarez"
                    value={draft.customerName}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, customerName: e.target.value }));
                      if (errors.customerName) {
                        setErrors((prev) => ({ ...prev, customerName: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(errors.customerName)}
                    aria-describedby={errors.customerName ? 'error-name' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm text-ink bg-canvas border rounded-md transition-colors min-h-[44px] ${
                      errors.customerName
                        ? 'border-[#8e2424]'
                        : 'border-stone-strong focus:border-pine'
                    }`}
                  />
                  {errors.customerName && (
                    <p id="error-name" role="alert" className="text-xs text-[#8e2424] mt-1.5">
                      {errors.customerName}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="customer-email"
                      className="block text-sm font-medium text-ink mb-1.5"
                    >
                      Email address <span className="text-[#8e2424]">*</span>
                    </label>
                    <input
                      id="customer-email"
                      type="email"
                      autoComplete="email"
                      placeholder="jordan@example.com"
                      value={draft.customerEmail}
                      onChange={(e) => {
                        setDraft((prev) => ({ ...prev, customerEmail: e.target.value }));
                        if (errors.customerEmail) {
                          setErrors((prev) => ({ ...prev, customerEmail: undefined }));
                        }
                      }}
                      aria-invalid={Boolean(errors.customerEmail)}
                      aria-describedby={errors.customerEmail ? 'error-email' : undefined}
                      className={`w-full px-3.5 py-2.5 text-sm text-ink bg-canvas border rounded-md transition-colors min-h-[44px] ${
                        errors.customerEmail
                          ? 'border-[#8e2424]'
                          : 'border-stone-strong focus:border-pine'
                      }`}
                    />
                    {errors.customerEmail && (
                      <p id="error-email" role="alert" className="text-xs text-[#8e2424] mt-1.5">
                        {errors.customerEmail}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="customer-phone"
                      className="block text-sm font-medium text-ink mb-1.5"
                    >
                      Phone number <span className="text-[#8e2424]">*</span>
                    </label>
                    <input
                      id="customer-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="(503) 555-0199"
                      value={draft.customerPhone}
                      onChange={(e) => {
                        setDraft((prev) => ({ ...prev, customerPhone: e.target.value }));
                        if (errors.customerPhone) {
                          setErrors((prev) => ({ ...prev, customerPhone: undefined }));
                        }
                      }}
                      aria-invalid={Boolean(errors.customerPhone)}
                      aria-describedby={errors.customerPhone ? 'error-phone' : undefined}
                      className={`w-full px-3.5 py-2.5 text-sm text-ink bg-canvas border rounded-md transition-colors min-h-[44px] tabular-nums ${
                        errors.customerPhone
                          ? 'border-[#8e2424]'
                          : 'border-stone-strong focus:border-pine'
                      }`}
                    />
                    {errors.customerPhone && (
                      <p id="error-phone" role="alert" className="text-xs text-[#8e2424] mt-1.5">
                        {errors.customerPhone}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="customer-notes"
                    className="block text-sm font-medium text-ink mb-1.5"
                  >
                    Notes for your stylist <span className="text-ink-muted font-normal">(optional)</span>
                  </label>
                  <textarea
                    id="customer-notes"
                    rows={3}
                    maxLength={300}
                    placeholder="Hair texture, goals, or preferences..."
                    value={draft.notes}
                    onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm text-ink bg-canvas border border-stone-strong focus:border-pine rounded-md transition-colors resize-y"
                  />
                  <p className="text-[11px] text-ink-muted mt-1 text-right tabular-nums">
                    {draft.notes.length}/300
                  </p>
                </div>

                <div className="pt-2 flex items-start gap-2.5 text-xs text-ink-secondary">
                  <Info className="w-4 h-4 text-ink-muted shrink-0 mt-0.5" aria-hidden="true" />
                  <p>
                    Local demo only: entries remain in your browser&apos;s storage and are never
                    sent to any server or third party.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Review & Confirm */}
          {step === 5 && selectedService && draft.dateISO && draft.startMin !== null && (
            <div className="animate-soft-in">
              <div className="mb-6">
                <h2 className="font-serif text-2xl text-ink mb-1">Review & confirm</h2>
                <p className="text-sm text-ink-secondary">
                  Double-check your visit details before creating this demo appointment.
                </p>
              </div>

              <div className="bg-surface border border-stone-line rounded-xl divide-y divide-stone-line overflow-hidden">
                <div className="p-5 sm:p-6 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-ink-muted mb-1">Service</p>
                    <p className="text-base font-semibold text-ink">{selectedService.name}</p>
                    <p className="text-sm text-ink-secondary tabular-nums mt-0.5">
                      {formatDuration(selectedService.durationMin)} ·{' '}
                      {formatCurrency(selectedService.price)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-medium text-pine hover:underline shrink-0 py-1 px-2"
                  >
                    Edit
                  </button>
                </div>

                <div className="p-5 sm:p-6 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-ink-muted mb-1">Stylist</p>
                    <p className="text-base font-semibold text-ink">
                      {draft.stylistSelection === 'any'
                        ? 'Any Available Stylist'
                        : selectedStylist?.name}
                    </p>
                    <p className="text-sm text-ink-secondary mt-0.5">
                      {draft.stylistSelection === 'any'
                        ? selectedSlotInfo
                          ? `${selectedSlotInfo.availableStylistIds.length} available — stylist assigned on confirmation`
                          : 'Assigned automatically on confirmation'
                        : selectedStylist?.role}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs font-medium text-pine hover:underline shrink-0 py-1 px-2"
                  >
                    Edit
                  </button>
                </div>

                <div className="p-5 sm:p-6 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-ink-muted mb-1">Date & Time</p>
                    <p className="text-base font-semibold text-ink">
                      {formatLongDate(draft.dateISO)}
                    </p>
                    <p className="text-sm text-ink-secondary tabular-nums mt-0.5">
                      {formatTimeRange(draft.startMin, selectedService.durationMin)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="text-xs font-medium text-pine hover:underline shrink-0 py-1 px-2"
                  >
                    Edit
                  </button>
                </div>

                <div className="p-5 sm:p-6 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-ink-muted mb-1">Guest Details</p>
                    <p className="text-base font-semibold text-ink">{draft.customerName}</p>
                    <p className="text-sm text-ink-secondary mt-0.5 break-all">
                      {draft.customerEmail}
                    </p>
                    <p className="text-sm text-ink-secondary tabular-nums">{draft.customerPhone}</p>
                    {draft.notes && (
                      <p className="text-sm text-ink-secondary mt-2 pt-2 border-t border-stone-line">
                        Notes: {draft.notes}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="text-xs font-medium text-pine hover:underline shrink-0 py-1 px-2"
                  >
                    Edit
                  </button>
                </div>

                <div className="p-5 sm:p-6 bg-stone-soft/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-ink-muted">Estimated demo total</p>
                    <p className="text-2xl font-serif text-ink tabular-nums">
                      {formatCurrency(selectedService.price)}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      No payment collected · Demo booking only
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-medium text-white bg-pine hover:bg-pine-hover rounded-md transition-colors min-h-[46px]"
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Confirm Demo Booking</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step Footer Actions (Steps 1–4) */}
          {step < 5 && (
            <div className="mt-8 pt-6 border-t border-stone-line flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-ink-secondary hover:text-ink rounded-md transition-colors min-h-[44px]"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>{step === 1 ? 'Cancel' : 'Back'}</span>
              </button>
              <button
                type="button"
                disabled={!canProceed}
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-pine hover:bg-pine-hover disabled:bg-stone-strong disabled:text-ink-muted disabled:cursor-not-allowed rounded-md transition-colors min-h-[44px]"
              >
                <span>
                  {step === 1
                    ? 'Choose Stylist'
                    : step === 2
                    ? 'Pick Date & Time'
                    : step === 3
                    ? 'Enter Details'
                    : 'Review Booking'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Sticky Live Summary Sidebar (Desktop) */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24">
          <div className="bg-surface border border-stone-line rounded-xl p-6">
            <h2 className="font-serif text-xl text-ink pb-4 mb-5 border-b border-stone-line">
              Booking Summary
            </h2>

            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-xs text-ink-muted mb-1">Service</dt>
                {selectedService ? (
                  <dd className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-ink">{selectedService.name}</p>
                      <p className="text-xs text-ink-secondary tabular-nums mt-0.5">
                        {formatDuration(selectedService.durationMin)}
                      </p>
                    </div>
                    <span className="font-semibold text-ink tabular-nums shrink-0">
                      {formatCurrency(selectedService.price)}
                    </span>
                  </dd>
                ) : (
                  <dd className="text-ink-muted">Not selected yet</dd>
                )}
              </div>

              <div className="pt-4 border-t border-stone-line">
                <dt className="text-xs text-ink-muted mb-1">Stylist</dt>
                <dd className="font-medium text-ink">
                  {draft.stylistSelection === 'any'
                    ? 'Any Available Stylist'
                    : selectedStylist?.name ?? (
                        <span className="font-normal text-ink-muted">Not selected yet</span>
                      )}
                </dd>
              </div>

              <div className="pt-4 border-t border-stone-line">
                <dt className="text-xs text-ink-muted mb-1">Date & Time</dt>
                {draft.dateISO && draft.startMin !== null && selectedService ? (
                  <dd>
                    <p className="font-medium text-ink">
                      {formatShortDateWithWeekday(draft.dateISO)}
                    </p>
                    <p className="text-xs text-ink-secondary tabular-nums mt-0.5">
                      {formatTimeRange(draft.startMin, selectedService.durationMin)}
                    </p>
                  </dd>
                ) : (
                  <dd className="text-ink-muted">
                    {draft.dateISO && step >= 3
                      ? `${formatShortDateWithWeekday(draft.dateISO)} · Select a time`
                      : 'Not selected yet'}
                  </dd>
                )}
              </div>

              {selectedService && (
                <div className="pt-4 border-t border-stone-line flex items-baseline justify-between">
                  <dt className="text-xs text-ink-muted">Estimated total</dt>
                  <dd className="font-serif text-2xl text-ink tabular-nums">
                    {formatCurrency(selectedService.price)}
                  </dd>
                </div>
              )}
            </dl>

            <p className="mt-5 pt-4 border-t border-stone-line text-xs text-ink-muted leading-relaxed">
              Interactive demo only. Appointments stay local in your browser and no payment is
              required.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
