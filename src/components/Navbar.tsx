import { useState } from 'react';
import { Menu, X, Phone, Mail, User, Facebook, Youtube } from 'lucide-react';
import { BrandWordmark } from './BrandMark.tsx';
import type { PublicUser, SiteSettings } from '../shared/types.ts';
import { sanitizeExternalUrl } from '../lib/format.ts';

export type AppView =
  | 'home'
  | 'about'
  | 'services'
  | 'service-detail'
  | 'how-it-works'
  | 'faq'
  | 'contact'
  | 'login'
  | 'register-customer'
  | 'register-provider'
  | 'admin-login'
  | 'customer-dashboard'
  | 'provider-dashboard'
  | 'admin-dashboard';

interface NavbarProps {
  currentView: AppView;
  user: PublicUser | null;
  siteSettings: SiteSettings;
  onNavigate: (view: AppView) => void;
  onOpenRequestModal: (categoryId?: string, serviceId?: string) => void;
  onLogout: () => void;
}

export function Navbar({
  currentView,
  user,
  siteSettings,
  onNavigate,
  onOpenRequestModal,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardView: AppView =
    user?.role === 'admin'
      ? 'admin-dashboard'
      : user?.role === 'provider'
      ? 'provider-dashboard'
      : 'customer-dashboard';

  const handleLink = (view: AppView) => {
    setMobileOpen(false);
    onNavigate(view);
  };

  const fbUrl = sanitizeExternalUrl(siteSettings.socialLinks.facebook);
  const ytUrl = sanitizeExternalUrl(siteSettings.socialLinks.instagram);
  const liUrl = sanitizeExternalUrl(siteSettings.socialLinks.linkedin);

  const navClass = (active: boolean) =>
    `rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
      active
        ? 'bg-[#009A44] text-white'
        : 'text-[#062559] hover:text-[#009A44]'
    }`;

  return (
    <header className="sticky top-0 z-40 shadow-xs">
      {/* Top Deep-Navy Utility Strip */}
      <div className="bg-[#002D72] text-white">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 text-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3 overflow-hidden sm:gap-5">
            <span className="inline-flex shrink-0 items-center gap-1.5 tabular-nums whitespace-nowrap">
              <Phone className="h-3.5 w-3.5 text-emerald-300" />
              <span>{siteSettings.contactPhones.join(' | ')}</span>
            </span>
            <span aria-hidden="true" className="hidden text-white/30 sm:inline">|</span>
            <span className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap sm:inline-flex">
              <Mail className="h-3.5 w-3.5 text-emerald-300" />
              <span>{siteSettings.contactEmail}</span>
            </span>
            <span aria-hidden="true" className="hidden text-white/30 lg:inline">|</span>
            <span className="hidden truncate italic text-slate-100 lg:inline">
              Innovative Solutions... Better Tomorrow
            </span>
          </div>

          <div className="hidden shrink-0 items-center gap-2 sm:flex">
            {fbUrl ? (
              <a
                href={fbUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#002D72] hover:bg-emerald-50"
              >
                <Facebook className="h-3.5 w-3.5" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => handleLink('contact')}
                aria-label="Facebook"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#002D72] hover:bg-emerald-50"
              >
                <Facebook className="h-3.5 w-3.5" />
              </button>
            )}
            {ytUrl ? (
              <a
                href={ytUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#002D72] hover:bg-emerald-50"
              >
                <Youtube className="h-3.5 w-3.5" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => handleLink('contact')}
                aria-label="YouTube"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#002D72] hover:bg-emerald-50"
              >
                <Youtube className="h-3.5 w-3.5" />
              </button>
            )}
            {liUrl ? (
              <a
                href={liUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[11px] font-bold text-[#002D72] hover:bg-emerald-50"
              >
                in
              </a>
            ) : (
              <button
                type="button"
                onClick={() => handleLink('contact')}
                aria-label="TikTok"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[10px] font-extrabold text-[#002D72] hover:bg-emerald-50"
              >
                ♪
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main White Navigation Bar — Every tab opens its own page */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => handleLink('home')}
            className="text-left focus:outline-none"
          >
            <BrandWordmark size={40} showDivider />
          </button>

          <nav className="hidden items-center gap-1 lg:flex xl:gap-2" aria-label="Main navigation">
            <button type="button" onClick={() => handleLink('home')} className={navClass(currentView === 'home')}>
              Home
            </button>
            <button type="button" onClick={() => handleLink('about')} className={navClass(currentView === 'about')}>
              About Us
            </button>
            <button
              type="button"
              onClick={() => handleLink('services')}
              className={navClass(currentView === 'services' || currentView === 'service-detail')}
            >
              Our Services
            </button>
            <button
              type="button"
              onClick={() => handleLink('how-it-works')}
              className={navClass(currentView === 'how-it-works')}
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => handleLink('register-provider')}
              className={navClass(currentView === 'register-provider')}
            >
              Become a Provider
            </button>
            <button
              type="button"
              onClick={() => handleLink('contact')}
              className={navClass(currentView === 'contact')}
            >
              Contact Us
            </button>
          </nav>

          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => handleLink(dashboardView)}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#003580] bg-white px-4 py-1.5 text-sm font-semibold text-[#003580] transition-colors whitespace-nowrap shrink-0 hover:bg-[#f0f6fd]"
                >
                  <User className="h-4 w-4" />
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRequestModal()}
                  className="rounded-full bg-[#009A44] px-4 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 hover:bg-[#007a35]"
                >
                  Request Service
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleLink('login')}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#003580] bg-white px-4 py-1.5 text-sm font-semibold text-[#003580] transition-colors whitespace-nowrap shrink-0 hover:bg-[#f0f6fd]"
                >
                  <User className="h-4 w-4" />
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => handleLink('register-customer')}
                  className="rounded-full bg-[#009A44] px-5 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 hover:bg-[#007a35]"
                >
                  Register
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => onOpenRequestModal()}
              className="rounded-full bg-[#003580] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-[#002D72]"
            >
              Request
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#003580]"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-b border-slate-200 bg-white px-4 py-4 shadow-md lg:hidden">
          <div className="flex flex-col space-y-1">
            {[
              { label: 'Home', view: 'home' as AppView },
              { label: 'About Us', view: 'about' as AppView },
              { label: 'Our Services', view: 'services' as AppView },
              { label: 'How It Works', view: 'how-it-works' as AppView },
              { label: 'Become a Provider', view: 'register-provider' as AppView },
              { label: 'FAQs', view: 'faq' as AppView },
              { label: 'Contact Us', view: 'contact' as AppView },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLink(item.view)}
                className={`rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
                  currentView === item.view
                    ? 'bg-[#ebf9f0] text-[#007a35]'
                    : 'text-[#062559] hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="my-2 border-t border-slate-200 pt-2">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleLink(dashboardView)}
                    className="w-full rounded-full bg-[#ebf9f0] px-4 py-2.5 text-center text-sm font-semibold text-[#007a35]"
                  >
                    Open Dashboard ({user.fullName})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout();
                    }}
                    className="mt-1 w-full rounded-lg px-3 py-2 text-center text-sm font-medium text-slate-600"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleLink('login')}
                    className="rounded-full border-2 border-[#003580] px-3 py-2 text-center text-sm font-semibold text-[#003580]"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLink('register-customer')}
                    className="rounded-full bg-[#009A44] px-3 py-2 text-center text-sm font-semibold text-white"
                  >
                    Register
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
