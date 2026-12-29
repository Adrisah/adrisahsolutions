import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  LayoutDashboard,
  ClipboardList,
  Wallet,
  Users,
  Briefcase,
  Layers,
  MessageSquare,
  Mail,
  Settings,
  ScrollText,
  LogOut,
  Search,
  Download,
  CheckCircle2,
  X,
  Bell,
} from 'lucide-react';
import type {
  AdminActivityLog,
  AdminOverviewStats,
  AppNotification,
  ChatbotKnowledgeEntry,
  CommissionSetting,
  CommissionTransaction,
  CommissionType,
  ContactEnquiry,
  CustomerReview,
  EnrichedServiceRequest,
  PaymentMethod,
  PaymentRecord,
  ProviderProfile,
  PublicUser,
  RequestStatus,
  ServiceCategory,
  ServiceItem,
  SiteSettings,
} from '../shared/types.ts';
import { apiRequest, downloadProtectedFile } from '../lib/api.ts';
import { formatDate, formatDateTime, formatZmw, requestStatusClass } from '../lib/format.ts';

type AdminSection =
  | 'overview'
  | 'requests'
  | 'commissions'
  | 'providers'
  | 'customers'
  | 'catalog'
  | 'knowledge'
  | 'enquiries'
  | 'settings'
  | 'logs'
  | 'notifications';

interface AdminProviderRow extends ProviderProfile {
  email: string;
  phone: string;
  accountStatus: 'active' | 'suspended';
  completedJobs: number;
  totalCommissionDue: number;
  totalCommissionPaid: number;
}

interface AdminCustomerRow extends PublicUser {
  defaultLocation: string;
  requestCount: number;
}

interface AdminOverviewPayload {
  stats: AdminOverviewStats;
  requests: EnrichedServiceRequest[];
  providers: AdminProviderRow[];
  customers: AdminCustomerRow[];
  categories: ServiceCategory[];
  services: ServiceItem[];
  commissionSettings: CommissionSetting[];
  commissions: Array<
    CommissionTransaction & { referenceNumber: string; providerBusinessName: string }
  >;
  payments: Array<
    PaymentRecord & { providerBusinessName: string; referenceNumber: string }
  >;
  reviews: CustomerReview[];
  chatbotKnowledge: ChatbotKnowledgeEntry[];
  contactEnquiries: ContactEnquiry[];
  activityLogs: AdminActivityLog[];
  siteSettings: SiteSettings;
}

interface AdminDashboardProps {
  user: PublicUser;
  onLogout: () => void;
  onCatalogChanged: () => void;
}

