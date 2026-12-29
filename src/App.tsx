import { useEffect, useState } from 'react';
import type {
  CustomerReview,
  PublicUser,
  ServiceCategory,
  ServiceItem,
  SiteSettings,
} from './shared/types.ts';
import { apiRequest, setAuthToken } from './lib/api.ts';
import { Navbar, type AppView } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './components/HomePage.tsx';
import { AboutPage, ContactPage, FaqPage, HowItWorksPage } from './components/InfoPages.tsx';
import { ServiceDetailPage, ServicesDirectory } from './components/ServicesDirectory.tsx';
import { RequestServiceModal } from './components/RequestServiceModal.tsx';
import {
  AdminLoginView,
  LoginView,
  RegisterCustomerView,
  RegisterProviderView,
} from './components/AuthViews.tsx';
import { CustomerDashboard } from './components/CustomerDashboard.tsx';
import { ProviderDashboard } from './components/ProviderDashboard.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { FloatingWidgets } from './components/AdrisahAssistant.tsx';
import { LogoIntro3D } from './components/LogoIntro3D.tsx';

const FALLBACK_SETTINGS: SiteSettings = {
  contactPhones: ['0952683929', '0950105569'],
  contactEmail: 'adrisahsolutions@gmail.com',
  whatsappNumber: '+260952683929',
  officeAddress: 'Lusaka, Zambia',
  businessHours: 'Monday – Saturday, 08:00 – 17:30 CAT',
  socialLinks: { facebook: '', instagram: '', linkedin: '' },
  companyIntro:
    'Adrisah Solutions is a technology-enabled Zambian service intermediary connecting homes and organizations with vetted independent specialists.',
  missionStatement:
    'To simplify access to reliable services across Zambia while creating consistent, structured opportunities for skilled independent providers.',
};

