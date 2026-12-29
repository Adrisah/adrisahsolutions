import { useEffect, useState, type FormEvent } from 'react';
import {
  Bell,
  FileText,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  Star,
  User,
  Download,
} from 'lucide-react';
import type {
  AppNotification,
  CustomerProfile,
  CustomerReview,
  EnrichedServiceRequest,
  PublicUser,
} from '../shared/types.ts';
import { apiRequest, downloadProtectedFile } from '../lib/api.ts';
import { formatDate, formatDateTime, formatZmw, requestStatusClass } from '../lib/format.ts';

interface CustomerDashboardProps {
  user: PublicUser;
  onUserUpdated: (user: PublicUser) => void;
  onOpenRequestModal: () => void;
  onBrowseServices: () => void;
  onOpenAssistant: () => void;
  onLogout: () => void;
  refreshTrigger: number;
}

type TabKey = 'requests' | 'notifications' | 'profile';

export function CustomerDashboard({
  user,
  onUserUpdated,
  onOpenRequestModal,
  onBrowseServices,
  onOpenAssistant,
  onLogout,
  refreshTrigger,
}: CustomerDashboardProps) {
  const [tab, setTab] = useState<TabKey>('requests');
  const [requests, setRequests] = useState<EnrichedServiceRequest[]>([]);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Review state
  const [reviewRequestId, setReviewRequestId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  // Profile form state
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [defaultLocation, setDefaultLocation] = useState('');
  const [preferredContact, setPreferredContact] = useState('WhatsApp');
  const [profileMsg, setProfileMsg] = useState('');

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const [dash, notifRes] = await Promise.all([
        apiRequest<{
          requests: EnrichedServiceRequest[];
          profile: CustomerProfile;
          reviews: CustomerReview[];
        }>('/api/customer/dashboard'),
        apiRequest<{ notifications: AppNotification[] }>('/api/notifications'),
      ]);
      setRequests(dash.requests);
      setProfile(dash.profile || null);
      setReviews(dash.reviews);
      setNotifications(notifRes.notifications);
      setDefaultLocation(dash.profile?.defaultLocation || 'Lusaka');
      setPreferredContact(dash.profile?.preferredContact || 'WhatsApp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, [refreshTrigger]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function markAllRead() {
    await apiRequest('/api/notifications/mark-read', { method: 'POST', body: '{}' });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  async function submitReview(e: FormEvent) {
    e.preventDefault();
    if (!reviewRequestId) return;
    setReviewBusy(true);
    setError('');
    try {
      await apiRequest('/api/customer/reviews', {
        method: 'POST',
        body: JSON.stringify({ requestId: reviewRequestId, rating, comment: reviewComment }),
      });
      setReviewRequestId(null);
      setReviewComment('');
      setRating(5);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit review.');
    } finally {
      setReviewBusy(false);
    }
  }

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileMsg('');
    try {
      const res = await apiRequest<{ user: PublicUser }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ fullName, phone, defaultLocation, preferredContact }),
      });
      onUserUpdated(res.user);
      setProfileMsg('Profile saved successfully.');
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : 'Failed to save profile.');
    }
  }

  const completedCount = requests.filter((r) => r.status === 'COMPLETED').length;
  const activeCount = requests.filter(
    (r) => r.status !== 'COMPLETED' && r.status !== 'CANCELLED'
  ).length;

  return (
    <div className="min-h-screen bg-slate-50/60 py-8 sm:py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Welcome Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-brand-700">Customer Dashboard</p>
            <h1 className="mt-1 font-display text-2xl font-bold text-brand-900 sm:text-3xl">
              Welcome back, {user.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Track your service requests, view quotations, and connect with Adrisah Support.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onBrowseServices}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-brand-900 hover:border-brand-700"
            >
              <Search className="h-3.5 w-3.5" />
              Browse Services
            </button>
            <button
              type="button"
              onClick={onOpenRequestModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Request a Service
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:text-brand-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Total Requests</p>
            <p className="mt-1 font-mono text-2xl font-bold text-brand-900 tabular-nums">
              {requests.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Active Enquiries</p>
            <p className="mt-1 font-mono text-2xl font-bold text-brand-700 tabular-nums">
              {activeCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Completed Jobs</p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-brand-700 tabular-nums">
              {completedCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Unread Updates</p>
            <p className="mt-1 font-mono text-2xl font-bold text-brand-900 tabular-nums">
              {unreadCount}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-lg bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setTab('requests')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === 'requests' ? 'bg-white text-brand-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              My Requests
            </button>
            <button
              type="button"
              onClick={() => setTab('notifications')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === 'notifications' ? 'bg-white text-brand-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Bell className="h-3.5 w-3.5" />
              Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === 'profile' ? 'bg-white text-brand-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <User className="h-3.5 w-3.5" />
              Profile
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenAssistant}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-brand-700 hover:bg-emerald-100"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Ask Adrisah Assistant
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {/* Tab Contents */}
        <div className="mt-6">
          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
              ))}
            </div>
          ) : tab === 'requests' ? (
            requests.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
                <p className="font-display text-lg font-bold text-brand-900">
                  No service requests yet
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Submit your first service request and track progress directly from here.
                </p>
                <button
                  type="button"
                  onClick={onOpenRequestModal}
                  className="mt-5 rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
                >
                  Request a Service
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {requests.map((req) => {
                  const hasReview = reviews.some((rv) => rv.requestId === req.id);
                  return (
                    <article
                      key={req.id}
                      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-brand-900 tabular-nums">
                              {req.referenceNumber}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{req.categoryName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDate(req.createdAt)}</span>
                          </div>
                          <h3 className="mt-1 font-display text-lg font-bold text-brand-900">
                            {req.serviceTitle}
                          </h3>
                          <p className="mt-1 text-sm text-slate-600">{req.description}</p>
                        </div>
                        <span
                          className={`inline-block shrink-0 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${requestStatusClass(
                            req.status
                          )}`}
                        >
                          {req.status}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:grid-cols-3">
                        <div>
                          <p className="font-semibold text-brand-900">Location &amp; Schedule</p>
                          <p className="mt-0.5">
                            {req.location} · {req.preferredDate} at {req.preferredTime}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-brand-900">Quotation</p>
                          {req.quotation ? (
                            <p className="mt-0.5 tabular-nums">
                              <span className="font-mono font-semibold text-brand-900">
                                {formatZmw(req.quotation.amountZmw)}
                              </span>{' '}
                              · Valid until {req.quotation.validUntil}
                              <br />
                              <span className="text-slate-500">{req.quotation.scopeNotes}</span>
                            </p>
                          ) : (
                            <p className="mt-0.5 text-slate-500">Pending coordinator quotation</p>
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-brand-900">Assigned Provider</p>
                          {req.assignment && req.releaseProviderToCustomer ? (
                            <p className="mt-0.5">
                              {req.assignment.providerBusinessName}
                              <br />
                              {req.assignment.providerContactPerson}
                              {req.assignment.providerPhone
                                ? ` · ${req.assignment.providerPhone}`
                                : ''}
                            </p>
                          ) : (
                            <p className="mt-0.5 text-slate-500">
                              Managed by Adrisah (details released once confirmed)
                            </p>
                          )}
                        </div>
                      </div>

                      {req.attachments.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {req.attachments.map((att) => (
                            <button
                              key={att.id}
                              type="button"
                              onClick={() => downloadProtectedFile(att.id, att.originalName)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs text-brand-700 hover:bg-slate-50"
                            >
                              <Download className="h-3 w-3" />
                              {att.originalName}
                            </button>
                          ))}
                        </div>
                      )}

                      {req.status === 'COMPLETED' && !hasReview && (
                        <div className="mt-4 border-t border-slate-100 pt-4">
                          {reviewRequestId === req.id ? (
                            <form onSubmit={submitReview} className="space-y-3">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-brand-900">
                                  Rating:
                                </span>
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() => setRating(star)}
                                    className={
                                      star <= rating ? 'text-amber-500' : 'text-slate-300'
                                    }
                                    aria-label={`Rate ${star} stars`}
                                  >
                                    <Star className="h-5 w-5 fill-current" />
                                  </button>
                                ))}
                              </div>
                              <textarea
                                required
                                rows={2}
                                value={reviewComment}
                                onChange={(e) => setReviewComment(e.target.value)}
                                placeholder="Share how Adrisah Solutions and the assigned provider performed..."
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="submit"
                                  disabled={reviewBusy}
                                  className="rounded-lg bg-emerald-brand-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-brand-700"
                                >
                                  {reviewBusy ? 'Saving...' : 'Submit Review'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setReviewRequestId(null)}
                                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600"
                                >
                                  Cancel
                                </button>
                              </div>
                            </form>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setReviewRequestId(req.id)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-brand-700 hover:underline"
                            >
                              <Star className="h-3.5 w-3.5" />
                              Leave feedback for this completed service
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )
          ) : tab === 'notifications' ? (
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                <h2 className="font-display text-base font-bold text-brand-900">Notifications</h2>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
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
                      className={`px-5 py-4 ${n.read ? 'bg-white' : 'bg-brand-50/40'}`}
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
              <h2 className="font-display text-lg font-bold text-brand-900">Profile Settings</h2>
              {profileMsg && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                  {profileMsg}
                </p>
              )}
              <div>
                <label className="block text-sm font-medium text-brand-900">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-900">Email (Read-only)</label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-brand-900">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-900">
                    Preferred Contact
                  </label>
                  <select
                    value={preferredContact}
                    onChange={(e) => setPreferredContact(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option>WhatsApp</option>
                    <option>Phone Call</option>
                    <option>Email</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-900">Default Location</label>
                <input
                  type="text"
                  value={defaultLocation}
                  onChange={(e) => setDefaultLocation(e.target.value)}
                  placeholder={profile?.defaultLocation || 'Lusaka'}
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
