import { useEffect, useState } from 'react';
import { SearchPage } from './pages/SearchPage.tsx';
import { TrackPage } from './pages/TrackPage.tsx';
import { PharmacistLoginPage } from './pages/PharmacistLoginPage.tsx';
import { PharmacistDashboardPage } from './pages/PharmacistDashboardPage.tsx';
import { CustomerAuthPage } from './features/customer-auth/CustomerAuthPage.tsx';
import { AppFooter } from './layout/AppFooter.tsx';
import { AppHeader } from './layout/AppHeader.tsx';
import { AppSidebar } from './layout/AppSidebar.tsx';
import { PromoBanner } from './layout/PromoBanner.tsx';
import { HowItWorks } from './layout/HowItWorks.tsx';
import './layout/leaflet-icons.ts';
import './styles/theme.css';
import './styles/sidebar-promo.css';

type Page = 'customer' | 'search' | 'track' | 'pharmacist' | 'pharmacy';

function pageFromHash(): Page {
  const hash = window.location.hash;

  if (hash === '#customer') return 'customer';
  if (hash === '#track') return 'track';
  if (hash === '#pharmacist') return 'pharmacist';

  if (hash === '#pharmacy') {
    return localStorage.getItem('pharmacistToken')
      ? 'pharmacy'
      : 'pharmacist';
  }

  return 'search';
}

function App() {
  const [page, setPage] = useState<Page>(pageFromHash);

  useEffect(() => {
    const onHashChange = () => setPage(pageFromHash());

    window.addEventListener('hashchange', onHashChange);

    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (page === 'customer') return <CustomerAuthPage />;

  const active = page === 'pharmacy' ? 'pharmacist' : page;

  return (
    <div className={`site page-${page}`}>
      <AppHeader active={active} />

      <div className="site-body">
        <AppSidebar active={active} />

        <main className="site-main">
          {page === 'search' && (
            <>
              <SearchPage />
              <PromoBanner />
              <HowItWorks />
            </>
          )}

          {page === 'track' && (
            <div className="app">
              <h1>Track your reservation</h1>
              <TrackPage />
            </div>
          )}

          {page === 'pharmacist' && <PharmacistLoginPage />}

          {page === 'pharmacy' && <PharmacistDashboardPage />}
        </main>
      </div>

      <AppFooter />
    </div>
  );
}

export default App;