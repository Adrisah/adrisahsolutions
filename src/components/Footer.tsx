import { useState } from 'react';
import { X, Facebook, Youtube, MessageCircle } from 'lucide-react';
import { BrandWordmark } from './BrandMark.tsx';
import type { SiteSettings } from '../shared/types.ts';
import type { AppView } from './Navbar.tsx';
import { sanitizeExternalUrl, whatsappHref } from '../lib/format.ts';

interface FooterProps {
  siteSettings: SiteSettings;
  onNavigate: (view: AppView) => void;
  onOpenRequestModal: () => void;
}

type PolicyType = 'privacy' | 'terms' | 'provider-agreement' | 'service-policy' | null;

const POLICY_COPY: Record<Exclude<PolicyType, null>, { title: string; body: string[] }> = {
  privacy: {
    title: 'Privacy Policy',
    body: [
      'Adrisah Solutions collects personal information (name, phone number, email address, location, and request descriptions) solely to review service enquiries, match suitable registered independent providers, coordinate job delivery, and maintain transaction records.',
      'We handle personal data with care in alignment with Zambia’s Data Protection Act principles: lawful processing, purpose limitation, strict access controls, and secure storage.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    body: [
      'Adrisah Solutions operates strictly as a service intermediary connecting customers seeking services with independent registered service providers.',
      'Customers submit service requests via the platform. Adrisah reviews each request, coordinates availability, issues quotations where applicable, and facilitates provider assignment.',
    ],
  },
  'provider-agreement': {
    title: 'Service Provider Agreement',
    body: [
      'Registered independent service providers apply for vetting and remain in Pending Approval status until verified by the Adrisah Solutions administration team.',
      'Where customers pay providers directly, the provider agrees to remit the agreed Adrisah commission promptly via Mobile Money, Bank Transfer, Cash, or other approved methods. All receipts require manual verification by an administrator.',
    ],
  },
  'service-policy': {
    title: 'Customer Service Policy',
    body: [
      'Every service request receives a unique reference number (for example, ADR-000001) so progress can be tracked transparently from New Request through Completion.',
      'Please notify our coordination desk quoting your reference number for any scheduling or quality feedback.',
    ],
  },
};

export function Footer({ siteSettings, onNavigate }: FooterProps) {
  const [policy, setPolicy] = useState<PolicyType>(null);
  const fbUrl = sanitizeExternalUrl(siteSettings.socialLinks.facebook);
  const igUrl = sanitizeExternalUrl(siteSettings.socialLinks.instagram);

  return (
    <footer className="relative overflow-hidden border-t border-slate-200 bg-[#002D72] text-white">
      <div className="bg-gradient-to-r from-white via-[#F0F6FD] via-25% to-[#002D72] to-50%">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-7 sm:px-6 lg:flex-row lg:px-8">
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <button type="button" onClick={() => onNavigate('home')}>
              <BrandWordmark size={38} showDivider />
            </button>
            <p className="text-xs font-semibold italic text-[#062559] lg:text-slate-100 lg:drop-shadow-xs">
              Innovative Solutions... Better Tomorrow
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-medium text-white">
            <button type="button" onClick={() => setPolicy('privacy')} className="hover:underline">
              Privacy Policy
            </button>
            <span aria-hidden="true" className="text-white/40">|</span>
            <button type="button" onClick={() => setPolicy('terms')} className="hover:underline">
              Terms &amp; Conditions
            </button>
            <span aria-hidden="true" className="text-white/40">|</span>
            <button type="button" onClick={() => setPolicy('provider-agreement')} className="hover:underline">
              Provider Terms
            </button>
            <span aria-hidden="true" className="text-white/40">|</span>
            <button type="button" onClick={() => onNavigate('faq')} className="hover:underline">
              FAQ
            </button>
            <span aria-hidden="true" className="text-white/40">|</span>
            <button type="button" onClick={() => onNavigate('contact')} className="hover:underline">
              Contact Us
            </button>
            <span aria-hidden="true" className="text-white/40">|</span>
            <button type="button" onClick={() => onNavigate('admin-login')} className="text-emerald-300 hover:underline">
              Admin Portal
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="flex items-center gap-2">
              {fbUrl ? (
                <a
                  href={fbUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#002D72] hover:bg-emerald-50"
                >
                  <Facebook className="h-4 w-4" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  aria-label="Facebook"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#002D72] hover:bg-emerald-50"
                >
                  <Facebook className="h-4 w-4" />
                </button>
              )}
              {igUrl ? (
                <a
                  href={igUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="YouTube"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#002D72] hover:bg-emerald-50"
                >
                  <Youtube className="h-4 w-4" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  aria-label="YouTube"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#002D72] hover:bg-emerald-50"
                >
                  <Youtube className="h-4 w-4" />
                </button>
              )}
            </div>

            <a
              href={whatsappHref(
                siteSettings.whatsappNumber,
                'Hello Adrisah Solutions, I would like assistance with a service enquiry.'
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border-2 border-white/80 bg-[#009A44] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#007a35] whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>

      <div className="bg-[#002257] px-4 py-2.5 text-center text-[11px] text-slate-300">
        © {new Date().getFullYear()} Adrisah Solutions · {siteSettings.contactPhones.join(' | ')} · {siteSettings.contactEmail}
      </div>

      {policy && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#041a42]/60 p-4 backdrop-blur-xs"
          onClick={() => setPolicy(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-[#062559] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-display text-xl font-bold">{POLICY_COPY[policy].title}</h2>
              <button
                type="button"
                onClick={() => setPolicy(null)}
                aria-label="Close policy dialog"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600">
              {POLICY_COPY[policy].body.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setPolicy(null)}
                className="rounded-full bg-[#003580] px-5 py-2 text-sm font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
