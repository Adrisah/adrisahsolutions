import { useEffect, useState, type FormEvent } from 'react';
import { Bell, Briefcase, CreditCard, LogOut, User, CheckCircle2 } from 'lucide-react';
import type {
  AppNotification,
  CommissionTransaction,
  EnrichedServiceRequest,
  PaymentMethod,
  PaymentRecord,
  ProviderProfile,
  PublicUser,
} from '../shared/types.ts';
import { apiRequest } from '../lib/api.ts';
import { formatDate, formatDateTime, formatZmw, requestStatusClass } from '../lib/format.ts';

interface ProviderDashboardProps {
  user: PublicUser;
  onUserUpdated: (user: PublicUser) => void;
  onLogout: () => void;
}

type ProviderTab = 'jobs' | 'commissions' | 'notifications' | 'profile';

export function ProviderDashboard({
  user,
  onUserUpdated,
  onLogout,
}: ProviderDashboardProps) {
  const [tab, setTab] = useState<ProviderTab>('jobs');
  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [assignedRequests, setAssignedRequests] = useState<EnrichedServiceRequest[]>([]);
  const [commissions, setCommissions] = useState<
    Array<CommissionTransaction & { referenceNumber: string }>
  >([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Submit payment form state
  const [payingTxId, setPayingTxId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Mobile Money');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');

  // Profile form state
  const [description, setDescription] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [phone, setPhone] = useState(user.phone);

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const [dash, notifRes] = await Promise.all([
        apiRequest<{
          profile: ProviderProfile;
          assignedRequests: EnrichedServiceRequest[];
          commissions: Array<CommissionTransaction & { referenceNumber: string }>;
          payments: PaymentRecord[];
        }>('/api/provider/dashboard'),
        apiRequest<{ notifications: AppNotification[] }>('/api/notifications'),
      ]);
      setProfile(dash.profile);
      setAssignedRequests(dash.assignedRequests);
      setCommissions(dash.commissions);
      setPayments(dash.payments);
      setNotifications(notifRes.notifications);
      setDescription(dash.profile?.description || '');
      setQualifications(dash.profile?.qualifications || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load provider portal.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function respondAssignment(
    assignmentId: string,
    decision: 'accepted' | 'declined' | 'completed'
  ) {
    setNotice('');
    setError('');
    try {
      await apiRequest(`/api/provider/assignments/${assignmentId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      setNotice(`Job response recorded as ${decision}. Adrisah administration has been notified.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update assignment.');
    }
  }

  async function submitCommissionPayment(e: FormEvent) {
    e.preventDefault();
    if (!payingTxId) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/provider/commissions/${payingTxId}/submit-payment`, {
        method: 'POST',
        body: JSON.stringify({
          amountZmw: Number(payAmount),
          method: payMethod,
          transactionReference: payRef,
          notes: payNotes,
        }),
      });
      setPayingTxId(null);
      setPayAmount('');
      setPayRef('');
      setPayNotes('');
      setNotice(
        'Payment reference submitted. It will remain Pending Verification until confirmed by an Adrisah administrator.'
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit payment.');
    }
  }

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setNotice('');
    setError('');
    try {
      const res = await apiRequest<{ user: PublicUser }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ phone, description, qualifications }),
      });
      onUserUpdated(res.user);
      setNotice('Business profile updated.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    }
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const totalDue = commissions
    .filter((c) => c.status !== 'WAIVED')
    .reduce((sum, c) => sum + c.commissionDueZmw, 0);
  const totalVerifiedPaid = commissions
    .filter((c) => c.status !== 'WAIVED')
    .reduce((sum, c) => sum + c.amountPaidZmw, 0);
  const outstanding = Math.max(0, totalDue - totalVerifiedPaid);

  return (
    <div className="min-h-screen bg-slate-50/60 py-8 sm:py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-emerald-brand-700">
              Service Provider Portal
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-brand-900 sm:text-3xl">
              {profile?.businessName || user.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {profile?.location || 'Zambia'} · Default commission:{' '}
              {profile
                ? profile.defaultCommissionType === 'percentage'
                  ? `${profile.defaultCommissionValue}%`
                  : formatZmw(profile.defaultCommissionValue)
                : '—'}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:text-brand-900 sm:self-auto"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        {/* Approval Status Notice */}
        {profile && (
          <div
            className={`mt-5 flex flex-col justify-between gap-2 rounded-xl border px-5 py-4 text-sm sm:flex-row sm:items-center ${requestStatusClass(
              profile.approvalStatus
            )}`}
          >
            <div>
              <strong className="uppercase">{profile.approvalStatus.replace('_', ' ')}</strong>
              <span className="ml-2">
                {profile.approvalStatus === 'pending'
                  ? 'Your application is awaiting review by an Adrisah Solutions administrator. Jobs will appear here only after approval and assignment.'
                  : profile.approvalStatus === 'approved'
                  ? 'Your business is active. Only customer requests specifically assigned to you by Adrisah will appear below.'
                  : 'Please contact Adrisah Solutions support for details about your provider account status.'}
              </span>
            </div>
          </div>
        )}

        {/* Metrics Strip */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Assigned Jobs</p>
            <p className="mt-1 font-mono text-2xl font-bold text-brand-900 tabular-nums">
              {assignedRequests.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Completed Jobs</p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-brand-700 tabular-nums">
              {assignedRequests.filter((r) => r.status === 'COMPLETED').length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Verified Commission Paid</p>
            <p className="mt-1 font-mono text-2xl font-bold text-brand-900 tabular-nums">
              {formatZmw(totalVerifiedPaid)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Outstanding Commission</p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
              {formatZmw(outstanding)}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex gap-1 overflow-x-auto rounded-lg bg-slate-200/70 p-1 sm:inline-flex">
          <button
            type="button"
            onClick={() => setTab('jobs')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              tab === 'jobs' ? 'bg-white text-brand-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" />
            Assigned Jobs
          </button>
          <button
            type="button"
            onClick={() => setTab('commissions')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              tab === 'commissions' ? 'bg-white text-brand-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" />
            Commissions &amp; Payments
          </button>
          <button
            type="button"
            onClick={() => setTab('notifications')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              tab === 'notifications' ? 'bg-white text-brand-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              tab === 'profile' ? 'bg-white text-brand-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            Business Profile
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-brand-600" />
            <span>{notice}</span>
          </div>
        )}

        <div className="mt-6">
          {loading ? (
            <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ) : tab === 'jobs' ? (
            assignedRequests.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
                <p className="font-display text-lg font-bold text-brand-900">
                  No assigned jobs yet
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Adrisah Solutions only shares customer requests that are specifically assigned to you by our administration team.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {assignedRequests.map((req) => (
                  <article
                    key={req.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div>
                        <p className="text-xs text-slate-500">
                          <span className="font-mono font-semibold text-brand-900">
                            {req.referenceNumber}
                          </span>{' '}
                          · {req.categoryName} · {req.location}
                        </p>
                        <h3 className="mt-1 font-display text-lg font-bold text-brand-900">
                          {req.serviceTitle}
                        </h3>
                        <p className="mt-1.5 text-sm text-slate-600">{req.description}</p>
                        <p className="mt-2 text-xs text-slate-600">
                          <strong className="text-brand-900">Customer:</strong> {req.customerName} ·{' '}
                          {req.phone} · Preferred slot: {req.preferredDate} at {req.preferredTime}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${requestStatusClass(
                          req.status
                        )}`}
                      >
                        {req.status}
                      </span>
                    </div>

                    {req.assignment && req.status !== 'COMPLETED' && (
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                        {req.assignment.status === 'assigned' && (
                          <>
                            <button
                              type="button"
                              onClick={() => respondAssignment(req.assignment!.id, 'accepted')}
                              className="rounded-lg bg-emerald-brand-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-brand-700"
                            >
                              Accept Assignment
                            </button>
                            <button
                              type="button"
                              onClick={() => respondAssignment(req.assignment!.id, 'declined')}
                              className="rounded-lg border border-red-200 px-4 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                            >
                              Decline
                            </button>
                          </>
                        )}
                        {req.assignment.status === 'accepted' && (
                          <button
                            type="button"
                            onClick={() => respondAssignment(req.assignment!.id, 'completed')}
                            className="rounded-lg bg-brand-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                          >
                            Notify Adrisah: Work Finished
                          </button>
                        )}
                        {req.assignment.status === 'completed' && (
                          <span className="text-xs font-medium text-emerald-brand-700">
                            Marked finished — awaiting admin confirmation.
                          </span>
                        )}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )
          ) : tab === 'commissions' ? (
            <div className="space-y-6">
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-5 py-4">
                  <h2 className="font-display text-base font-bold text-brand-900">
                    Commission Obligations
                  </h2>
                  <p className="text-xs text-slate-500">
                    Submit your payment reference after remitting commission via Mobile Money, Bank Transfer, or Cash. Adrisah manually verifies receipt before updating balances.
                  </p>
                </div>
                {commissions.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-500">
                    No commission obligations recorded yet.
                  </p>
                ) : (
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Ref</th>
                        <th className="px-4 py-3 text-right font-semibold">Job Value</th>
                        <th className="px-4 py-3 text-right font-semibold">Rate</th>
                        <th className="px-4 py-3 text-right font-semibold">Adrisah Due</th>
                        <th className="px-4 py-3 text-right font-semibold">Verified Paid</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {commissions.map((tx) => {
                        const bal = Math.max(0, tx.commissionDueZmw - tx.amountPaidZmw);
                        return (
                          <tr key={tx.id}>
                            <td className="px-4 py-3 font-mono text-xs font-semibold text-brand-900">
                              {tx.referenceNumber}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                              {formatZmw(tx.serviceValueZmw)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                              {tx.commissionType === 'percentage'
                                ? `${tx.commissionRateOrFixed}%`
                                : formatZmw(tx.commissionRateOrFixed)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-brand-900">
                              {formatZmw(tx.commissionDueZmw)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-emerald-brand-700">
                              {formatZmw(tx.amountPaidZmw)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-block rounded border px-2 py-0.5 text-xs font-semibold ${requestStatusClass(
                                  tx.status
                                )}`}
                              >
                                {tx.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {bal > 0 && tx.status !== 'WAIVED' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPayingTxId(tx.id);
                                    setPayAmount(String(bal));
                                  }}
                                  className="text-xs font-semibold text-brand-700 hover:underline"
                                >
                                  Record Payment
                                </button>
                              ) : (
                                <span className="text-xs text-slate-400">Settled</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              {payingTxId && (
                <form
                  onSubmit={submitCommissionPayment}
                  className="max-w-lg rounded-xl border border-brand-100 bg-brand-50/40 p-5 space-y-3"
                >
                  <h3 className="font-display text-base font-bold text-brand-900">
                    Submit Commission Payment Reference
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-brand-900">
                        Amount (ZMW)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        required
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-brand-900">Method</label>
                      <select
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option>Mobile Money</option>
                        <option>Bank Transfer</option>
                        <option>Cash</option>
                        <option>Other</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-brand-900">
                      Transaction Reference
                    </label>
                    <input
                      type="text"
                      required
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      placeholder="e.g., MM-2026-XXXXXX or bank slip ref"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-brand-900">
                      Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={payNotes}
                      onChange={(e) => setPayNotes(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      className="rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                    >
                      Submit for Verification
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayingTxId(null)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Payment History */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-5 py-3.5">
                  <h3 className="font-display text-base font-bold text-brand-900">
                    Payment History
                  </h3>
                </div>
                {payments.length === 0 ? (
                  <p className="p-6 text-center text-sm text-slate-500">
                    No payment submissions yet.
                  </p>
                ) : (
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Method</th>
                        <th className="px-4 py-3 font-semibold">Reference</th>
                        <th className="px-4 py-3 text-right font-semibold">Amount</th>
                        <th className="px-4 py-3 font-semibold">Verification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                            {formatDate(p.createdAt)}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">{p.method}</td>
                          <td className="px-4 py-3 font-mono text-xs text-brand-900">
                            {p.transactionReference}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                            {formatZmw(p.amountZmw)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded border px-2 py-0.5 text-xs font-semibold ${requestStatusClass(
                                p.verifiedStatus
                              )}`}
                            >
                              {p.verifiedStatus.replace('_', ' ')}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          ) : tab === 'notifications' ? (
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                <h2 className="font-display text-base font-bold text-brand-900">Notifications</h2>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest('/api/notifications/mark-read', { method: 'POST', body: '{}' });
                      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                    }}
                    className="text-xs font-semibold text-brand-700 hover:underline"
                  >
                    Mark all as read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">No notifications yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {notifications.map((n) => (
                    <li
                      key={n.id}
                      className={`px-5 py-4 ${n.read ? 'bg-white' : 'bg-emerald-50/40'}`}
                    >
                      <div className="flex items-baseline justify-between gap-4">
                        <p className="text-sm font-semibold text-brand-900">{n.title}</p>
                        <span className="shrink-0 text-xs text-slate-400 tabular-nums">
                          {formatDateTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <form
              onSubmit={saveProfile}
              className="max-w-xl rounded-xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-brand-900">Business Profile</h2>
              <p className="text-xs text-slate-500">
                Services offered: {profile?.servicesOffered.join(', ') || '—'} · Coverage:{' '}
                {profile?.coverageAreas.join(', ') || '—'}
              </p>
              <div>
                <label className="block text-sm font-medium text-brand-900">Contact Phone</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-900">Qualifications</label>
                <input
                  type="text"
                  value={qualifications}
                  onChange={(e) => setQualifications(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-900">Description</label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
              >
                Save Changes
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
