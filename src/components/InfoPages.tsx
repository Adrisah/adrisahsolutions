import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Handshake,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Target,
  Users,
  Check,
  FileText,
  Laptop,
} from 'lucide-react';
import type { SiteSettings } from '../shared/types.ts';
import { apiRequest } from '../lib/api.ts';
import { whatsappHref } from '../lib/format.ts';

const ABOUT_IMAGE = '/src/assets/images/service_recruitment_hr_1798517556923.jpg';
const TECH_IMAGE = '/src/assets/images/service_solar_cctv_1798517556825.jpg';

const ZAMBIA_TOWNS = [
  'Lusaka',
  'Kitwe',
  'Ndola',
  'Livingstone',
  'Kabwe',
  'Chingola',
  'Solwezi',
];

const ALL_FAQS: Array<{ category: 'Customers' | 'Payments & Quotes' | 'Providers'; q: string; a: string }> = [
  {
    category: 'Customers',
    q: 'Do I choose and negotiate with providers myself?',
    a: 'No. Adrisah Solutions manages every connection directly. You submit one request, our team vets availability and suitability, assigns a registered service provider, coordinates quotations, and follows up through completion.',
  },
  {
    category: 'Customers',
    q: 'How do I track the status of my service request?',
    a: 'After submitting a service request, you receive a unique reference number (such as ADR-000001). Sign in to your Customer Dashboard to see live status updates, quotations, and assigned provider details once released.',
  },
  {
    category: 'Customers',
    q: 'Which towns in Zambia do you cover?',
    a: 'Our growing network serves Lusaka, Kitwe, Ndola, Livingstone, Kabwe, Chingola, and Solwezi, depending on service category availability.',
  },
  {
    category: 'Customers',
    q: 'Can I upload photos when describing my job?',
    a: 'Yes. You can attach up to 3 JPG, PNG, WebP images or PDF reference documents (up to 5 MB each) when submitting a service request.',
  },
  {
    category: 'Payments & Quotes',
    q: 'How much do services cost?',
    a: 'Each job depends on scope, location, materials, and timing. After reviewing your request, Adrisah Solutions issues or confirms a clear quotation before work begins.',
  },
  {
    category: 'Payments & Quotes',
    q: 'How do customer payments and provider commissions work?',
    a: 'Once terms are agreed, customers may pay assigned providers directly. Registered providers then remit the agreed commission to Adrisah Solutions via Mobile Money, Bank Transfer, Cash, or other approved methods. An administrator manually verifies receipt before marking any commission as paid.',
  },
  {
    category: 'Providers',
    q: 'How can a skilled professional or company join as a provider?',
    a: 'Open the Become a Provider page to submit your business details, service categories, coverage areas, qualifications, and NRC or PACRA registration information. New accounts remain Pending Approval until reviewed by our team.',
  },
  {
    category: 'Providers',
    q: 'Do providers automatically see all customer enquiries?',
    a: 'No. To protect customer privacy and uphold quality control, providers only see customer requests specifically assigned to them by an Adrisah Solutions administrator.',
  },
];