export function AdminDashboard({
  user,
  onLogout,
  onCatalogChanged,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Request filters & detail drawer
  const [reqSearch, setReqSearch] = useState('');
  const [reqStatusFilter, setReqStatusFilter] = useState<string>('ALL');
  const [selectedReqId, setSelectedReqId] = useState<string | null>(null);

  // Request action forms
  const [assignProviderId, setAssignProviderId] = useState('');
  const [releaseToCustomer, setReleaseToCustomer] = useState(true);
  const [quoteAmount, setQuoteAmount] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [quoteValid, setQuoteValid] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [completeValue, setCompleteValue] = useState('');
  const [completeNotes, setCompleteNotes] = useState('');
  const [statusNote, setStatusNote] = useState('');

  // Commission payment recording modal
  const [payTxId, setPayTxId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Mobile Money');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [payConfirm, setPayConfirm] = useState(true);

  // Commission rule form
  const [ruleScope, setRuleScope] = useState<'global' | 'category' | 'provider'>('global');
  const [ruleCategoryId, setRuleCategoryId] = useState('');
  const [ruleProviderId, setRuleProviderId] = useState('');
  const [ruleType, setRuleType] = useState<CommissionType>('percentage');
  const [ruleValue, setRuleValue] = useState('10');

  // Catalog quick create forms
  const [newCat, setNewCat] = useState({ code: '', name: '', description: '' });
  const [newSrv, setNewSrv] = useState({
    categoryId: '',
    title: '',
    shortSummary: '',
    description: '',
  });

  // Knowledge base form
  const [kbForm, setKbForm] = useState({ id: '', topic: '', title: '', content: '' });

  // Settings form
  const [settingsForm, setSettingsForm] = useState<SiteSettings | null>(null);
  const [phonesText, setPhonesText] = useState('');

  async function loadOverview() {
    setLoading(true);
    setError('');
    try {
      const [overview, ntf] = await Promise.all([
        apiRequest<AdminOverviewPayload>('/api/admin/overview'),
        apiRequest<{ notifications: AppNotification[] }>('/api/notifications'),
      ]);
      setData(overview);
      setNotifications(ntf.notifications);
      setSettingsForm(overview.siteSettings);
      setPhonesText(overview.siteSettings.contactPhones.join('\n'));
      if (!newSrv.categoryId && overview.categories[0]) {
        setNewSrv((prev) => ({ ...prev, categoryId: overview.categories[0].id }));
      }
      if (!ruleCategoryId && overview.categories[0]) {
        setRuleCategoryId(overview.categories[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin console.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadOverview();
  }, []);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  }

  const selectedReq = useMemo(
    () => data?.requests.find((r) => r.id === selectedReqId) || null,
    [data, selectedReqId]
  );

  const filteredRequests = useMemo(() => {
    if (!data) return [];
    const q = reqSearch.trim().toLowerCase();
    return data.requests.filter((r) => {
      if (reqStatusFilter !== 'ALL' && r.status !== reqStatusFilter) return false;
      if (!q) return true;
      return (
        r.referenceNumber.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.serviceTitle.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q)
      );
    });
  }, [data, reqSearch, reqStatusFilter]);

  function exportCommissionsCsv() {
    if (!data) return;
    const rows = [
      ['Ref', 'Provider', 'Job Value (ZMW)', 'Rate', 'Commission Due (ZMW)', 'Provider Share (ZMW)', 'Verified Paid (ZMW)', 'Status', 'Demo'],
      ...data.commissions.map((c) => [
        c.referenceNumber,
        c.providerBusinessName,
        String(c.serviceValueZmw),
        c.commissionType === 'percentage' ? `${c.commissionRateOrFixed}%` : `K${c.commissionRateOrFixed}`,
        String(c.commissionDueZmw),
        String(c.providerShareZmw),
        String(c.amountPaidZmw),
        c.status,
        c.isDemo ? 'Yes' : 'No',
      ]),
    ];
    const csvCell = (raw: string) => {
      const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const csv = rows.map((r) => r.map((v) => csvCell(String(v))).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `adrisah-commission-statement-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function updateReqStatus(reqId: string, status: RequestStatus) {
    try {
      await apiRequest(`/api/admin/requests/${reqId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, internalNotes: statusNote || undefined }),
      });
      flash(`Request updated to ${status}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function handleAssignProvider(e: FormEvent) {
    e.preventDefault();
    if (!selectedReq || !assignProviderId) return;
    try {
      await apiRequest(`/api/admin/requests/${selectedReq.id}/assign-provider`, {
        method: 'POST',
        body: JSON.stringify({
          providerUserId: assignProviderId,
          releaseToCustomer,
        }),
      });
      flash('Provider assigned and notified.');
      setAssignProviderId('');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assignment failed.');
    }
  }

  async function handleSaveQuote(e: FormEvent) {
    e.preventDefault();
    if (!selectedReq) return;
    try {
      await apiRequest(`/api/admin/requests/${selectedReq.id}/quotation`, {
        method: 'POST',
        body: JSON.stringify({
          amountZmw: Number(quoteAmount),
          scopeNotes: quoteNotes,
          validUntil: quoteValid,
        }),
      });
      flash('Quotation issued to customer dashboard.');
      setQuoteAmount('');
      setQuoteNotes('');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not issue quotation.');
    }
  }

  async function handleConfirmCompletion(e: FormEvent) {
    e.preventDefault();
    if (!selectedReq) return;
    try {
      await apiRequest(`/api/admin/requests/${selectedReq.id}/complete`, {
        method: 'POST',
        body: JSON.stringify({
          agreedJobValueZmw: Number(completeValue),
          completionNotes: completeNotes,
        }),
      });
      flash('Job completed and commission transaction calculated.');
      setCompleteValue('');
      setCompleteNotes('');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not confirm completion.');
    }
  }

  async function handleRecordPayment(e: FormEvent) {
    e.preventDefault();
    if (!payTxId) return;
    try {
      await apiRequest(`/api/admin/commissions/${payTxId}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          amountZmw: Number(payAmount),
          method: payMethod,
          transactionReference: payRef,
          notes: payNotes,
          confirmReceived: payConfirm,
        }),
      });
      setPayTxId(null);
      setPayAmount('');
      setPayRef('');
      setPayNotes('');
      flash(
        payConfirm
          ? 'Payment recorded and verified.'
          : 'Payment logged as pending verification.'
      );
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment error.');
    }
  }

  async function verifyPayment(paymentId: string, status: 'VERIFIED' | 'REJECTED') {
    try {
      await apiRequest(`/api/admin/payments/${paymentId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      flash(`Payment receipt marked ${status}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    }
  }

  async function saveCommissionRule(e: FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/commission-settings', {
        method: 'POST',
        body: JSON.stringify({
          scope: ruleScope,
          categoryId: ruleScope === 'category' ? ruleCategoryId : undefined,
          providerUserId: ruleScope === 'provider' ? ruleProviderId : undefined,
          type: ruleType,
          value: Number(ruleValue),
        }),
      });
      flash('Commission rule saved.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save rule.');
    }
  }

  async function updateProviderStatus(
    providerUserId: string,
    approvalStatus: 'approved' | 'rejected' | 'suspended'
  ) {
    try {
      await apiRequest(`/api/admin/providers/${providerUserId}`, {
        method: 'PATCH',
        body: JSON.stringify({ approvalStatus }),
      });
      flash(`Provider updated to ${approvalStatus}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update provider.');
    }
  }

  async function toggleCustomerStatus(customerId: string, nextStatus: 'active' | 'suspended') {
    try {
      await apiRequest(`/api/admin/customers/${customerId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      flash(`Customer account set to ${nextStatus}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update customer.');
    }
  }

  async function saveCategory(e: FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ ...newCat, visible: true, featured: false }),
      });
      setNewCat({ code: '', name: '', description: '' });
      flash('Service category created.');
      await loadOverview();
      onCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Category error.');
    }
  }

  async function saveService(e: FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/services', {
        method: 'POST',
        body: JSON.stringify({ ...newSrv, visible: true, featured: false }),
      });
      setNewSrv((p) => ({ ...p, title: '', shortSummary: '', description: '' }));
      flash('Service added to directory.');
      await loadOverview();
      onCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Service error.');
    }
  }

  async function toggleServiceFlag(srv: ServiceItem, flag: 'visible' | 'featured') {
    await apiRequest('/api/admin/services', {
      method: 'POST',
      body: JSON.stringify({
        id: srv.id,
        categoryId: srv.categoryId,
        title: srv.title,
        shortSummary: srv.shortSummary,
        description: srv.description,
        locations: srv.locations,
        benefits: srv.benefits,
        expectations: srv.expectations,
        visible: flag === 'visible' ? !srv.visible : srv.visible,
        featured: flag === 'featured' ? !srv.featured : srv.featured,
        imageUrl: srv.imageUrl,
      }),
    });
    await loadOverview();
    onCatalogChanged();
  }

  async function saveKnowledge(e: FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/knowledge', {
        method: 'POST',
        body: JSON.stringify({
          id: kbForm.id || undefined,
          topic: kbForm.topic,
          title: kbForm.title,
          content: kbForm.content,
          active: true,
        }),
      });
      setKbForm({ id: '', topic: '', title: '', content: '' });
      flash('AI knowledge base updated.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Knowledge update failed.');
    }
  }

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    if (!settingsForm) return;
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          contactPhones: phonesText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          contactEmail: settingsForm.contactEmail,
          whatsappNumber: settingsForm.whatsappNumber,
          officeAddress: settingsForm.officeAddress,
          businessHours: settingsForm.businessHours,
          socialLinks: settingsForm.socialLinks,
        }),
      });
      flash('Official contact settings updated.');
      await loadOverview();
      onCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save settings.');
    }
  }

  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const navItems: Array<{ id: AdminSection; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'requests', label: 'Requests', icon: ClipboardList },
    { id: 'commissions', label: 'Commissions', icon: Wallet },
    { id: 'providers', label: 'Providers', icon: Briefcase },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'catalog', label: 'Services', icon: Layers },
    { id: 'knowledge', label: 'AI Knowledge', icon: MessageSquare },
    { id: 'enquiries', label: 'Enquiries', icon: Mail },
    { id: 'notifications', label: `Alerts${unreadNotifs ? ` (${unreadNotifs})` : ''}`, icon: Bell },
    { id: 'settings', label: 'Contacts', icon: Settings },
    { id: 'logs', label: 'Audit Logs', icon: ScrollText },
  ];

  const statusChartData = data
    ? [
        { name: 'New', count: data.stats.newRequests },
        { name: 'Review', count: data.stats.underReviewRequests },
        { name: 'Assigned', count: data.stats.assignedJobs },
        { name: 'Progress', count: data.stats.inProgressJobs },
        { name: 'Done', count: data.stats.completedJobs },
        { name: 'Cancelled', count: data.stats.cancelledJobs },
      ]
    : [];

  const commissionPieData = data
    ? [
        { name: 'Collected', value: data.stats.collectedCommissions },
        { name: 'Outstanding', value: data.stats.outstandingCommissions },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto flex max-w-[1480px] flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full border-b border-slate-200 bg-brand-900 text-slate-200 lg:min-h-[calc(100vh-64px)] lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
          <div className="p-5">
            <p className="text-xs font-semibold text-emerald-400">Admin Control Centre</p>
            <p className="mt-1 truncate text-sm font-semibold text-white">{user.fullName}</p>
            <p className="truncate text-xs text-slate-400">{user.email}</p>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-brand-700 text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onLogout}
              className="mt-0 flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-400 hover:bg-white/10 hover:text-white whitespace-nowrap lg:mt-4"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Sign Out</span>
            </button>
          </nav>
        </aside>

        {/* Main Panel */}
        <main className="min-w-0 flex-1 p-5 sm:p-8">
          {toast && (
            <div className="mb-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-brand-600" />
              <span>{toast}</span>
            </div>
          )}
          {error && (
            <div className="mb-5 flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <span>{error}</span>
              <button type="button" onClick={() => setError('')}>
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {loading || !data ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
              ))}
            </div>
          ) : section === 'overview' ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-brand-900">
                    Operations Overview
                  </h1>
                  <p className="text-xs text-slate-500">
                    Preview entries flagged “Demo” represent development demonstration data.
                  </p>
                </div>
                {data.stats.pendingVerificationPayments > 0 && (
                  <button
                    type="button"
                    onClick={() => setSection('commissions')}
                    className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800"
                  >
                    {data.stats.pendingVerificationPayments} payment(s) awaiting manual verification
                  </button>
                )}
              </div>

              {/* 14-metric Grid */}
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-5">
                {[
                  { label: 'Total Customers', value: data.stats.totalCustomers },
                  { label: 'Total Providers', value: data.stats.totalProviders },
                  { label: 'Pending Providers', value: data.stats.pendingProviders },
                  { label: 'Approved Providers', value: data.stats.approvedProviders },
                  { label: 'Total Requests', value: data.stats.totalRequests },
                  { label: 'New Requests', value: data.stats.newRequests },
                  { label: 'Under Review', value: data.stats.underReviewRequests },
                  { label: 'Assigned / Quoted', value: data.stats.assignedJobs },
                  { label: 'In Progress', value: data.stats.inProgressJobs },
                  { label: 'Completed Jobs', value: data.stats.completedJobs },
                  { label: 'Cancelled Jobs', value: data.stats.cancelledJobs },
                  {
                    label: 'Commission Earned',
                    value: formatZmw(data.stats.totalCommissionEarned),
                  },
                  {
                    label: 'Collected Commissions',
                    value: formatZmw(data.stats.collectedCommissions),
                  },
                  {
                    label: 'Outstanding Commissions',
                    value: formatZmw(data.stats.outstandingCommissions),
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <p className="text-xs text-slate-500">{stat.label}</p>
                    <p className="mt-1 font-mono text-xl font-bold text-brand-900 tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Charts */}
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
                  <h2 className="font-display text-base font-bold text-brand-900">
                    Requests by Status
                  </h2>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={statusChartData}>
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#0F3A7D" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
                  <h2 className="font-display text-base font-bold text-brand-900">
                    Commission Collection (ZMW)
                  </h2>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={commissionPieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={84}
                          paddingAngle={3}
                        >
                          <Cell fill="#059669" />
                          <Cell fill="#D97706" />
                        </Pie>
                        <Tooltip formatter={(val) => formatZmw(Number(val ?? 0))} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center gap-6 text-xs text-slate-600">
                    <span>Collected: {formatZmw(data.stats.collectedCommissions)}</span>
                    <span>Outstanding: {formatZmw(data.stats.outstandingCommissions)}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : section === 'requests' ? (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <h1 className="font-display text-2xl font-bold text-brand-900">
                  Service Requests Management
                </h1>
                <div className="flex flex-wrap gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={reqSearch}
                      onChange={(e) => setReqSearch(e.target.value)}
                      placeholder="Ref, client, town..."
                      className="rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-xs"
                    />
                  </div>
                  <select
                    value={reqStatusFilter}
                    onChange={(e) => setReqStatusFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  >
                    <option value="ALL">All Statuses</option>
                    <option>NEW REQUEST</option>
                    <option>UNDER REVIEW</option>
                    <option>PROVIDER ASSIGNED</option>
                    <option>QUOTATION SENT</option>
                    <option>IN PROGRESS</option>
                    <option>COMPLETED</option>
                    <option>CANCELLED</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Ref</th>
                      <th className="px-4 py-3 font-semibold">Customer</th>
                      <th className="px-4 py-3 font-semibold">Service</th>
                      <th className="px-4 py-3 font-semibold">Location</th>
                      <th className="px-4 py-3 font-semibold">Assigned Provider</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 text-right font-semibold">Manage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-brand-900">
                          {req.referenceNumber}
                          {req.isDemo && (
                            <span className="ml-1.5 font-sans text-[11px] font-normal text-slate-400">
                              Demo
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">{req.customerName}</td>
                        <td className="px-4 py-3 text-xs text-slate-700">{req.serviceTitle}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{req.location}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {req.assignment?.providerBusinessName || 'Unassigned'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${requestStatusClass(
                              req.status
                            )}`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedReqId(req.id);
                              setStatusNote(req.internalNotes || '');
                              setCompleteValue(
                                req.quotation ? String(req.quotation.amountZmw) : ''
                              );
                            }}
                            className="text-xs font-semibold text-brand-700 hover:underline"
                          >
                            Open
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Request Detail Modal */}
              {selectedReq && (
                <div
                  className="fixed inset-0 z-50 flex justify-end bg-brand-950/50 backdrop-blur-xs"
                  onClick={() => setSelectedReqId(null)}
                >
                  <div
                    className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                      <div>
                        <p className="font-mono text-xs font-semibold text-brand-700">
                          {selectedReq.referenceNumber}
                        </p>
                        <h2 className="font-display text-xl font-bold text-brand-900">
                          {selectedReq.serviceTitle}
                        </h2>
                        <p className="text-xs text-slate-500">
                          {selectedReq.categoryName} · {selectedReq.location}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedReqId(null)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="mt-5 space-y-6 text-sm">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs space-y-1">
                        <p>
                          <strong>Customer:</strong> {selectedReq.customerName} ({selectedReq.phone},{' '}
                          {selectedReq.email})
                        </p>
                        <p>
                          <strong>Preferred Slot:</strong> {selectedReq.preferredDate} at{' '}
                          {selectedReq.preferredTime}
                        </p>
                        <p className="pt-1 text-slate-700">{selectedReq.description}</p>
                        {selectedReq.attachments.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-2">
                            {selectedReq.attachments.map((att) => (
                              <button
                                key={att.id}
                                type="button"
                                onClick={() => downloadProtectedFile(att.id, att.originalName)}
                                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-brand-700"
                              >
                                <Download className="h-3 w-3" />
                                {att.originalName}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Status & Internal Notes */}
                      <div className="space-y-2 border-t border-slate-200 pt-4">
                        <p className="text-xs font-bold text-brand-900">
                          Update Status &amp; Internal Notes
                        </p>
                        <textarea
                          rows={2}
                          value={statusNote}
                          onChange={(e) => setStatusNote(e.target.value)}
                          placeholder="Internal coordinator notes (hidden from customer)"
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              'UNDER REVIEW',
                              'IN PROGRESS',
                              'CANCELLED',
                            ] as RequestStatus[]
                          ).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => updateReqStatus(selectedReq.id, st)}
                              className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-brand-900 hover:bg-slate-50"
                            >
                              Mark {st}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Assign Provider */}
                      <form
                        onSubmit={handleAssignProvider}
                        className="space-y-2.5 border-t border-slate-200 pt-4"
                      >
                        <p className="text-xs font-bold text-brand-900">
                          Assign Approved Service Provider
                        </p>
                        <select
                          required
                          value={assignProviderId}
                          onChange={(e) => setAssignProviderId(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                        >
                          <option value="">Select approved provider...</option>
                          {data.providers
                            .filter((p) => p.approvalStatus === 'approved')
                            .map((p) => (
                              <option key={p.userId} value={p.userId}>
                                {p.businessName} ({p.location}) —{' '}
                                {p.defaultCommissionType === 'percentage'
                                  ? `${p.defaultCommissionValue}%`
                                  : formatZmw(p.defaultCommissionValue)}
                              </option>
                            ))}
                        </select>
                        <label className="flex items-center gap-2 text-xs text-slate-600">
                          <input
                            type="checkbox"
                            checked={releaseToCustomer}
                            onChange={(e) => setReleaseToCustomer(e.target.checked)}
                          />
                          Release provider contact details to customer dashboard
                        </label>
                        <button
                          type="submit"
                          className="rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                        >
                          Assign Provider
                        </button>
                      </form>

                      {/* Quotation */}
                      <form
                        onSubmit={handleSaveQuote}
                        className="space-y-2.5 border-t border-slate-200 pt-4"
                      >
                        <p className="text-xs font-bold text-brand-900">
                          Record Service Quotation
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            required
                            min="1"
                            step="0.01"
                            value={quoteAmount}
                            onChange={(e) => setQuoteAmount(e.target.value)}
                            placeholder="Amount (ZMW)"
                            className="rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                          />
                          <input
                            type="date"
                            required
                            value={quoteValid}
                            onChange={(e) => setQuoteValid(e.target.value)}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          required
                          value={quoteNotes}
                          onChange={(e) => setQuoteNotes(e.target.value)}
                          placeholder="Scope & notes shown to customer"
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                        <button
                          type="submit"
                          className="rounded-lg border border-brand-700 px-4 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50"
                        >
                          Issue Quotation
                        </button>
                      </form>

                      {/* Confirm Completion */}
                      {selectedReq.status !== 'COMPLETED' && (
                        <form
                          onSubmit={handleConfirmCompletion}
                          className="space-y-2.5 border-t border-slate-200 pt-4"
                        >
                          <p className="text-xs font-bold text-emerald-brand-700">
                            Confirm Completion &amp; Generate Commission
                          </p>
                          <input
                            type="number"
                            required
                            min="1"
                            step="0.01"
                            value={completeValue}
                            onChange={(e) => setCompleteValue(e.target.value)}
                            placeholder="Agreed Final Job Value (ZMW)"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                          />
                          <input
                            type="text"
                            value={completeNotes}
                            onChange={(e) => setCompleteNotes(e.target.value)}
                            placeholder="Completion verification notes"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                          <button
                            type="submit"
                            className="rounded-lg bg-emerald-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-brand-700"
                          >
                            Confirm Job Completed
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : section === 'commissions' ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-brand-900">
                    Manual Commission Management
                  </h1>
                  <p className="text-xs text-slate-500">
                    Commissions are never marked Paid automatically. Confirm each receipt manually below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={exportCommissionsCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-brand-900 hover:border-brand-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Statement CSV
                </button>
              </div>

              {/* Commission Ledger */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Ref</th>
                      <th className="px-4 py-3 font-semibold">Provider</th>
                      <th className="px-4 py-3 text-right font-semibold">Job Value</th>
                      <th className="px-4 py-3 text-right font-semibold">Rate</th>
                      <th className="px-4 py-3 text-right font-semibold">Adrisah</th>
                      <th className="px-4 py-3 text-right font-semibold">Provider Share</th>
                      <th className="px-4 py-3 text-right font-semibold">Paid</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.commissions.map((tx) => {
                      const remaining = Math.max(0, tx.commissionDueZmw - tx.amountPaidZmw);
                      return (
                        <tr key={tx.id}>
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-brand-900">
                            {tx.referenceNumber}
                            {tx.isDemo && (
                              <span className="ml-1 font-sans text-[10px] font-normal text-slate-400">
                                Demo
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            {tx.providerBusinessName}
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
                          <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-600">
                            {formatZmw(tx.providerShareZmw)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-emerald-brand-700">
                            {formatZmw(tx.amountPaidZmw)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${requestStatusClass(
                                tx.status
                              )}`}
                            >
                              {tx.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {remaining > 0 && tx.status !== 'WAIVED' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setPayTxId(tx.id);
                                  setPayAmount(String(remaining));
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
              </div>

              {payTxId && (
                <form
                  onSubmit={handleRecordPayment}
                  className="max-w-xl rounded-xl border border-brand-100 bg-brand-50/40 p-5 space-y-3"
                >
                  <h3 className="font-display text-base font-bold text-brand-900">
                    Record Manual Commission Payment
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      placeholder="Amount (ZMW)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
                    />
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option>Mobile Money</option>
                      <option>Bank Transfer</option>
                      <option>Cash</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder="Transaction Reference / Receipt Number"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={payNotes}
                    onChange={(e) => setPayNotes(e.target.value)}
                    placeholder="Notes (optional)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <label className="flex items-center gap-2 text-xs text-brand-900">
                    <input
                      type="checkbox"
                      checked={payConfirm}
                      onChange={(e) => setPayConfirm(e.target.checked)}
                    />
                    I confirm funds were received and verify this payment now
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                    >
                      Save Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayTxId(null)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Payment Verification Queue */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-5 py-3.5">
                  <h2 className="font-display text-base font-bold text-brand-900">
                    Auditable Payment History &amp; Manual Verification
                  </h2>
                </div>
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Date</th>
                      <th className="px-4 py-3 font-semibold">Ref</th>
                      <th className="px-4 py-3 font-semibold">Provider</th>
                      <th className="px-4 py-3 font-semibold">Method / Tx Ref</th>
                      <th className="px-4 py-3 text-right font-semibold">Amount</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 text-right font-semibold">Verify</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                          {formatDate(p.createdAt)}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">{p.referenceNumber}</td>
                        <td className="px-4 py-3 text-xs">{p.providerBusinessName}</td>
                        <td className="px-4 py-3 text-xs">
                          {p.method} · <span className="font-mono">{p.transactionReference}</span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                          {formatZmw(p.amountZmw)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${requestStatusClass(
                              p.verifiedStatus
                            )}`}
                          >
                            {p.verifiedStatus.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {p.verifiedStatus === 'PENDING_VERIFICATION' ? (
                            <div className="inline-flex gap-2">
                              <button
                                type="button"
                                onClick={() => verifyPayment(p.id, 'VERIFIED')}
                                className="text-xs font-semibold text-emerald-brand-700 hover:underline"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => verifyPayment(p.id, 'REJECTED')}
                                className="text-xs font-semibold text-red-700 hover:underline"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Reviewed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Commission Rules */}
              <form
                onSubmit={saveCommissionRule}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <h3 className="font-display text-base font-bold text-brand-900">
                  Configure Commission Rates
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-5">
                  <select
                    value={ruleScope}
                    onChange={(e) =>
                      setRuleScope(e.target.value as 'global' | 'category' | 'provider')
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="global">Global Default</option>
                    <option value="category">By Category</option>
                    <option value="provider">By Provider</option>
                  </select>
                  {ruleScope === 'category' && (
                    <select
                      value={ruleCategoryId}
                      onChange={(e) => setRuleCategoryId(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      {data.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {ruleScope === 'provider' && (
                    <select
                      value={ruleProviderId}
                      onChange={(e) => setRuleProviderId(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      <option value="">Select provider</option>
                      {data.providers.map((p) => (
                        <option key={p.userId} value={p.userId}>
                          {p.businessName}
                        </option>
                      ))}
                    </select>
                  )}
                  <select
                    value={ruleType}
                    onChange={(e) => setRuleType(e.target.value as CommissionType)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (ZMW)</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={ruleValue}
                    onChange={(e) => setRuleValue(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                  >
                    Save Rule
                  </button>
                </div>
              </form>
            </div>
          ) : section === 'providers' ? (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-brand-900">
                Provider Network Management
              </h1>
              <div className="space-y-4">
                {data.providers.map((p) => (
                  <article
                    key={p.userId}
                    className="rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div>
                        <p className="text-xs text-slate-500">
                          {p.businessType} · {p.location} · Reg/NRC: {p.nrcOrRegNumber}
                          {p.isDemo ? ' · Demo' : ''}
                        </p>
                        <h3 className="mt-1 font-display text-lg font-bold text-brand-900">
                          {p.businessName}
                        </h3>
                        <p className="text-xs text-slate-600">
                          {p.contactPerson} · {p.phone} · {p.email}
                        </p>
                        <p className="mt-2 text-sm text-slate-600">{p.description}</p>
                        <p className="mt-2 text-xs text-slate-500">
                          Completed jobs: <strong className="text-brand-900">{p.completedJobs}</strong>{' '}
                          · Commission Due: {formatZmw(p.totalCommissionDue)} · Verified Paid:{' '}
                          {formatZmw(p.totalCommissionPaid)} · Rate:{' '}
                          {p.defaultCommissionType === 'percentage'
                            ? `${p.defaultCommissionValue}%`
                            : formatZmw(p.defaultCommissionValue)}
                        </p>
                        {p.documents.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {p.documents.map((doc) => (
                              <button
                                key={doc.id}
                                type="button"
                                onClick={() => downloadProtectedFile(doc.id, doc.originalName)}
                                className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-xs text-brand-700"
                              >
                                <Download className="h-3 w-3" />
                                {doc.originalName}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                        <span
                          className={`rounded border px-2.5 py-1 text-xs font-semibold uppercase ${requestStatusClass(
                            p.approvalStatus
                          )}`}
                        >
                          {p.approvalStatus}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {p.approvalStatus !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => updateProviderStatus(p.userId, 'approved')}
                              className="rounded-lg bg-emerald-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-brand-700"
                            >
                              Approve
                            </button>
                          )}
                          {p.approvalStatus === 'pending' && (
                            <button
                              type="button"
                              onClick={() => updateProviderStatus(p.userId, 'rejected')}
                              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700"
                            >
                              Reject
                            </button>
                          )}
                          {p.approvalStatus === 'approved' && (
                            <button
                              type="button"
                              onClick={() => updateProviderStatus(p.userId, 'suspended')}
                              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                            >
                              Suspend
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : section === 'customers' ? (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-brand-900">
                Customer Directory
              </h1>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Name</th>
                      <th className="px-4 py-3 font-semibold">Email</th>
                      <th className="px-4 py-3 font-semibold">Phone</th>
                      <th className="px-4 py-3 font-semibold">Location</th>
                      <th className="px-4 py-3 text-right font-semibold">Requests</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.customers.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-3 text-xs font-semibold text-brand-900">
                          {c.fullName}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{c.email}</td>
                        <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">{c.phone}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {c.defaultLocation || '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                          {c.requestCount}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${requestStatusClass(
                              c.status
                            )}`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              toggleCustomerStatus(
                                c.id,
                                c.status === 'active' ? 'suspended' : 'active'
                              )
                            }
                            className="text-xs font-semibold text-brand-700 hover:underline"
                          >
                            {c.status === 'active' ? 'Suspend' : 'Restore'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : section === 'catalog' ? (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-brand-900">
                Service Categories &amp; Catalog
              </h1>
              <div className="grid gap-6 lg:grid-cols-2">
                <form
                  onSubmit={saveCategory}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
                >
                  <h2 className="font-display text-base font-bold text-brand-900">
                    Add Service Category
                  </h2>
                  <div className="grid grid-cols-4 gap-2">
                    <input
                      type="text"
                      required
                      maxLength={3}
                      value={newCat.code}
                      onChange={(e) => setNewCat({ ...newCat, code: e.target.value.toUpperCase() })}
                      placeholder="H"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={newCat.name}
                      onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                      placeholder="Category Name"
                      className="col-span-3 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={newCat.description}
                    onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
                    placeholder="Short category description"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Create Category
                  </button>
                </form>

                <form
                  onSubmit={saveService}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
                >
                  <h2 className="font-display text-base font-bold text-brand-900">
                    Add Individual Service
                  </h2>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <select
                      required
                      value={newSrv.categoryId}
                      onChange={(e) => setNewSrv({ ...newSrv, categoryId: e.target.value })}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      {data.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code}. {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={newSrv.title}
                      onChange={(e) => setNewSrv({ ...newSrv, title: e.target.value })}
                      placeholder="Service Title"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={newSrv.shortSummary}
                    onChange={(e) => setNewSrv({ ...newSrv, shortSummary: e.target.value })}
                    placeholder="Short one-line summary"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <textarea
                    rows={2}
                    required
                    value={newSrv.description}
                    onChange={(e) => setNewSrv({ ...newSrv, description: e.target.value })}
                    placeholder="Full service description"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-brand-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Add Service
                  </button>
                </form>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Service</th>
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 font-semibold">Visible</th>
                      <th className="px-4 py-3 font-semibold">Featured</th>
                      <th className="px-4 py-3 text-right font-semibold">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.services.map((s) => {
                      const cat = data.categories.find((c) => c.id === s.categoryId);
                      return (
                        <tr key={s.id}>
                          <td className="px-4 py-2.5 text-xs font-semibold text-brand-900">
                            {s.title}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-600">{cat?.name}</td>
                          <td className="px-4 py-2.5">
                            <button
                              type="button"
                              onClick={() => toggleServiceFlag(s, 'visible')}
                              className={`text-xs font-semibold ${
                                s.visible ? 'text-emerald-brand-700' : 'text-slate-400'
                              }`}
                            >
                              {s.visible ? 'Visible' : 'Hidden'}
                            </button>
                          </td>
                          <td className="px-4 py-2.5">
                            <button
                              type="button"
                              onClick={() => toggleServiceFlag(s, 'featured')}
                              className={`text-xs font-semibold ${
                                s.featured ? 'text-brand-700' : 'text-slate-400'
                              }`}
                            >
                              {s.featured ? 'Featured' : 'Standard'}
                            </button>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={async () => {
                                await apiRequest(`/api/admin/services/${s.id}`, {
                                  method: 'DELETE',
                                });
                                await loadOverview();
                                onCatalogChanged();
                              }}
                              className="text-xs font-semibold text-red-700 hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : section === 'knowledge' ? (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-brand-900">
                Adrisah Assistant Knowledge Base
              </h1>
              <form
                onSubmit={saveKnowledge}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={kbForm.topic}
                    onChange={(e) => setKbForm({ ...kbForm, topic: e.target.value })}
                    placeholder="Topic (e.g., Policies)"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={kbForm.title}
                    onChange={(e) => setKbForm({ ...kbForm, title: e.target.value })}
                    placeholder="Entry Title"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  value={kbForm.content}
                  onChange={(e) => setKbForm({ ...kbForm, content: e.target.value })}
                  placeholder="Approved factual answer used by Adrisah Assistant..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white"
                  >
                    {kbForm.id ? 'Update Entry' : 'Add Knowledge Entry'}
                  </button>
                  {kbForm.id && (
                    <button
                      type="button"
                      onClick={() => setKbForm({ id: '', topic: '', title: '', content: '' })}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>
              <div className="space-y-3">
                {data.chatbotKnowledge.map((kb) => (
                  <div
                    key={kb.id}
                    className="rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold text-brand-700">{kb.topic}</p>
                        <h3 className="mt-0.5 font-display text-base font-bold text-brand-900">
                          {kb.title}
                        </h3>
                        <p className="mt-1.5 text-sm text-slate-600">{kb.content}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setKbForm({
                            id: kb.id,
                            topic: kb.topic,
                            title: kb.title,
                            content: kb.content,
                          })
                        }
                        className="shrink-0 text-xs font-semibold text-brand-700 hover:underline"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : section === 'enquiries' ? (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-brand-900">
                Contact Enquiries &amp; Reviews
              </h1>
              <div className="space-y-3">
                {data.contactEnquiries.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    No contact form enquiries submitted yet.
                  </p>
                ) : (
                  data.contactEnquiries.map((enq) => (
                    <div
                      key={enq.id}
                      className="rounded-xl border border-slate-200 bg-white p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-brand-900">{enq.subject}</p>
                        <span className="text-xs text-slate-500 tabular-nums">
                          {formatDateTime(enq.createdAt)} · {enq.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {enq.name} · {enq.phone} · {enq.email}
                      </p>
                      <p className="mt-2 text-sm text-slate-700">{enq.message}</p>
                      {enq.status !== 'closed' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/api/admin/enquiries/${enq.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'closed' }),
                            });
                            await loadOverview();
                          }}
                          className="mt-3 text-xs font-semibold text-brand-700 hover:underline"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : section === 'notifications' ? (
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                <h1 className="font-display text-lg font-bold text-brand-900">
                  Administration Alerts
                </h1>
                {unreadNotifs > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest('/api/notifications/mark-read', { method: 'POST', body: '{}' });
                      await loadOverview();
                    }}
                    className="text-xs font-semibold text-brand-700 hover:underline"
                  >
                    Mark all as read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">No alerts yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {notifications.map((n) => (
                    <li
                      key={n.id}
                      className={`px-5 py-4 ${n.read ? 'bg-white' : 'bg-brand-50/40'}`}
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm font-semibold text-brand-900">{n.title}</p>
                        <span className="text-xs text-slate-400 tabular-nums">
                          {formatDateTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : section === 'settings' && settingsForm ? (
            <form
              onSubmit={saveSettings}
              className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h1 className="font-display text-2xl font-bold text-brand-900">
                Official Contact Information
              </h1>
              <p className="text-xs text-slate-500">
                Update the placeholders below with your verified promotional poster contact details. Changes appear live across the website and Adrisah Assistant.
              </p>
              <div>
                <label className="block text-xs font-semibold text-brand-900">
                  Phone Numbers (one per line)
                </label>
                <textarea
                  rows={2}
                  value={phonesText}
                  onChange={(e) => setPhonesText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-brand-900">
                    Official Email
                  </label>
                  <input
                    type="email"
                    required
                    value={settingsForm.contactEmail}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, contactEmail: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-900">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={settingsForm.whatsappNumber}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-900">
                  Office Address / Location
                </label>
                <input
                  type="text"
                  value={settingsForm.officeAddress}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, officeAddress: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-900">
                  Business Hours
                </label>
                <input
                  type="text"
                  value={settingsForm.businessHours}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, businessHours: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
              >
                Save Official Contacts
              </button>
            </form>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-5 py-4">
                <h1 className="font-display text-lg font-bold text-brand-900">
                  Administrative Activity Audit Logs
                </h1>
              </div>
              {data.activityLogs.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">No actions logged yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {data.activityLogs.map((log) => (
                    <li key={log.id} className="px-5 py-3 text-xs">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-mono font-semibold text-brand-900">
                          {log.action}
                        </span>
                        <span className="text-slate-400 tabular-nums">
                          {formatDateTime(log.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-slate-600">{log.details}</p>
                      <p className="mt-0.5 text-slate-400">By {log.adminEmail}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
