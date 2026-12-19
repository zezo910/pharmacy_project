import { useEffect, useState } from 'react';
import { SearchPage } from './pages/SearchPage.tsx';
import { TrackPage } from './pages/TrackPage.tsx';

type Page = 'search' | 'track';

// Small hash "router": #track opens the tracking page, anything else the search.
function pageFromHash(): Page {
  return window.location.hash === '#track' ? 'track' : 'search';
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
        <a href="#search" className={page === 'search' ? 'active' : ''}>Find medicine</a>
        <a href="#track" className={page === 'track' ? 'active' : ''}>Track my reservation</a>
      </nav>
      {page === 'search' ? (
        <SearchPage />
      ) : (
        <div className="app">
          <h1>Track your reservation</h1>
          <TrackPage />
        </div>
      )}
    </>
  );
}

export default App;
