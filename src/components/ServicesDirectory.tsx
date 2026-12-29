import { useState, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Search,
  ChevronDown,
  Phone,
} from 'lucide-react';
import type { ServiceCategory, ServiceItem, SiteSettings } from '../shared/types.ts';
import { CategoryVisual, SafeImage } from './BrandMark.tsx';
import { whatsappHref } from '../lib/format.ts';

interface ServicesDirectoryProps {
  categories: ServiceCategory[];
  services: ServiceItem[];
  initialCategoryId?: string | null;
  onSelectService: (serviceId: string) => void;
  onOpenRequestModal: (categoryId: string, serviceId: string) => void;
}

export function ServicesDirectory({
  categories,
  services,
  initialCategoryId = null,
  onSelectService,
  onOpenRequestModal,
}: ServicesDirectoryProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(initialCategoryId || 'all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((s) => {
      if (selectedCategoryId !== 'all' && s.categoryId !== selectedCategoryId) return false;
      if (!q) return true;
      const cat = categories.find((c) => c.id === s.categoryId);
      return (
        s.title.toLowerCase().includes(q) ||
        s.shortSummary.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        (cat?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [categories, services, selectedCategoryId, searchQuery]);

  const activeCategory = categories.find((c) => c.id === selectedCategoryId);

  return (
    <div className="min-h-screen bg-slate-50/50 py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-brand-700">Services Directory</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-brand-900 sm:text-4xl">
            Explore our managed service categories
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Browse all available services across Zambia. Submit a request on any service and Adrisah Solutions will match a vetted provider to your location and schedule.
          </p>
        </div>

        {/* Search & Interactive Category Filter Bar */}
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plumbing, solar, cleaning, ushers..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-brand-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none"
            />
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            Showing {filteredServices.length} of {services.length} services
          </p>
        </div>

        {/* Segmented Category Filter Tabs */}
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setSelectedCategoryId('all')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              selectedCategoryId === 'all'
                ? 'bg-brand-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-brand-700 hover:text-brand-900'
            }`}
          >
            All Categories ({services.length})
          </button>
          {categories.map((cat) => {
            const count = services.filter((s) => s.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategoryId === cat.id
                    ? 'bg-brand-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-brand-700 hover:text-brand-900'
                }`}
              >
                {cat.code}. {cat.name} ({count})
              </button>
            );
          })}
        </div>

        {activeCategory && (
          <div className="mt-6 flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white sm:flex-row">
            <div className="h-44 w-full shrink-0 sm:h-auto sm:w-64">
              <CategoryVisual category={activeCategory} className="h-full w-full object-cover" />
            </div>
            <div className="flex flex-col justify-center p-6">
              <p className="text-xs text-slate-500">Category {activeCategory.code}</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-brand-900">
                {activeCategory.name}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">{activeCategory.description}</p>
            </div>
          </div>
        )}

        {/* Services Grid */}
        {filteredServices.length === 0 ? (
          <div className="mt-10 rounded-xl border border-slate-200 bg-white p-12 text-center">
            <p className="font-display text-lg font-bold text-brand-900">No matching services found</p>
            <p className="mt-1 text-sm text-slate-600">
              Try clearing your search or choosing another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategoryId('all');
              }}
              className="mt-5 rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredServices.map((srv) => {
              const cat = categories.find((c) => c.id === srv.categoryId);
              return (
                <article
                  key={srv.id}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-brand-700"
                >
                  <div>
                    <div className="h-44 w-full overflow-hidden bg-slate-100">
                      <SafeImage
                        src={srv.imageUrl || cat?.imageUrl}
                        alt={srv.title}
                        theme={cat?.visualTheme || 'photo'}
                        fallbackTitle={srv.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-slate-500">
                        {cat?.name || 'Service'} · {srv.locations.length} locations
                      </p>
                      <h3 className="mt-1.5 font-display text-lg font-bold text-brand-900">
                        {srv.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {srv.shortSummary}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => onSelectService(srv.id)}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
                    >
                      Service details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenRequestModal(srv.categoryId, srv.id)}
                      className="rounded-lg bg-emerald-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-brand-700 whitespace-nowrap"
                    >
                      Request
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

interface ServiceDetailPageProps {
  service: ServiceItem;
  category?: ServiceCategory;
  siteSettings: SiteSettings;
  onBack: () => void;
  onOpenRequestModal: (categoryId: string, serviceId: string) => void;
  onNavigateContact: () => void;
}

export function ServiceDetailPage({
  service,
  category,
  siteSettings,
  onBack,
  onOpenRequestModal,
  onNavigateContact,
}: ServiceDetailPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-white py-10 sm:py-14">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Services Directory
        </button>

        <div className="mt-6 grid items-stretch gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold text-emerald-brand-700">
              {category ? `Category ${category.code} · ${category.name}` : 'Managed Service'}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-brand-900 sm:text-4xl">
              {service.title}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-700">{service.description}</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenRequestModal(service.categoryId, service.id)}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-700 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-800"
              >
                Request This Service
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href={whatsappHref(
                  siteSettings.whatsappNumber,
                  `Hello Adrisah Solutions, I have an enquiry about ${service.title}.`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-brand-900 hover:border-emerald-brand-600"
              >
                <Phone className="h-4 w-4 text-emerald-brand-600" />
                Contact Support
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="h-64 w-full overflow-hidden rounded-2xl border border-slate-200 lg:h-full">
              <SafeImage
                src={service.imageUrl || category?.imageUrl}
                alt={service.title}
                theme={category?.visualTheme || 'photo'}
                fallbackTitle={service.title}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-8 border-t border-slate-200 pt-10 md:grid-cols-2">
          <div>
            <h2 className="font-display text-xl font-bold text-brand-900">Service Benefits</h2>
            <ul className="mt-4 space-y-3">
              {service.benefits.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-brand-600" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-brand-900">What to Expect</h2>
            <ol className="mt-4 space-y-3">
              {service.expectations.map((ex, idx) => (
                <li key={ex} className="flex items-start gap-3 text-sm text-slate-700">
                  <span className="font-mono text-xs font-semibold text-brand-700">
                    0{idx + 1}.
                  </span>
                  <span>{ex}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50/70 p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-brand-900">
            <MapPin className="h-4 w-4 text-brand-700" />
            <span>Available Service Locations</span>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {service.locations.join(' · ')}
          </p>
        </div>

        {service.faqs.length > 0 && (
          <div className="mt-12">
            <h2 className="font-display text-xl font-bold text-brand-900">
              Frequently Asked Questions
            </h2>
            <div className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
              {service.faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.question}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left"
                    >
                      <span className="text-sm font-semibold text-brand-900">{faq.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                          isOpen ? 'rotate-180 text-brand-700' : ''
                        }`}
                      />
                    </button>
                    {isOpen && <p className="pb-4 text-sm text-slate-600">{faq.answer}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-xl bg-brand-900 p-8 text-white sm:flex-row sm:items-center">
          <div>
            <h3 className="font-display text-xl font-bold">Need {service.title}?</h3>
            <p className="mt-1 text-sm text-slate-300">
              Submit your brief and receive a unique tracking reference immediately.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onNavigateContact}
              className="rounded-lg border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              Ask a Question
            </button>
            <button
              type="button"
              onClick={() => onOpenRequestModal(service.categoryId, service.id)}
              className="rounded-lg bg-emerald-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-brand-700"
            >
              Request Service
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
