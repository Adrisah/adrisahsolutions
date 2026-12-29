import { useEffect, useState, type FormEvent, type ChangeEvent } from 'react';
import { ShieldCheck, Upload, Trash2, CheckCircle2 } from 'lucide-react';
import type { PublicUser, ServiceCategory } from '../shared/types.ts';
import { apiRequest, setAuthToken } from '../lib/api.ts';
import { readFileAsUploadPayload } from '../lib/format.ts';

interface AuthSuccessProps {
  onSuccess: (user: PublicUser) => void;
  onSwitchView: (
    view: 'login' | 'register-customer' | 'register-provider' | 'admin-login'
  ) => void;
}

export function LoginView({ onSuccess, onSwitchView }: AuthSuccessProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: PublicUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[80vh] bg-slate-50/70 px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8">
        <p className="text-xs font-semibold text-brand-700">Account Access</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-brand-900">
          Sign in to Adrisah Solutions
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Access your Customer, Service Provider, or Administrator portal.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-brand-900">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-brand-900">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-brand-700 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            {busy ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 space-y-2 border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
          <p>
            New customer?{' '}
            <button
              type="button"
              onClick={() => onSwitchView('register-customer')}
              className="font-semibold text-brand-700 hover:underline"
            >
              Create an account
            </button>
          </p>
          <p>
            Service professional?{' '}
            <button
              type="button"
              onClick={() => onSwitchView('register-provider')}
              className="font-semibold text-emerald-brand-700 hover:underline"
            >
              Apply as a provider
            </button>
          </p>
          <p className="pt-1">
            <button
              type="button"
              onClick={() => onSwitchView('admin-login')}
              className="text-xs font-medium text-slate-500 hover:text-brand-900 hover:underline"
            >
              Administrator Console Access
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterCustomerView({ onSuccess, onSwitchView }: AuthSuccessProps) {
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    defaultLocation: 'Lusaka',
    password: '',
    confirmPassword: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: PublicUser }>(
        '/api/auth/register/customer',
        {
          method: 'POST',
          body: JSON.stringify(form),
        }
      );
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[80vh] bg-slate-50/70 px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8">
        <p className="text-xs font-semibold text-brand-700">Customer Account</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-brand-900">
          Create your customer account
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Submit service requests, track reference numbers, review quotations, and receive provider assignment updates.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-brand-900">Full Name</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-brand-900">Phone Number</label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+260 97 ..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-900">Town / City</label>
              <input
                type="text"
                value={form.defaultLocation}
                onChange={(e) => setForm({ ...form, defaultLocation: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-brand-900">Email Address</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-brand-900">Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-900">Confirm Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-brand-700 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            {busy ? 'Creating account...' : 'Register Customer Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{' '}
          <button
            type="button"
            onClick={() => onSwitchView('login')}
            className="font-semibold text-brand-700 hover:underline"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}

export function RegisterProviderView({
  categories,
  onSuccess,
  onSwitchView,
}: AuthSuccessProps & { categories: ServiceCategory[] }) {
  const [businessName, setBusinessName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [businessType, setBusinessType] = useState('Sole Proprietorship');
  const [selectedCats, setSelectedCats] = useState<string[]>([categories[0]?.id || '']);
  const [servicesText, setServicesText] = useState('');
  const [location, setLocation] = useState('Lusaka');
  const [coverageText, setCoverageText] = useState('Lusaka');
  const [description, setDescription] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [nrcOrRegNumber, setNrcOrRegNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [documents, setDocuments] = useState<
    Array<{ originalName: string; mimeType: string; base64Data: string }>
  >([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function toggleCat(id: string) {
    setSelectedCats((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleDocs(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (documents.length + files.length > 4) {
      setError('Up to 4 supporting documents are permitted.');
      return;
    }
    try {
      const payloads = await Promise.all(files.map(readFileAsUploadPayload));
      setDocuments((prev) => [...prev, ...payloads]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not attach document.');
    }
    e.target.value = '';
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: PublicUser }>(
        '/api/auth/register/provider',
        {
          method: 'POST',
          body: JSON.stringify({
            businessName,
            contactPerson,
            phone,
            email,
            password,
            confirmPassword,
            businessType,
            serviceCategoryIds: selectedCats.filter(Boolean),
            servicesOffered: servicesText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            location,
            coverageAreas: coverageText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            description,
            qualifications,
            nrcOrRegNumber,
            documents,
          }),
        }
      );
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Provider application failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50/70 px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-brand-700">
          <ShieldCheck className="h-4 w-4" />
          <span>Service Provider Registration</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-brand-900">
          Become a Registered Provider
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Apply to join the Adrisah Solutions partner network. New applications start in{' '}
          <strong className="text-brand-900">Pending Approval</strong> status until manually reviewed by our administration team. Approved providers only receive jobs explicitly assigned by Adrisah.
        </p>

        <form onSubmit={submit} className="mt-8 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-brand-900">
                Business / Provider Name
              </label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-900">
                Contact Person Full Name
              </label>
              <input
                type="text"
                required
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-brand-900">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+260 97 ..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-900">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-900">Business Type</label>
              <select
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              >
                <option>Individual Specialist</option>
                <option>Sole Proprietorship</option>
                <option>Partnership</option>
                <option>Limited Company</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-900">
              Service Categories (Select all that apply)
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {categories.map((cat) => {
                const checked = selectedCats.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCat(cat.id)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                      checked
                        ? 'border-brand-700 bg-brand-50 text-brand-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        checked ? 'text-brand-700' : 'text-slate-300'
                      }`}
                    />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-brand-900">
                Specific Services Offered (comma-separated)
              </label>
              <input
                type="text"
                required
                value={servicesText}
                onChange={(e) => setServicesText(e.target.value)}
                placeholder="e.g., Plumbing, Geyser Repair, Pipe Fitting"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-900">
                NRC or PACRA / Business Reg Number
              </label>
              <input
                type="text"
                required
                value={nrcOrRegNumber}
                onChange={(e) => setNrcOrRegNumber(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-brand-900">Primary Location</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-900">
                Service Coverage Areas (comma-separated)
              </label>
              <input
                type="text"
                required
                value={coverageText}
                onChange={(e) => setCoverageText(e.target.value)}
                placeholder="Lusaka, Kafue, Chongwe"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-900">
              Qualifications / Experience
            </label>
            <input
              type="text"
              value={qualifications}
              onChange={(e) => setQualifications(e.target.value)}
              placeholder="e.g., TEVETA Level 2 Electrician · 6 years experience"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-900">
              Business Description
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize your team, equipment, reliability standards, and past experience..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-900">
              Supporting Documents (NRC, PACRA, Certificates — PDF/JPG/PNG, max 5 MB)
            </label>
            <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-600 hover:border-emerald-brand-600">
              <Upload className="h-4 w-4 text-emerald-brand-600" />
              <span>Attach supporting documents</span>
              <input
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={handleDocs}
                className="hidden"
              />
            </label>
            {documents.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {documents.map((doc, idx) => (
                  <li
                    key={`${doc.originalName}-${idx}`}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  >
                    <span className="truncate">{doc.originalName}</span>
                    <button
                      type="button"
                      onClick={() => setDocuments((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-brand-900">Account Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-900">Confirm Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-emerald-brand-600 py-3 text-sm font-semibold text-white hover:bg-emerald-brand-700 disabled:opacity-60"
          >
            {busy ? 'Submitting application...' : 'Submit Provider Application'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already applied?{' '}
          <button
            type="button"
            onClick={() => onSwitchView('login')}
            className="font-semibold text-brand-700 hover:underline"
          >
            Sign in to check approval status
          </button>
        </p>
      </div>
    </div>
  );
}

export function AdminLoginView({ onSuccess, onSwitchView }: AuthSuccessProps) {
  const [status, setStatus] = useState<{
    envPasscodeConfigured: boolean;
    needsFirstRunSetup: boolean;
  } | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ envPasscodeConfigured: boolean; needsFirstRunSetup: boolean }>(
      '/api/auth/admin-status'
    )
      .then(setStatus)
      .catch(() => setStatus({ envPasscodeConfigured: false, needsFirstRunSetup: false }));
  }, []);

  async function handleClaim(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: PublicUser }>('/api/auth/admin/claim', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password, confirmPassword }),
      });
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not set up admin account.');
    } finally {
      setBusy(false);
    }
  }

  async function handlePasscodeLogin(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: PublicUser }>(
        '/api/auth/admin/passcode-login',
        {
          method: 'POST',
          body: JSON.stringify({ passcode }),
        }
      );
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid passcode.');
    } finally {
      setBusy(false);
    }
  }

  async function handleStandardLogin(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: PublicUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (res.user.role !== 'admin') {
        throw new Error('This account does not have administrator permissions.');
      }
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[80vh] bg-slate-50/70 px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8">
        <p className="text-xs font-semibold text-brand-700">Restricted Access</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-brand-900">
          {status?.needsFirstRunSetup
            ? 'First-Run Admin Setup'
            : 'Administration Control Centre'}
        </h1>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {!status ? (
          <p className="mt-6 text-sm text-slate-500">Checking administrator configuration...</p>
        ) : status.envPasscodeConfigured ? (
          <form onSubmit={handlePasscodeLogin} className="mt-6 space-y-4">
            <p className="text-sm text-slate-600">
              Enter your configured administrator passcode to access operations management.
            </p>
            <div>
              <label className="block text-sm font-medium text-brand-900">
                Administrator Passcode
              </label>
              <input
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-brand-900 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {busy ? 'Verifying...' : 'Enter Admin Console'}
            </button>
          </form>
        ) : status.needsFirstRunSetup ? (
          <form onSubmit={handleClaim} className="mt-6 space-y-4">
            <p className="text-sm text-slate-600">
              No administrator account has been set up yet. Create the primary administrator credentials below. This setup form locks automatically once claimed.
            </p>
            <div>
              <label className="block text-sm font-medium text-brand-900">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-900">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-900">Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-900">Confirm Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-brand-900 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {busy ? 'Creating admin...' : 'Claim Administrator Account'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleStandardLogin} className="mt-6 space-y-4">
            <p className="text-sm text-slate-600">
              Sign in with your administrator email and password.
            </p>
            <div>
              <label className="block text-sm font-medium text-brand-900">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-900">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-brand-900 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {busy ? 'Signing in...' : 'Sign In to Admin Console'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-slate-500">
          <button
            type="button"
            onClick={() => onSwitchView('login')}
            className="hover:text-brand-900 hover:underline"
          >
            Return to standard login
          </button>
        </p>
      </div>
    </div>
  );
}
