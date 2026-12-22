import { BagIllustration } from './illustrations.tsx';

type Active = 'search' | 'track' | 'pharmacist';

const icons = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm10 17-4.35-4.35',
  track: 'M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11Zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  pharmacist: 'M4 21V8l8-5 8 5v13H4Zm6-9h4m-2-2v4M9 21v-4h6v4',
};

const links: { href: string; label: string; key: Active }[] = [
  { href: '#search', label: 'Find medicine', key: 'search' },
  { href: '#track', label: 'Track reservation', key: 'track' },
  { href: '#pharmacist', label: 'For pharmacists', key: 'pharmacist' },
];

// General, safe advice only. Not medical instructions.
const tips = [
  'Check the expiry date on the box before you use a medicine.',
  'Keep medicines in a cool, dry place away from children.',
  'Ask your pharmacist before you take two medicines together.',
];

function Icon({ d }: { d: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

// Left sidebar on wide screens: navigation, health tips and a partner card.
export function AppSidebar({ active }: { active: Active }) {
  return (
    <aside className="site-sidebar" aria-label="Sidebar">
      <nav className="side-nav" aria-label="Sections">
        <span className="side-title">Menu</span>
        {links.map((link) => (
          <a
            key={link.key}
            href={link.href}
            className={active === link.key ? 'active' : ''}
            aria-current={active === link.key ? 'page' : undefined}
          >
            <Icon d={icons[link.key]} />
            {link.label}
          </a>
        ))}
      </nav>

      <section className="side-tips" aria-labelledby="tips-title">
        <span className="side-title" id="tips-title">
          Health tips
        </span>
        <ul>
          {tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </section>

      {active !== 'pharmacist' && (
        <a href="#pharmacist" className="side-ad">
          <span className="side-ad-tag">For pharmacies</span>
          <div className="side-ad-art">
            <BagIllustration />
          </div>
          <strong>Bring your pharmacy online</strong>
          <span>Show your stock to nearby customers and manage reservations in one place.</span>
          <span className="side-ad-cta">Pharmacist sign in</span>
        </a>
      )}
    </aside>
  );
}
