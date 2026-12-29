import { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Calendar,
  Camera,
  Check,
  ChevronRight,
  FileText,
  Handshake,
  HardHat,
  Headphones,
  Home,
  Laptop,
  Palette,
  Search,
  ShieldCheck,
  Star,
  Users,
  Zap,
} from 'lucide-react';
import type {
  CustomerReview,
  ServiceCategory,
  ServiceItem,
} from '../shared/types.ts';
import { CategoryVisual } from './BrandMark.tsx';

const EMBED_HERO_URL =
  'https://www.image2url.com/r2/default/images/1798520878861-97a7e6b7-19f1-4e08-85bf-4c654e2137b9.jpg';
const EMBED_MOBILE_HERO_URL =
  'https://www.image2url.com/r2/default/images/1798532790777-87f61d3d-6a93-41e3-917e-1603707cf805.jpeg';
const LOCAL_HERO_FALLBACK =
  '/assets/aistudio/file_000000006cc09211b13848cf8d31515f_ab20d98e.png';

function CategoryIcon({ slug }: { slug: string }) {
  switch (slug) {
    case 'recruitment-hr':
      return <Users className="h-9 w-9 text-[#003580]" strokeWidth={2} />;
    case 'domestic-household':
      return <Home className="h-9 w-9 text-[#003580]" strokeWidth={2} />;
    case 'security-services':
      return <ShieldCheck className="h-9 w-9 text-[#003580]" strokeWidth={2} />;
    case 'construction-technical':
      return <HardHat className="h-9 w-9 text-[#F59E0B]" strokeWidth={2} />;
    case 'cctv-solar':
      return <Camera className="h-9 w-9 text-[#003580]" strokeWidth={2} />;
    case 'events-entertainment':
      return <Calendar className="h-9 w-9 text-[#003580]" strokeWidth={2} />;
    default:
      return <Palette className="h-9 w-9 text-[#003580]" strokeWidth={2} />;
  }
}

interface HomePageProps {
  categories: ServiceCategory[];
  services: ServiceItem[];
  reviews: CustomerReview[];
  onSelectCategory: (categoryId: string) => void;
  onSelectService: (serviceId: string) => void;
  onOpenRequestModal: (categoryId?: string, serviceId?: string) => void;
  onNavigateProviders: () => void;
  onNavigateServices: () => void;
  onNavigateHowItWorks: () => void;
}

