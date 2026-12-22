import { CustomerAccountLink } from '../features/customer-auth/CustomerAuthPage.tsx';

type Active = 'search' | 'track' | 'pharmacist';

const links: { href: string; label: string; key: Active }[] = [
  { href: '#search', label: 'Find medicine', key: 'search' },
  { href: '#track', label: 'Track reservation', key: 'track' },
  { href: '#pharmacist', label: 'For pharmacists', key: 'pharmacist' },
];

// Site header: logo, main links and the customer account link.
export function AppHeader({ active }: { active: Active }) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <a href="#search" className="pl-logo site-logo" aria-label="PharmaLink home">
          <span className="pl-symbol" aria-hidden="true" />
          <span>
            Pharma<span>Link</span>
          </span>
        </a>

        <nav className="site-nav" aria-label="Main">
          {links.map((link) => (
            <a
              key={link.key}
              href={link.href}
              className={active === link.key ? 'active' : ''}
              aria-current={active === link.key ? 'page' : undefined}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="site-account">
          <CustomerAccountLink />
        </div>
      </div>
    </header>
  );
}
