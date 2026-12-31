import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { AppView } from '../types';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
  showDemoBanner: boolean;
  onDismissDemoBanner: () => void;
}

export function Header({
  activeView,
  onNavigate,
  showDemoBanner,
  onDismissDemoBanner,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (view: AppView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, sectionId);
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-16 bg-canvas/95 backdrop-blur-sm border-b border-stone-line">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleLinkClick('home')}
            className="font-serif text-xl sm:text-[22px] font-medium tracking-tight text-ink whitespace-nowrap shrink-0 text-left hover:opacity-80 transition-opacity"
          >
            Atelier Mara
          </button>

          {/* Zone 2: 4 clean single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-secondary"
          >
            <button
              type="button"
              onClick={() => handleLinkClick('home', 'services-section')}
              className={`py-1 whitespace-nowrap shrink-0 border-b transition-colors ${
                activeView === 'home'
                  ? 'text-ink border-transparent hover:border-stone-strong'
                  : 'border-transparent hover:text-ink hover:border-stone-strong'
              }`}
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('home', 'stylists-section')}
              className="py-1 whitespace-nowrap shrink-0 border-b border-transparent hover:text-ink hover:border-stone-strong transition-colors"
            >
              Stylists
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('book')}
              aria-current={activeView === 'book' ? 'page' : undefined}
              className={`py-1 whitespace-nowrap shrink-0 border-b transition-colors ${
                activeView === 'book'
                  ? 'text-ink border-pine'
                  : 'border-transparent hover:text-ink hover:border-stone-strong'
              }`}
            >
              Book
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('dashboard')}
              aria-current={activeView === 'dashboard' ? 'page' : undefined}
              className={`py-1 whitespace-nowrap shrink-0 border-b transition-colors ${
                activeView === 'dashboard'
                  ? 'text-ink border-pine'
                  : 'border-transparent hover:text-ink hover:border-stone-strong'
              }`}
            >
              Dashboard
            </button>
          </nav>

          {/* Zone 3: 1 primary action (+ mobile menu button on small screens) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleLinkClick('book')}
              className="px-4 py-2 text-sm font-medium text-white bg-pine hover:bg-pine-hover rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Book Visit
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md text-ink hover:bg-stone-soft transition-colors shrink-0"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile slide-down menu */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed inset-x-0 top-16 z-30 bg-surface border-b border-stone-line shadow-sm animate-soft-in"
        >
          <div className="px-4 py-3 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleLinkClick('home', 'services-section')}
              className="w-full text-left px-3 py-3 text-sm font-medium text-ink hover:bg-stone-soft rounded-md min-h-[44px]"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('home', 'stylists-section')}
              className="w-full text-left px-3 py-3 text-sm font-medium text-ink hover:bg-stone-soft rounded-md min-h-[44px]"
            >
              Stylists
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('book')}
              aria-current={activeView === 'book' ? 'page' : undefined}
              className={`w-full text-left px-3 py-3 text-sm font-medium rounded-md min-h-[44px] ${
                activeView === 'book'
                  ? 'bg-pine-tint text-pine-text'
                  : 'text-ink hover:bg-stone-soft'
              }`}
            >
              Book an Appointment
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('dashboard')}
              aria-current={activeView === 'dashboard' ? 'page' : undefined}
              className={`w-full text-left px-3 py-3 text-sm font-medium rounded-md min-h-[44px] ${
                activeView === 'dashboard'
                  ? 'bg-pine-tint text-pine-text'
                  : 'text-ink hover:bg-stone-soft'
              }`}
            >
              Salon Dashboard
            </button>
          </div>
        </nav>
      )}

      {/* Slim, calm interactive demo notice bar directly below the header */}
      {showDemoBanner && (
        <div
          role="region"
          aria-label="Demo notice"
          className="bg-stone-soft border-b border-stone-line"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-4 text-xs sm:text-[13px] text-ink-secondary">
            <p className="leading-snug">
              <span className="font-semibold text-ink">Interactive Demo</span>
              <span aria-hidden="true" className="mx-2 text-stone-strong">
                ·
              </span>
              <span>
                Fictional salon using local sample data only. No payments, emails, or external
                calendar sync.
              </span>
            </p>
            <button
              type="button"
              onClick={onDismissDemoBanner}
              aria-label="Dismiss demo notice"
              className="p-1 text-ink-muted hover:text-ink rounded transition-colors shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