export function HomePage({
  categories,
  services,
  reviews,
  onSelectCategory,
  onSelectService,
  onOpenRequestModal,
  onNavigateProviders,
  onNavigateServices,
  onNavigateHowItWorks,
}: HomePageProps) {
  const [heroSrc, setHeroSrc] = useState(EMBED_HERO_URL);
  const [mobileHeroSrc, setMobileHeroSrc] = useState(EMBED_MOBILE_HERO_URL);
  const featuredServices = services.filter((s) => s.featured).slice(0, 6);

  return (
    <div className="bg-white">
      {/* 1. HERO SECTION — Responsive full-bleed background images (dedicated mobile background on phones) */}
      <section className="relative flex min-h-[540px] items-center overflow-hidden bg-[#F4F9FF] sm:min-h-[560px] lg:min-h-[600px]">
        {/* Mobile-only full-bleed background image */}
        <img
          src={mobileHeroSrc}
          alt="Adrisah Solutions — Finding Reliable Services Has Never Been Easier"
          referrerPolicy="no-referrer"
          onError={() => {
            if (mobileHeroSrc !== heroSrc) {
              setMobileHeroSrc(heroSrc);
            }
          }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center md:hidden"
        />

        {/* Desktop/tablet full-bleed background image (uses exact user URL with automatic local fallback) */}
        <img
          src={heroSrc}
          alt="Adrisah Solutions — Finding Reliable Services Has Never Been Easier"
          referrerPolicy="no-referrer"
          onError={() => {
            if (heroSrc !== LOCAL_HERO_FALLBACK) {
              setHeroSrc(LOCAL_HERO_FALLBACK);
            }
          }}
          className="pointer-events-none hidden h-full w-full object-cover object-center md:absolute md:inset-0 md:block"
        />

        {/* Soft scrim so navy/emerald text stays crisp over both mobile and desktop backgrounds */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/90 via-white/75 to-white/35 md:bg-gradient-to-r md:from-white/95 md:via-white/70 md:to-transparent"
        />

        <svg
          className="pointer-events-none absolute -left-8 bottom-0 z-[1] hidden h-[85%] w-24 lg:block"
          viewBox="0 0 120 420"
          fill="none"
          aria-hidden="true"
        >
          <path d="M0 30C45 95 45 205 18 300C5 348 25 390 110 420H0V30Z" fill="#009A44" />
          <path d="M0 175C42 230 35 325 80 420H0V175Z" fill="#003580" />
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-12 pb-24 sm:px-6 lg:px-8 lg:pt-16 lg:pb-28">
          <div className="max-w-xl lg:pl-4">
            <h1 className="font-display text-[clamp(2.25rem,4.4vw,3.65rem)] leading-[1.06] font-extrabold tracking-tight text-[#062559] drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
              Finding Reliable Services
              <span className="mt-1 block text-[#009A44]">
                Has Never Been{' '}
                <span className="relative inline-block">
                  Easier.
                  <svg
                    className="absolute -bottom-2.5 left-0 w-full"
                    viewBox="0 0 210 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 12C55 3 145 2 207 9"
                      stroke="#003580"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed font-semibold text-[#163560] sm:text-[17px]">
              From domestic assistance and skilled professionals to business solutions and technical services, Adrisah Solutions connects you with the right people to get the job done.
            </p>

            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => onOpenRequestModal()}
                className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#003580] px-7 py-3.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#00265c] whitespace-nowrap"
              >
                <Search className="h-4 w-4" />
                Request a Service
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onNavigateProviders}
                className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#009A44] bg-white/95 px-6 py-3 text-sm font-bold text-[#003580] shadow-xs transition-colors hover:bg-[#ebf9f0] whitespace-nowrap"
              >
                <Briefcase className="h-4 w-4 text-[#009A44]" />
                Become a Service Provider
              </button>
            </div>
          </div>
        </div>

        <svg
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-14 w-full sm:h-20"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 32C280 112 960 112 1440 18V120H0V32Z" fill="#003580" />
          <path d="M0 62C360 125 1040 116 1440 36V120H0V62Z" fill="#009A44" />
          <path d="M0 78C380 130 1050 124 1440 60V120H0V78Z" fill="#FFFFFF" />
        </svg>
      </section>

      {/* 2. "OUR SERVICES" 7-CARD ICON ROW */}
      <section className="relative z-10 bg-white pt-4 pb-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center gap-4">
            <span aria-hidden="true" className="h-px w-16 bg-[#003580]/30 sm:w-28" />
            <h2 className="font-display text-2xl font-extrabold text-[#062559] sm:text-[28px]">
              Our Services
            </h2>
            <span aria-hidden="true" className="h-px w-16 bg-[#003580]/30 sm:w-28" />
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-7">
            {categories.slice(0, 7).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="group flex flex-col items-center justify-between rounded-2xl border border-slate-200/90 bg-white px-3 py-5 text-center shadow-[0_6px_22px_rgba(0,45,114,0.06)] transition-all hover:-translate-y-0.5 hover:border-[#009A44] hover:shadow-[0_10px_28px_rgba(0,45,114,0.12)]"
              >
                <div className="flex h-12 w-12 items-center justify-center">
                  <CategoryIcon slug={cat.slug} />
                </div>
                <h3 className="mt-3 font-display text-[13px] leading-snug font-bold text-[#062559]">
                  {cat.name
                    .replace(' & Human Resources', ' & Talent Agency')
                    .replace(' & Household Services', ' Services')
                    .replace(' & Technical Services', ' Support')
                    .replace(' & Business Services', ' & Media Services')}
                </h3>
                <span className="mt-3 inline-flex items-center gap-1 border-b border-[#003580]/60 pb-0.5 text-xs font-bold text-[#003580] group-hover:border-[#009A44] group-hover:text-[#009A44]">
                  Learn More
                  <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. "HOW IT WORKS" HORIZONTAL 4-STEP FLOW */}
      <section className="bg-white pt-4 pb-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center gap-4">
            <span aria-hidden="true" className="h-px w-16 bg-[#003580]/30 sm:w-28" />
            <h2 className="font-display text-2xl font-extrabold text-[#062559] sm:text-[28px]">
              How It Works
            </h2>
            <span aria-hidden="true" className="h-px w-16 bg-[#003580]/30 sm:w-28" />
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: '1',
                title: 'Visit Our Website',
                subtitle: 'Explore our services',
                icon: <Laptop className="h-7 w-7 text-[#003580]" />,
              },
              {
                num: '2',
                title: 'Submit a Request',
                subtitle: 'Tell us what you need',
                icon: <FileText className="h-7 w-7 text-[#003580]" />,
              },
              {
                num: '3',
                title: 'We Connect You',
                subtitle: 'With the right provider',
                icon: <Users className="h-7 w-7 text-[#003580]" />,
              },
              {
                num: '4',
                title: 'Get the Job Done',
                subtitle: 'And enjoy reliable service',
                icon: (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#009A44] text-white">
                    <Check className="h-5 w-5 stroke-[3]" />
                  </span>
                ),
              },
            ].map((step, idx) => (
              <div key={step.num} className="relative flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={onNavigateHowItWorks}
                  className="flex flex-1 items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-left transition-colors hover:border-[#003580]"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#003580] text-xs font-extrabold text-white">
                    {step.num}
                  </span>
                  <div className="shrink-0">{step.icon}</div>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-extrabold text-[#062559]">
                      {step.title}
                    </h3>
                    <p className="text-xs text-slate-600">{step.subtitle}</p>
                  </div>
                </button>
                {idx < 3 && (
                  <ChevronRight className="hidden h-5 w-5 shrink-0 text-[#003580]/50 lg:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. SIGNATURE NAVY TRUST BAR + ANGLED EMERALD ZAMBIA BANNER */}
      <section className="relative overflow-hidden bg-[#002D72] text-white">
        <div className="mx-auto grid max-w-7xl items-stretch lg:grid-cols-12">
          <div className="grid grid-cols-2 gap-y-5 px-4 py-7 sm:grid-cols-3 sm:px-6 lg:col-span-8 lg:grid-cols-5 lg:gap-y-0 lg:px-8">
            {[
              { icon: <Handshake className="h-6 w-6 text-white" />, label: 'Trusted Partners' },
              { icon: <ShieldCheck className="h-6 w-6 text-[#18C262]" />, label: 'Reliable Services' },
              { icon: <Zap className="h-6 w-6 fill-[#F59E0B] text-[#F59E0B]" />, label: 'Fast & Efficient Connections' },
              { icon: <Headphones className="h-6 w-6 text-white" />, label: 'Dedicated Support' },
              { icon: <Star className="h-6 w-6 fill-[#F59E0B] text-[#F59E0B]" />, label: 'Customer Satisfaction' },
            ].map((item, i) => (
              <div
                key={item.label}
                className={`flex items-center gap-2.5 px-3 ${
                  i > 0 ? 'lg:border-l lg:border-white/20' : ''
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="text-xs leading-tight font-bold text-white">{item.label}</span>
              </div>
            ))}
          </div>

          <div className="relative flex items-center justify-center bg-[#009A44] px-8 py-7 text-center lg:col-span-4 lg:-mr-10 lg:-skew-x-12 lg:border-l-4 lg:border-white">
            <div className="lg:skew-x-12">
              <p className="font-display text-2xl leading-tight font-extrabold italic text-white">
                Together
                <span className="block">
                  We Build a Better{' '}
                  <span className="relative inline-block">
                    Zambia
                    <svg
                      className="absolute -bottom-1.5 left-0 w-full"
                      viewBox="0 0 130 12"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M2 8C35 2 90 2 128 7"
                        stroke="#FFFFFF"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FEATURED SERVICES PREVIEW */}
      <section className="border-b border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#003580]">
                Featured Services
              </p>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-[#062559]">
                Popular requests across Zambia
              </h2>
            </div>
            <button
              type="button"
              onClick={onNavigateServices}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#003580] hover:text-[#009A44] whitespace-nowrap shrink-0"
            >
              View all {services.length} services
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredServices.map((srv) => {
              const cat = categories.find((c) => c.id === srv.categoryId);
              return (
                <article
                  key={srv.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all hover:border-[#003580]"
                >
                  <div className="h-48 w-full overflow-hidden bg-slate-100">
                    {cat ? (
                      <CategoryVisual
                        category={{ ...cat, imageUrl: srv.imageUrl || cat.imageUrl }}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-xs font-medium text-[#009A44]">
                        {cat?.name || 'Service'}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold text-[#062559]">
                        {srv.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600">{srv.shortSummary}</p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                      <button
                        type="button"
                        onClick={() => onSelectService(srv.id)}
                        className="text-xs font-bold text-[#003580] hover:underline"
                      >
                        Learn More →
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenRequestModal(srv.categoryId, srv.id)}
                        className="rounded-full bg-[#009A44] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#007a35]"
                      >
                        Request
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. CLIENT FEEDBACK */}
      {reviews.length > 0 && (
        <section className="bg-[#F4F8FD] py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-extrabold text-[#062559]">
                Client Feedback
              </h2>
              {reviews.some((r) => r.isDemo) && (
                <span className="text-xs text-slate-500">
                  Includes demonstration preview feedback
                </span>
              )}
            </div>
            <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {reviews.slice(0, 3).map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">“{rev.comment}”</p>
                  <p className="mt-4 text-xs text-slate-500">
                    {rev.customerName} · {rev.serviceTitle}
                    {rev.isDemo ? ' · Demo data' : ''}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
