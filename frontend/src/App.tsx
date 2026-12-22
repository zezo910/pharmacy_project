import { useEffect, useState } from 'react';
import { SearchPage } from './pages/SearchPage.tsx';
import { TrackPage } from './pages/TrackPage.tsx';
import { PharmacistLoginPage } from './pages/PharmacistLoginPage.tsx';
import { PharmacistDashboardPage } from './pages/PharmacistDashboardPage.tsx';
import { CustomerAccountLink, CustomerAuthPage } from './features/customer-auth/CustomerAuthPage.tsx';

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

  return (
    <>
      <nav className="top-nav" style={{ flexWrap: 'wrap' }}>
        <a href="#search" className={page === 'search' ? 'active' : ''}>
          Find medicine
        </a>

        <a href="#track" className={page === 'track' ? 'active' : ''}>
          Track my reservation
        </a>

        <a
          href="#pharmacist"
          className={page === 'pharmacist' || page === 'pharmacy' ? 'active' : ''}
        >
          Pharmacist
        </a>
        <CustomerAccountLink />
      </nav>

      {page === 'search' && <SearchPage />}

      {page === 'track' && (
        <div className="app">
          <h1>Track your reservation</h1>
          <TrackPage />
        </div>
      )}

      {page === 'pharmacist' && <PharmacistLoginPage />}

      {page === 'pharmacy' && <PharmacistDashboardPage />}
    </>
  );
}

export default App;