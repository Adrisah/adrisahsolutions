import { useEffect, useRef, useState, type FormEvent, type ChangeEvent } from 'react';
import {
  X,
  CheckCircle2,
  Upload,
  ArrowRight,
  Trash2,
  MessageCircle,
  Mail,
} from 'lucide-react';
import type {
  EnrichedServiceRequest,
  PublicUser,
  ServiceCategory,
  ServiceItem,
} from '../shared/types.ts';
import { apiRequest, setAuthToken } from '../lib/api.ts';
import { readFileAsUploadPayload, whatsappHref } from '../lib/format.ts';

const REQUEST_WHATSAPP_NUMBER = '+260952683929';
const REQUEST_WHATSAPP_DISPLAY = '+260 952 683 929';
const REQUEST_EMAIL = 'adrisahsolutions@gmail.com';

interface RequestServiceModalProps {
  isOpen: boolean;
  categories: ServiceCategory[];
  services: ServiceItem[];
  initialCategoryId?: string;
  initialServiceId?: string;
  user: PublicUser | null;
  onAuthSuccess: (user: PublicUser) => void;
  onClose: () => void;
  onRequestCreated: (request: EnrichedServiceRequest) => void;
}

export function RequestServiceModal({
  isOpen,
  categories,
  services,
  initialCategoryId,
  initialServiceId,
  user,
  onAuthSuccess,
  onClose,
  onRequestCreated,
}: RequestServiceModalProps) {
  const defaultCat = initialCategoryId || categories[0]?.id || '';
  const defaultSrv =
    initialServiceId || services.find((s) => s.categoryId === defaultCat)?.id || '';

  const [categoryId, setCategoryId] = useState(defaultCat);
  const [serviceId, setServiceId] = useState(defaultSrv);
  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [location, setLocation] = useState('Lusaka');
  const [preferredDate, setPreferredDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [preferredTime, setPreferredTime] = useState('09:00');
  const [description, setDescription] = useState('');
  const [attachments, setAttachments] = useState<
    Array<{ originalName: string; mimeType: string; base64Data: string }>
  >([]);

  // Inline quick auth when guest tries to submit
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [createdReq, setCreatedReq] = useState<EnrichedServiceRequest | null>(null);
  const [showContactChoice, setShowContactChoice] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false);
  const [chosenChannel, setChosenChannel] = useState<'whatsapp' | 'email' | null>(null);
  const channelTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (channelTimerRef.current !== null) {
        window.clearTimeout(channelTimerRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const categoryServices = services.filter((s) => s.categoryId === categoryId);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (attachments.length + files.length > 3) {
      setError('You can attach up to 3 files per request.');
      return;
    }
    setError('');
    try {
      const payloads = await Promise.all(files.map(readFileAsUploadPayload));
      setAttachments((prev) => [...prev, ...payloads]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File upload error.');
    }
    e.target.value = '';
  }

  async function handleQuickAuth(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (authTab === 'login') {
        const res = await apiRequest<{ token: string; user: PublicUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setAuthToken(res.token);
        onAuthSuccess(res.user);
        setCustomerName(res.user.fullName);
        setPhone(res.user.phone);
        setEmail(res.user.email);
      } else {
        const res = await apiRequest<{ token: string; user: PublicUser }>(
          '/api/auth/register/customer',
          {
            method: 'POST',
            body: JSON.stringify({
              fullName: customerName,
              phone,
              email,
              password,
              confirmPassword,
              defaultLocation: location,
            }),
          }
        );
        setAuthToken(res.token);
        onAuthSuccess(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  function buildRequestMessage(referenceNumber?: string): string {
    const selectedCategory = categories.find((c) => c.id === categoryId)?.name;
    const selectedService = services.find((s) => s.id === serviceId)?.title;
    const lines = [
      'Hello Adrisah Solutions, I would like to submit a service request.',
      referenceNumber ? `Reference: ${referenceNumber}` : '',
      selectedCategory ? `Category: ${selectedCategory}` : '',
      selectedService ? `Service: ${selectedService}` : '',
      customerName ? `Name: ${customerName}` : '',
      phone ? `Phone: ${phone}` : '',
      email ? `Email: ${email}` : '',
      location ? `Location: ${location}` : '',
      preferredDate ? `Preferred Date: ${preferredDate} at ${preferredTime}` : '',
      description ? `Details: ${description}` : '',
    ].filter(Boolean);
    return lines.join('\n');
  }

  function buildMailtoUrl(referenceNumber?: string): string {
    const selectedService = services.find((s) => s.id === serviceId)?.title || 'Service';
    const subject = referenceNumber
      ? `Service Request ${referenceNumber} - ${selectedService}`
      : `Service Request - ${selectedService}`;
    const body = buildRequestMessage(referenceNumber);
    return `mailto:${REQUEST_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function buildWhatsAppUrl(referenceNumber?: string): string {
    return whatsappHref(REQUEST_WHATSAPP_NUMBER, buildRequestMessage(referenceNumber));
  }

  async function submitRequestToBackend() {
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest<{ request: EnrichedServiceRequest }>('/api/requests', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          phone,
          email,
          categoryId,
          serviceId,
          location,
          preferredDate,
          preferredTime,
          description,
          attachments,
        }),
      });
      setCreatedReq(res.request);
      onRequestCreated(res.request);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit request.');
    } finally {
      setBusy(false);
    }
  }

  function handleSubmitRequest(e: FormEvent) {
    e.preventDefault();
    setError('');
    setPendingSubmit(true);
    setShowContactChoice(true);
  }

  function handleChannelSelect(channel: 'whatsapp' | 'email') {
    setChosenChannel(channel);
    const shouldPersist = pendingSubmit && Boolean(user) && user?.role !== 'provider';
    if (channelTimerRef.current !== null) {
      window.clearTimeout(channelTimerRef.current);
    }
    // Delay unmounting the clicked <a> briefly so the browser reliably launches WhatsApp/Email
    channelTimerRef.current = window.setTimeout(() => {
      channelTimerRef.current = null;
      setShowContactChoice(false);
      setPendingSubmit(false);
      if (shouldPersist) {
        void submitRequestToBackend();
      }
    }, 150);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-brand-900">
              {createdReq ? 'Request Submitted' : 'Request a Service'}
            </h2>
            <p className="text-xs text-slate-500">
              Adrisah Solutions reviews every request and assigns a vetted provider.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close request form"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {createdReq ? (
            <div className="py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-brand-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <p className="mt-4 text-xs font-semibold text-emerald-brand-700">
                NEW REQUEST RECEIVED
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-brand-900 tabular-nums">
                {createdReq.referenceNumber}
              </p>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600">
                Thank you for choosing Adrisah Solutions. Your request has been received successfully. Our team will review your enquiry and contact you shortly.
              </p>
              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm">
                <p className="text-slate-600">
                  <strong className="text-brand-900">Service:</strong> {createdReq.serviceTitle}
                </p>
                <p className="mt-1 text-slate-600">
                  <strong className="text-brand-900">Location:</strong> {createdReq.location}
                </p>
                <p className="mt-1 text-slate-600">
                  <strong className="text-brand-900">Preferred Slot:</strong>{' '}
                  {createdReq.preferredDate} at {createdReq.preferredTime}
                </p>
                {chosenChannel && (
                  <p className="mt-1 text-slate-600">
                    <strong className="text-brand-900">Preferred Contact:</strong>{' '}
                    {chosenChannel === 'whatsapp'
                      ? `WhatsApp (${REQUEST_WHATSAPP_DISPLAY})`
                      : `Email (${REQUEST_EMAIL})`}
                  </p>
                )}
              </div>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <a
                  href={buildWhatsAppUrl(createdReq.referenceNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#009A44] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#007a35]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp
                </a>
                <a
                  href={buildMailtoUrl(createdReq.referenceNumber)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#003580] bg-white px-4 py-2.5 text-sm font-semibold text-[#003580] hover:bg-[#f0f5fc]"
                >
                  <Mail className="h-4 w-4" />
                  {REQUEST_EMAIL}
                </a>
              </div>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
                >
                  Track in Dashboard
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : !user ? (
            <div>
              <div className="mb-5 rounded-xl border border-[#009A44]/30 bg-[#f0fbf4] p-4">
                <p className="text-sm font-semibold text-[#062559]">
                  Want to submit your request right away?
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Choose whether to chat on WhatsApp ({REQUEST_WHATSAPP_DISPLAY}) or email{' '}
                  <a
                    href={buildMailtoUrl()}
                    className="font-semibold text-[#003580] underline hover:text-[#009A44]"
                  >
                    {REQUEST_EMAIL}
                  </a>
                  .
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPendingSubmit(false);
                    setShowContactChoice(true);
                  }}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#009A44] px-4 py-2 text-xs font-bold text-white hover:bg-[#007a35]"
                >
                  Submit via WhatsApp or Email
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <p className="text-sm text-slate-600">
                To track your unique reference number, quotations, and assigned provider updates, please sign in or create a customer account first.
              </p>
              <div className="mt-4 flex gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setError('');
                  }}
                  className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                    authTab === 'register'
                      ? 'bg-white text-brand-900 shadow-xs'
                      : 'text-slate-600 hover:text-brand-900'
                  }`}
                >
                  Create Customer Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setError('');
                  }}
                  className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                    authTab === 'login'
                      ? 'bg-white text-brand-900 shadow-xs'
                      : 'text-slate-600 hover:text-brand-900'
                  }`}
                >
                  Existing Account Login
                </button>
              </div>

              <form onSubmit={handleQuickAuth} className="mt-5 space-y-4">
                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {error}
                  </div>
                )}
                {authTab === 'register' && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-brand-900">Full Name</label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-900">Phone Number</label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+260 97 ..."
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                      />
                    </div>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-brand-900">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-brand-900">Password</label>
                    <input
                      type="password"
                      required
                      minLength={authTab === 'register' ? 8 : 1}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                    />
                  </div>
                  {authTab === 'register' && (
                    <div>
                      <label className="block text-sm font-medium text-brand-900">
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                >
                  {busy
                    ? 'Please wait...'
                    : authTab === 'register'
                    ? 'Create Account & Continue'
                    : 'Sign In & Continue'}
                </button>
              </form>
            </div>
          ) : user.role === 'provider' ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              You are signed in with a Service Provider account. To submit a customer service request, please sign out and log in with a Customer account.
            </div>
          ) : (
            <form onSubmit={handleSubmitRequest} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-brand-900">Customer Name</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-900">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-brand-900">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-900">
                    Location / Town
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Lusaka — Kabulonga"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-brand-900">
                    Service Category
                  </label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => {
                      const nextCat = e.target.value;
                      setCategoryId(nextCat);
                      const first = services.find((s) => s.categoryId === nextCat);
                      setServiceId(first?.id || '');
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.code}. {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-900">
                    Specific Service
                  </label>
                  <select
                    required
                    value={serviceId}
                    onChange={(e) => setServiceId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                  >
                    {categoryServices.map((srv) => (
                      <option key={srv.id} value={srv.id}>
                        {srv.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-brand-900">Preferred Date</label>
                  <input
                    type="date"
                    required
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-900">Preferred Time</label>
                  <input
                    type="time"
                    required
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-brand-900">
                  Description of Work Required
                </label>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share scope details, property type, equipment count, or special requirements..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-brand-900">
                  Optional Attachments (JPG, PNG, WebP, PDF · max 5 MB each, up to 3)
                </label>
                <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-600 hover:border-brand-700">
                  <Upload className="h-4 w-4 text-brand-700" />
                  <span>Select images or reference document</span>
                  <input
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {attachments.length > 0 && (
                  <ul className="mt-2 space-y-1.5">
                    {attachments.map((att, idx) => (
                      <li
                        key={`${att.originalName}-${idx}`}
                        className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700"
                      >
                        <span className="truncate">{att.originalName}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setAttachments((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove attachment"
                          className="ml-2 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-600">
                  Direct email:{' '}
                  <a
                    href={buildMailtoUrl()}
                    className="font-semibold text-[#003580] underline hover:text-[#009A44]"
                  >
                    {REQUEST_EMAIL}
                  </a>
                </p>
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-lg bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                  >
                    {busy ? 'Submitting...' : 'Submit Service Request'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Contact Channel Choice Pop-up: WhatsApp (+260950105569) vs Email (adrisahsolutions@gmail.com) */}
      {showContactChoice && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
          onClick={(e) => {
            e.stopPropagation();
            setShowContactChoice(false);
            setPendingSubmit(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-choice-title"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="contact-choice-title"
                  className="font-display text-lg font-bold text-[#062559]"
                >
                  How would you like to send your request?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Choose whether to chat with Adrisah Solutions on WhatsApp or send your request via email.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close choice popup"
                onClick={() => {
                  setShowContactChoice(false);
                  setPendingSubmit(false);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleChannelSelect('whatsapp')}
                className="flex items-center gap-3.5 rounded-xl bg-[#009A44] px-4 py-3.5 text-white shadow-sm transition-colors hover:bg-[#007a35]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block text-sm font-bold">Chat on WhatsApp</span>
                  <span className="block text-xs text-white/90">{REQUEST_WHATSAPP_DISPLAY}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </a>

              <a
                href={buildMailtoUrl()}
                onClick={() => handleChannelSelect('email')}
                className="flex items-center gap-3.5 rounded-xl bg-[#003580] px-4 py-3.5 text-white shadow-sm transition-colors hover:bg-[#00265c]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <Mail className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block text-sm font-bold">Send via Email</span>
                  <span className="block truncate text-xs text-white/90">{REQUEST_EMAIL}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </a>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
              <button
                type="button"
                onClick={() => {
                  setShowContactChoice(false);
                  setPendingSubmit(false);
                }}
                className="text-xs font-semibold text-slate-600 hover:text-[#062559]"
              >
                Back to form
              </button>
              {pendingSubmit && user && user.role !== 'provider' && (
                <button
                  type="button"
                  onClick={() => {
                    setShowContactChoice(false);
                    setPendingSubmit(false);
                    void submitRequestToBackend();
                  }}
                  className="text-xs font-semibold text-[#003580] hover:underline"
                >
                  Save to dashboard only
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