export function AboutPage({
  siteSettings,
  onOpenRequestModal,
  onNavigateProviders,
  onNavigateServices,
}: {
  siteSettings: SiteSettings;
  onOpenRequestModal: () => void;
  onNavigateProviders: () => void;
  onNavigateServices: () => void;
}) {
  return (
    <div className="min-h-screen bg-white">
      {/* Page Banner */}
      <section className="relative overflow-hidden bg-[#002D72] py-14 text-white sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-300">
            About Adrisah Solutions
          </p>
          <h1 className="mt-2 max-w-3xl font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Your One-Stop Solutions Partner Across Zambia
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-200">
            Innovative Solutions... Better Tomorrow. We bridge the gap between people who need dependable services and vetted independent professionals ready to deliver.
          </p>
        </div>
      </section>

      {/* Story & Image */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-18">
        <div className="space-y-4 lg:col-span-6">
          <h2 className="font-display text-2xl font-extrabold text-[#062559] sm:text-3xl">
            Built around trust, coordination, and accountability
          </h2>
          <p className="text-base leading-relaxed text-slate-700">
            {siteSettings.companyIntro}
          </p>
          <p className="text-base leading-relaxed text-slate-600">
            Instead of browsing unverified listings or negotiating blindly, customers submit one structured request to Adrisah Solutions. Our coordination desk reviews every brief, verifies provider readiness, oversees assignments, and stays involved until the job is confirmed complete.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenRequestModal}
              className="inline-flex items-center gap-2 rounded-full bg-[#003580] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#00265c]"
            >
              Request a Service
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onNavigateServices}
              className="rounded-full border-2 border-[#009A44] px-6 py-2 text-sm font-bold text-[#003580] hover:bg-[#ebf9f0]"
            >
              Explore Services
            </button>
          </div>
        </div>
        <div className="lg:col-span-6">
          <img
            src={ABOUT_IMAGE}
            alt="Adrisah Solutions team collaborating with professionals"
            referrerPolicy="no-referrer"
            className="h-72 w-full rounded-2xl border border-slate-200 object-cover shadow-md sm:h-96"
          />
        </div>
      </section>

      {/* Mission, Vision, Promise */}
      <section className="border-y border-slate-200 bg-[#F4F8FD] py-14">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <Target className="h-7 w-7 text-[#003580]" />
            <h3 className="mt-3 font-display text-lg font-bold text-[#062559]">Our Mission</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {siteSettings.missionStatement}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <ShieldCheck className="h-7 w-7 text-[#009A44]" />
            <h3 className="mt-3 font-display text-lg font-bold text-[#062559]">Our Standard</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Every service provider submits qualifications and NRC or PACRA details and requires manual approval by Adrisah administration before receiving assignments.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <Handshake className="h-7 w-7 text-[#003580]" />
            <h3 className="mt-3 font-display text-lg font-bold text-[#062559]">Our Intermediary Model</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              We source customers, coordinate enquiries, manage assignments, confirm job completion, and maintain fair, transparent commission agreements with providers.
            </p>
          </div>
        </div>
      </section>

      {/* Values & Coverage */}
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-6">
          <h2 className="font-display text-2xl font-extrabold text-[#062559]">Core Values</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {[
              { title: 'Professionalism', desc: 'Respectful, structured communication on every request.' },
              { title: 'Reliability', desc: 'Vetted providers matched for real availability and competence.' },
              { title: 'Transparency', desc: 'Clear reference numbers, quotations, and auditable commissions.' },
              { title: 'Efficiency', desc: 'One central desk connecting homes and businesses fast.' },
            ].map((val) => (
              <div key={val.title} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#009A44]" />
                <div>
                  <p className="font-display text-sm font-bold text-[#062559]">{val.title}</p>
                  <p className="text-xs leading-relaxed text-slate-600">{val.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <p className="flex items-center gap-2 text-sm font-bold text-[#062559]">
              <MapPin className="h-4 w-4 text-[#003580]" />
              Areas We Serve Across Zambia
            </p>
            <p className="mt-2 text-sm text-slate-600">{ZAMBIA_TOWNS.join(' · ')}</p>
          </div>
        </div>
        <div className="lg:col-span-6">
          <img
            src={TECH_IMAGE}
            alt="Skilled solar and CCTV specialist working in Zambia"
            referrerPolicy="no-referrer"
            className="h-72 w-full rounded-2xl border border-slate-200 object-cover shadow-md sm:h-full sm:min-h-[300px]"
          />
        </div>
      </section>

      {/* Bottom Partner Strip */}
      <section className="bg-[#009A44] py-12 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <h2 className="font-display text-2xl font-extrabold">
              Ready to partner with Adrisah Solutions?
            </h2>
            <p className="mt-1 text-sm text-emerald-50">
              Join our approved network of skilled Zambian service providers.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateProviders}
            className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#003580] hover:bg-slate-100 whitespace-nowrap"
          >
            Become a Service Provider
          </button>
        </div>
      </section>
    </div>
  );
}

export function HowItWorksPage({
  onOpenRequestModal,
  onNavigateProviders,
  onNavigateFaq,
}: {
  onOpenRequestModal: () => void;
  onNavigateProviders: () => void;
  onNavigateFaq: () => void;
}) {
  const fullSteps = [
    { num: '01', title: 'Explore Available Services', desc: 'Browse our 7 managed service categories and detailed service pages without needing an account.' },
    { num: '02', title: 'Submit a Service Request', desc: 'Provide your location, preferred date and time, brief work description, and optional reference photos.' },
    { num: '03', title: 'Receive Reference Number', desc: 'Your enquiry is saved instantly with a unique tracking code (e.g., ADR-000001) set to NEW REQUEST.' },
    { num: '04', title: 'Admin Team Review', desc: 'Our coordination desk reviews scope, checks requirements, and confirms details with you.' },
    { num: '05', title: 'Vetted Provider Matching', desc: 'Adrisah selects and contacts a suitable approved service provider covering your town and category.' },
    { num: '06', title: 'Formal Assignment & Quote', desc: 'We record any agreed quotation in your dashboard and assign the provider—releasing contact info when confirmed.' },
    { num: '07', title: 'Service Delivery', desc: 'The independent service provider arrives as scheduled and delivers the requested work professionally.' },
    { num: '08', title: 'Completion Confirmation', desc: 'Adrisah confirms job completion and invites you to leave feedback inside your Customer Dashboard.' },
    { num: '09', title: 'Commission Settlement', desc: 'Where customers pay providers directly, the provider remits the agreed commission manually verified by an admin.' },
  ];

  return (
    <div className="min-h-screen bg-white">
      <section className="bg-[#002D72] py-14 text-white sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-300">
            Our Operating Model
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            How Adrisah Solutions Works
          </h1>
          <p className="mt-3 max-w-2xl text-base text-slate-200">
            We manage the full journey between customers and independent service providers—so every booking stays organized, accountable, and easy to track.
          </p>
        </div>
      </section>

      {/* 4-Step Visual Summary */}
      <section className="border-b border-slate-200 bg-[#F4F8FD] py-12">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { num: '1', icon: <Laptop className="h-7 w-7 text-[#003580]" />, title: 'Visit Our Website', desc: 'Explore services across 7 categories.' },
            { num: '2', icon: <FileText className="h-7 w-7 text-[#003580]" />, title: 'Submit a Request', desc: 'Tell us what you need, where & when.' },
            { num: '3', icon: <Users className="h-7 w-7 text-[#003580]" />, title: 'We Connect You', desc: 'Matched with an approved provider.' },
            { num: '4', icon: <Check className="h-7 w-7 text-[#009A44]" />, title: 'Get the Job Done', desc: 'Verified completion & feedback.' },
          ].map((s) => (
            <div key={s.num} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#003580] text-xs font-extrabold text-white">
                  {s.num}
                </span>
                {s.icon}
              </div>
              <h2 className="mt-3 font-display text-base font-bold text-[#062559]">{s.title}</h2>
              <p className="mt-1 text-xs text-slate-600">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Full 9-Step Intermediary Workflow */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-extrabold text-[#062559] sm:text-3xl">
          The 9-Step Managed Service Workflow
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Adrisah Solutions is not an open classifieds board. We oversee customer requests and provider assignments directly to uphold quality and trust.
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {fullSteps.map((step) => (
            <div key={step.num} className="rounded-2xl border border-slate-200 bg-white p-6">
              <span className="font-mono text-xs font-bold text-[#009A44]">Step {step.num}</span>
              <h3 className="mt-1.5 font-display text-lg font-bold text-[#062559]">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
            </div>
          ))}
        </div>

        {/* Example Commission Breakdown */}
        <div className="mt-12 rounded-2xl border border-emerald-200 bg-[#ebf9f0] p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wide text-[#007a35]">
            Transparent Commission Example
          </p>
          <h3 className="mt-1 font-display text-xl font-bold text-[#062559]">
            How manual commission settlement works
          </h3>
          <p className="mt-2 max-w-3xl text-sm text-slate-700">
            Customers may pay assigned providers directly. Providers then remit Adrisah Solutions’ agreed percentage or fixed commission via Mobile Money, Bank Transfer, or Cash. Administrators verify every receipt manually before marking it Paid.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-emerald-200 bg-white p-4">
              <p className="text-xs text-slate-500">Agreed Customer Service Value</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#062559] tabular-nums">K2,000</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-white p-4">
              <p className="text-xs text-slate-500">Adrisah Commission (e.g. 10%)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#003580] tabular-nums">K200</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-white p-4">
              <p className="text-xs text-slate-500">Provider Share</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#009A44] tabular-nums">K1,800</p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onOpenRequestModal}
            className="inline-flex items-center gap-2 rounded-full bg-[#003580] px-6 py-3 text-sm font-bold text-white hover:bg-[#00265c]"
          >
            Request a Service
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onNavigateProviders}
            className="rounded-full border-2 border-[#009A44] px-6 py-2.5 text-sm font-bold text-[#003580] hover:bg-[#ebf9f0]"
          >
            Become a Service Provider
          </button>
          <button
            type="button"
            onClick={onNavigateFaq}
            className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Read FAQs
          </button>
        </div>
      </section>
    </div>
  );
}

export function ContactPage({
  siteSettings,
  onNavigateFaq,
}: {
  siteSettings: SiteSettings;
  onNavigateFaq: () => void;
}) {
  const [form, setForm] = useState({ name: '', phone: '', email: '', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await apiRequest('/api/public/contact', { method: 'POST', body: JSON.stringify(form) });
      setSent(true);
      setForm({ name: '', phone: '', email: '', subject: '', message: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send enquiry.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F8FD]">
      <section className="bg-[#002D72] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-300">
            Contact &amp; Support
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">
            Get in Touch With Our Team
          </h1>
          <p className="mt-3 max-w-2xl text-base text-slate-200">
            Questions about a service, provider application, or active reference number? Our coordination desk is ready to assist.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#062559]">Official Contacts</h2>
            <div className="flex items-start gap-3 text-sm">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#003580]" />
              <div>
                <p className="font-bold text-[#062559]">Phone Lines</p>
                <p className="text-slate-600 tabular-nums">{siteSettings.contactPhones.join(' | ')}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#003580]" />
              <div>
                <p className="font-bold text-[#062559]">Email Address</p>
                <p className="text-slate-600">{siteSettings.contactEmail}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#003580]" />
              <div>
                <p className="font-bold text-[#062559]">Location</p>
                <p className="text-slate-600">{siteSettings.officeAddress}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#003580]" />
              <div>
                <p className="font-bold text-[#062559]">Business Hours</p>
                <p className="text-slate-600">{siteSettings.businessHours}</p>
              </div>
            </div>
            <div className="pt-2 flex flex-wrap gap-2.5">
              <a
                href={whatsappHref(
                  siteSettings.whatsappNumber,
                  'Hello Adrisah Solutions, I would like assistance with a service enquiry.'
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#009A44] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#007a35]"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
              <button
                type="button"
                onClick={onNavigateFaq}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-[#062559] hover:bg-slate-50"
              >
                View FAQs
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-sm font-bold text-[#062559]">Towns Covered</p>
            <p className="mt-1.5 text-sm text-slate-600">{ZAMBIA_TOWNS.join(' · ')}</p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#062559]">Send Us a Message</h2>
            {sent ? (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-[#ebf9f0] p-6">
                <CheckCircle2 className="h-6 w-6 text-[#009A44]" />
                <p className="mt-2 font-bold text-[#062559]">Thank you for contacting Adrisah Solutions.</p>
                <p className="mt-1 text-sm text-slate-600">
                  Your message has been received and our team will respond using your phone or email.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-4 text-sm font-bold text-[#003580] hover:underline"
                >
                  Send another enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-4">
                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {error}
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-[#062559]">Full Name</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#003580] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#062559]">Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="095..."
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#003580] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-[#062559]">Email Address</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#003580] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#062559]">Subject</label>
                    <input
                      type="text"
                      required
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#003580] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#062559]">Message</label>
                  <textarea
                    required
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#003580] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-[#003580] px-7 py-3 text-sm font-bold text-white hover:bg-[#00265c] disabled:opacity-60"
                >
                  {busy ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function FaqPage({
  onOpenRequestModal,
  onNavigateContact,
}: {
  onOpenRequestModal: () => void;
  onNavigateContact: () => void;
}) {
  const [catFilter, setCatFilter] = useState<'All' | 'Customers' | 'Payments & Quotes' | 'Providers'>('All');
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const items = ALL_FAQS.filter((f) => catFilter === 'All' || f.category === catFilter);

  return (
    <div className="min-h-screen bg-white">
      <section className="bg-[#002D72] py-14 text-white">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-300">Help Centre</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 text-base text-slate-200">
            Clear answers about requesting services, payments, commissions, and joining as a provider.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap justify-center gap-2">
          {(['All', 'Customers', 'Payments & Quotes', 'Providers'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCatFilter(cat);
                setOpenIdx(0);
              }}
              className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                catFilter === cat
                  ? 'bg-[#009A44] text-white'
                  : 'border border-slate-200 bg-white text-[#062559] hover:border-[#003580]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
          {items.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#009A44]">{item.category}</p>
                    <p className="mt-0.5 font-display text-base font-bold text-[#062559]">
                      {item.q}
                    </p>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#003580] transition-transform ${
                      isOpen ? 'rotate-180 text-[#009A44]' : ''
                    }`}
                  />
                </button>
                {isOpen && <p className="pb-5 text-sm leading-relaxed text-slate-600">{item.a}</p>}
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl bg-[#F4F8FD] p-6 sm:flex-row">
          <p className="text-sm font-medium text-[#062559]">
            Still have a question? Our team is ready to help.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onNavigateContact}
              className="rounded-full border-2 border-[#003580] px-5 py-2 text-xs font-bold text-[#003580] hover:bg-white"
            >
              Contact Support
            </button>
            <button
              type="button"
              onClick={onOpenRequestModal}
              className="rounded-full bg-[#009A44] px-5 py-2 text-xs font-bold text-white hover:bg-[#007a35]"
            >
              Request a Service
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
