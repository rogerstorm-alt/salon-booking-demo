import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { SALON_INFO, SERVICE_CATEGORY_LABELS, SERVICES, STYLISTS } from '../data/salonData';
import { ServiceCategory } from '../types';
import { formatCurrency, formatDayNameList, formatDuration } from '../utils/scheduling';
import { SalonImage } from './SalonImage';

interface SalonShowcaseProps {
  onStartBooking: (preset?: { serviceId?: string; stylistId?: string }) => void;
  onOpenDashboard: () => void;
  upcomingCount: number;
}

export function SalonShowcase({
  onStartBooking,
  onOpenDashboard,
  upcomingCount,
}: SalonShowcaseProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ServiceCategory>('all');

  const filteredServices =
    selectedCategory === 'all'
      ? SERVICES
      : SERVICES.filter((s) => s.category === selectedCategory);

  return (
    <div className="animate-soft-in">
      {/* Hero Split — balanced 2-column stretch layout */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10 sm:pt-12 sm:pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-ink-muted mb-4">
              Fictional Hair Studio · Interactive Booking Demo
            </p>
            <h1 className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] tracking-tight text-ink mb-5">
              Calm, considered hair care—booked in moments.
            </h1>
            <p className="text-[15px] sm:text-base leading-relaxed text-ink-secondary max-w-[46ch] mb-8">
              Explore a realistic salon booking flow with live stylist availability, overlap
              prevention, and a staff day schedule powered purely by local sample data.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onStartBooking()}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-pine hover:bg-pine-hover rounded-md transition-colors min-h-[44px]"
              >
                <span>Book an Appointment</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenDashboard}
                className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-ink hover:text-pine border-b border-stone-strong hover:border-pine transition-colors min-h-[44px]"
              >
                <span>Open Salon Dashboard</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="w-full h-full min-h-[280px] sm:min-h-[380px] lg:min-h-[440px] rounded-xl overflow-hidden bg-stone-soft border border-stone-line">
              <SalonImage
                src={SALON_INFO.heroImageUrl}
                alt="Sunlit interior of Atelier Mara hair studio with arched mirrors and oak styling consoles"
                fallbackTitle="Atelier Mara Studio"
                priority
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-width quiet studio info strip below the hero split */}
        <div className="mt-10 pt-6 border-t border-stone-line grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-ink-muted mb-1">Hours</p>
            <p className="text-sm font-medium text-ink tabular-nums">Tue–Fri, 9:00 AM–7:00 PM</p>
            <p className="text-xs text-ink-secondary tabular-nums">Sat–Sun, 9:00 AM–6:00 PM</p>
          </div>
          <div>
            <p className="text-xs text-ink-muted mb-1">Sample Location</p>
            <p className="text-sm font-medium text-ink">{SALON_INFO.address}</p>
            <p className="text-xs text-ink-secondary">{SALON_INFO.cityState}</p>
          </div>
          <div>
            <p className="text-xs text-ink-muted mb-1">Schedule Data</p>
            <p className="text-sm font-medium text-ink tabular-nums">
              {upcomingCount} active sample bookings
            </p>
            <p className="text-xs text-ink-secondary">Stored locally in your browser</p>
          </div>
          <div>
            <p className="text-xs text-ink-muted mb-1">Demo Safeguards</p>
            <p className="text-sm font-medium text-ink">No payments or messages</p>
            <p className="text-xs text-ink-secondary">Zero external data sent</p>
          </div>
        </div>
      </section>

      {/* Services Menu Section */}
      <section
        id="services-section"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 border-t border-stone-line scroll-mt-20"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium text-ink-muted mb-2">Sample Service Menu</p>
            <h2 className="font-serif text-3xl sm:text-[34px] leading-tight text-ink">
              Services & transparent pricing
            </h2>
          </div>

          {/* Interactive category filter buttons */}
          <div
            role="tablist"
            aria-label="Filter services by category"
            className="inline-flex items-center gap-1 p-1 bg-stone-soft rounded-lg self-start overflow-x-auto max-w-full"
          >
            {(['all', 'cuts', 'color', 'treatments'] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                    active
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {cat === 'all' ? 'All Services' : SERVICE_CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-2">
          {filteredServices.map((service) => (
            <button
              key={service.id}
              type="button"
              onClick={() => onStartBooking({ serviceId: service.id })}
              className="group text-left py-6 border-b border-stone-line hover:border-pine flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-baseline justify-between gap-4 mb-2">
                  <h3 className="text-base font-semibold text-ink group-hover:text-pine transition-colors">
                    {service.name}
                  </h3>
                  <span className="text-[15px] font-semibold text-ink tabular-nums shrink-0">
                    {formatCurrency(service.price)}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-ink-secondary mb-4">
                  {service.description}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs text-ink-muted">
                <span className="tabular-nums">
                  {SERVICE_CATEGORY_LABELS[service.category]}
                  <span aria-hidden="true" className="mx-1.5">
                    ·
                  </span>
                  {formatDuration(service.durationMin)}
                </span>
                <span className="font-medium text-pine opacity-85 group-hover:opacity-100 inline-flex items-center gap-1 whitespace-nowrap">
                  <span>Book</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Stylists Portrait Grid */}
      <section
        id="stylists-section"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 border-t border-stone-line scroll-mt-20"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-ink-muted mb-2">Sample Team</p>
            <h2 className="font-serif text-3xl sm:text-[34px] leading-tight text-ink">
              Meet our stylists
            </h2>
          </div>
          <p className="text-sm text-ink-secondary max-w-[44ch]">
            Select any stylist to view their open appointment slots, or choose any available
            stylist during booking.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
          {STYLISTS.map((stylist) => (
            <article key={stylist.id} className="group flex flex-col">
              <div className="aspect-[3/4] w-full rounded-xl overflow-hidden bg-stone-soft border border-stone-line mb-4">
                <SalonImage
                  src={stylist.imageUrl}
                  alt={`Portrait of ${stylist.name}, ${stylist.role}`}
                  fallbackTitle={stylist.name}
                  className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="flex flex-col flex-1">
                <p className="text-xs text-ink-muted mb-1">{stylist.role}</p>
                <h3 className="font-serif text-xl text-ink mb-1.5">{stylist.name}</h3>
                <p className="text-sm text-ink-secondary leading-relaxed mb-3 flex-1">
                  {stylist.specialty}
                </p>
                <p className="text-xs text-ink-muted tabular-nums mb-4">
                  In studio: {formatDayNameList(stylist.workingDays)}
                </p>
                <button
                  type="button"
                  onClick={() => onStartBooking({ stylistId: stylist.id })}
                  className="w-full py-2.5 px-4 text-sm font-medium text-ink bg-surface border border-stone-line hover:border-pine hover:text-pine rounded-md transition-colors min-h-[42px]"
                >
                  Book with {stylist.name.split(' ')[0]}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
