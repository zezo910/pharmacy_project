import { useEffect, useState } from 'react';
import { SearchPage } from './pages/SearchPage.tsx';
import { TrackPage } from './pages/TrackPage.tsx';
import { PharmacistLoginPage } from './pages/PharmacistLoginPage.tsx';
import { PharmacistDashboardPage } from './pages/PharmacistDashboardPage.tsx';

type Page = 'search' | 'track' | 'pharmacist' | 'pharmacy';

function pageFromHash(): Page {
  const hash = window.location.hash;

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

  return (
    <>
      <nav className="top-nav">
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