const VALID_VIEWS = new Set<AppView>([
  'home',
  'about',
  'services',
  'how-it-works',
  'faq',
  'contact',
  'login',
  'register-customer',
  'register-provider',
  'admin-login',
]);

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [user, setUser] = useState<PublicUser | null>(null);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(FALLBACK_SETTINGS);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);

  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestPreset, setRequestPreset] = useState<{
    categoryId?: string;
    serviceId?: string;
  }>({});
  const [dashboardRefresh, setDashboardRefresh] = useState(0);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [requestSubmittedInModal, setRequestSubmittedInModal] = useState(false);

  async function loadCatalog() {
    setCatalogError('');
    try {
      const res = await apiRequest<{
        categories: ServiceCategory[];
        services: ServiceItem[];
        reviews: CustomerReview[];
        siteSettings: SiteSettings;
      }>('/api/public/catalog');
      setCategories(res.categories);
      setServices(res.services);
      setReviews(res.reviews);
      setSiteSettings(res.siteSettings);
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : 'Unable to load services catalog.');
    } finally {
      setCatalogLoading(false);
    }
  }

  useEffect(() => {
    void loadCatalog();
    // Always open on the Home page first after the intro; subsequent tab navigation uses hashes
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '') as AppView;
      if (!hash) {
        setView('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (VALID_VIEWS.has(hash)) {
        setView(hash);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function navigate(nextView: AppView) {
    setView(nextView);
    if (VALID_VIEWS.has(nextView)) {
      window.location.hash = nextView === 'home' ? '' : `#/${nextView}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenRequestModal(categoryId?: string, serviceId?: string) {
    setRequestPreset({ categoryId, serviceId });
    setRequestSubmittedInModal(false);
    setRequestModalOpen(true);
  }

  function handleAuthSuccess(loggedInUser: PublicUser) {
    setUser(loggedInUser);
    if (!requestModalOpen) {
      if (loggedInUser.role === 'admin') navigate('admin-dashboard');
      else if (loggedInUser.role === 'provider') navigate('provider-dashboard');
      else navigate('customer-dashboard');
    }
  }

  function handleLogout() {
    setAuthToken(null);
    setUser(null);
    navigate('home');
  }

  const activeService = services.find((s) => s.id === selectedServiceId);
  const activeServiceCategory = activeService
    ? categories.find((c) => c.id === activeService.categoryId)
    : undefined;

  const isDashboardView =
    view === 'customer-dashboard' ||
    view === 'provider-dashboard' ||
    view === 'admin-dashboard';

  return (
    <div className="flex min-h-screen flex-col bg-white text-brand-900">
      {showIntro && (
        <LogoIntro3D
          onFinish={() => {
            setShowIntro(false);
            setView('home');
            window.scrollTo({ top: 0 });
          }}
        />
      )}
      <Navbar
        currentView={view}
        user={user}
        siteSettings={siteSettings}
        onNavigate={navigate}
        onOpenRequestModal={handleOpenRequestModal}
        onLogout={handleLogout}
      />

      {catalogError && (
        <div className="border-b border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-800">
          {catalogError}{' '}
          <button
            type="button"
            onClick={() => void loadCatalog()}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      <main className="flex-1">
        {catalogLoading ? (
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="h-10 w-2/3 animate-pulse rounded-lg bg-slate-100" />
            <div className="mt-6 h-80 animate-pulse rounded-2xl bg-slate-100" />
          </div>
        ) : view === 'home' ? (
          <HomePage
            categories={categories}
            services={services}
            reviews={reviews}
            onSelectCategory={(catId) => {
              setSelectedCategoryId(catId);
              navigate('services');
            }}
            onSelectService={(srvId) => {
              setSelectedServiceId(srvId);
              navigate('service-detail');
            }}
            onOpenRequestModal={handleOpenRequestModal}
            onNavigateProviders={() => navigate('register-provider')}
            onNavigateServices={() => {
              setSelectedCategoryId(null);
              navigate('services');
            }}
            onNavigateHowItWorks={() => navigate('how-it-works')}
          />
        ) : view === 'about' ? (
          <AboutPage
            siteSettings={siteSettings}
            onOpenRequestModal={() => handleOpenRequestModal()}
            onNavigateProviders={() => navigate('register-provider')}
            onNavigateServices={() => {
              setSelectedCategoryId(null);
              navigate('services');
            }}
          />
        ) : view === 'how-it-works' ? (
          <HowItWorksPage
            onOpenRequestModal={() => handleOpenRequestModal()}
            onNavigateProviders={() => navigate('register-provider')}
            onNavigateFaq={() => navigate('faq')}
          />
        ) : view === 'faq' ? (
          <FaqPage
            onOpenRequestModal={() => handleOpenRequestModal()}
            onNavigateContact={() => navigate('contact')}
          />
        ) : view === 'contact' ? (
          <ContactPage
            siteSettings={siteSettings}
            onNavigateFaq={() => navigate('faq')}
          />
        ) : view === 'services' ? (
          <ServicesDirectory
            categories={categories}
            services={services}
            initialCategoryId={selectedCategoryId}
            onSelectService={(srvId) => {
              setSelectedServiceId(srvId);
              navigate('service-detail');
            }}
            onOpenRequestModal={handleOpenRequestModal}
          />
        ) : view === 'service-detail' && activeService ? (
          <ServiceDetailPage
            service={activeService}
            category={activeServiceCategory}
            siteSettings={siteSettings}
            onBack={() => navigate('services')}
            onOpenRequestModal={handleOpenRequestModal}
            onNavigateContact={() => navigate('contact')}
          />
        ) : view === 'login' ? (
          <LoginView
            onSuccess={handleAuthSuccess}
            onSwitchView={(v) => navigate(v)}
          />
        ) : view === 'register-customer' ? (
          <RegisterCustomerView
            onSuccess={handleAuthSuccess}
            onSwitchView={(v) => navigate(v)}
          />
        ) : view === 'register-provider' ? (
          <RegisterProviderView
            categories={categories}
            onSuccess={handleAuthSuccess}
            onSwitchView={(v) => navigate(v)}
          />
        ) : view === 'admin-login' ? (
          <AdminLoginView
            onSuccess={handleAuthSuccess}
            onSwitchView={(v) => navigate(v)}
          />
        ) : view === 'customer-dashboard' && user?.role === 'customer' ? (
          <CustomerDashboard
            user={user}
            onUserUpdated={setUser}
            onOpenRequestModal={() => handleOpenRequestModal()}
            onBrowseServices={() => {
              setSelectedCategoryId(null);
              navigate('services');
            }}
            onOpenAssistant={() => setAssistantOpen(true)}
            onLogout={handleLogout}
            refreshTrigger={dashboardRefresh}
          />
        ) : view === 'provider-dashboard' && user?.role === 'provider' ? (
          <ProviderDashboard
            user={user}
            onUserUpdated={setUser}
            onLogout={handleLogout}
          />
        ) : view === 'admin-dashboard' && user?.role === 'admin' ? (
          <AdminDashboard
            user={user}
            onLogout={handleLogout}
            onCatalogChanged={() => void loadCatalog()}
          />
        ) : (
          <LoginView
            onSuccess={handleAuthSuccess}
            onSwitchView={(v) => navigate(v)}
          />
        )}
      </main>

      {!isDashboardView && (
        <Footer
          siteSettings={siteSettings}
          onNavigate={navigate}
          onOpenRequestModal={() => handleOpenRequestModal()}
        />
      )}

      {requestModalOpen && (
        <RequestServiceModal
          isOpen={requestModalOpen}
          categories={categories}
          services={services}
          initialCategoryId={requestPreset.categoryId}
          initialServiceId={requestPreset.serviceId}
          user={user}
          onAuthSuccess={(u) => setUser(u)}
          onClose={() => {
            setRequestModalOpen(false);
            if (requestSubmittedInModal && user?.role === 'customer') {
              navigate('customer-dashboard');
            }
            setRequestSubmittedInModal(false);
          }}
          onRequestCreated={() => {
            setRequestSubmittedInModal(true);
            setDashboardRefresh((n) => n + 1);
          }}
        />
      )}

      {view !== 'admin-dashboard' && view !== 'provider-dashboard' && (
        <FloatingWidgets
          whatsappNumber={siteSettings.whatsappNumber}
          open={assistantOpen}
          onToggle={setAssistantOpen}
        />
      )}
    </div>
  );
}
