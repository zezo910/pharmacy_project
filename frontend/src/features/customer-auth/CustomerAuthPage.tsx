import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { authenticate, loadCustomer, sessionExpiry, signOut } from './customer-api';
import type { Customer } from './customer-api';
import { Icon } from './Icon';
import './customer-auth.css';

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export function CustomerAccountLink() {
  const [expires, setExpires] = useState(sessionExpiry);
  useEffect(() => {
    if (!expires) return;
    const timer = window.setTimeout(() => setExpires(undefined), Math.max(0, expires - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expires]);
  return <a href="#customer">{expires ? 'My account' : 'Customer login'}</a>;
}

function AccountForm({ onSuccess }: { onSuccess: (customer: Customer) => void }) {
  const [creating, setCreating] = useState(false);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const name = String(form.get('name') ?? '').trim();
    if (creating && !name) return setError('Please enter your name.');
    if (creating && ([...password].length < 15 || !password.trim())) {
      return setError('Use a password with at least 15 characters.');
    }
    setError('');
    setBusy(true);
    try {
      const customer = await authenticate(creating ? 'register' : 'login',
        creating ? { email, password, name } : { email, password });
      onSuccess(customer);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function switchMode() {
    setCreating(!creating);
    setError('');
    setVisible(false);
  }

  return (
    <>
      <h1>{creating ? 'Create account' : 'Customer login'}</h1>
      <form onSubmit={submit} key={creating ? 'signup' : 'login'} aria-busy={busy}>
        {creating && (
          <div className="pl-field">
            <label htmlFor="pl-name">Full name</label>
            <div className="pl-input">
              <Icon name="person" />
              <input id="pl-name" name="name" placeholder="Your full name" autoComplete="name"
                maxLength={80} required readOnly={busy} />
            </div>
          </div>
        )}
        <div className="pl-field">
          <label htmlFor="pl-email">Email address</label>
          <div className="pl-input">
            <Icon name="email" />
            <input id="pl-email" name="email" type="email" placeholder="you@example.com"
              autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254}
              required readOnly={busy} />
          </div>
        </div>
        <div className="pl-field">
          <label htmlFor="pl-password">Password</label>
          <div className="pl-input">
            <Icon name="password" />
            <input id="pl-password" name="password" type={visible ? 'text' : 'password'}
              autoComplete={creating ? 'new-password' : 'current-password'}
              aria-describedby={creating ? 'pl-hint' : undefined}
              placeholder={creating ? 'Choose a password' : 'Enter your password'}
              minLength={creating ? 15 : 1} maxLength={128} required readOnly={busy} />
            <button type="button" className="pl-eye" aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible(!visible)}>
              <Icon name={visible ? 'hidden' : 'eye'} />
            </button>
          </div>
          {creating && <small id="pl-hint">Use at least 15 characters.</small>}
        </div>
        {error && <p className="pl-error" role="alert">{error}</p>}
        <button type="submit" className="pl-primary" disabled={busy}>
          {busy ? (creating ? 'Creating account…' : 'Signing in…') : (creating ? 'Create account' : 'Sign in')}
        </button>
      </form>
      <p className="pl-switch">
        {creating ? 'Already have an account?' : 'New to PharmaLink?'}{' '}
        <button type="button" disabled={busy} onClick={switchMode}>
          {creating ? 'Sign in' : 'Create an account'}
        </button>
      </p>
    </>
  );
}

export function CustomerAuthPage() {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [checking, setChecking] = useState(() => Boolean(sessionExpiry()));
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!checking) return;
    let active = true;
    loadCustomer().then((profile) => {
      if (active) setCustomer(profile);
    }).catch((err: unknown) => {
      if (active) {
        setNotice(errorMessage(err));
        setRetry(Boolean(sessionExpiry()));
      }
    }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [checking]);

  useEffect(() => {
    if (!customer) return;
    const timer = window.setTimeout(() => {
      setCustomer(null);
      setNotice('Your session ended. Please sign in again.');
    }, Math.max(0, (sessionExpiry() ?? 0) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [customer]);

  async function logout() {
    setLeaving(true);
    setNotice('');
    try {
      await signOut();
    } catch {
      setNotice('Signed out here. Could not confirm sign-out on the server.');
    } finally {
      setRetry(false);
      setCustomer(null);
      setLeaving(false);
    }
  }

  return (
    <main className="pl-account">
      <header className="pl-header">
        <a href="#search" className="pl-logo" aria-label="PharmaLink home">
          <span className="pl-symbol" aria-hidden="true" />
          <span>Pharma<span>Link</span></span>
        </a>
        <a href="#search" className="pl-back"><Icon name="back" />Back to search</a>
      </header>

      <section className="pl-panel" aria-label="Customer account">
        <div className="pl-content">
          {notice && <p className="pl-error" role="alert">{notice}</p>}
          {checking ? <p role="status">Checking your account…</p> : retry ? (
            <div className="pl-actions">
              <button className="pl-primary" onClick={() => {
                setNotice(''); setRetry(false); setChecking(true);
              }}>Try again</button>
              <button className="pl-link" onClick={logout} disabled={leaving}>Sign out</button>
            </div>
          ) : customer ? (
            <div className="pl-profile">
              <span className="pl-success"><Icon name="check" />Signed in</span>
              <h1>Welcome, <bdi>{customer.name}</bdi></h1>
              <p className="pl-subtitle">{customer.email}</p>
              <div className="pl-actions">
                <a className="pl-primary" href="#search">Find medicine <Icon name="next" /></a>
                <a className="pl-secondary" href="#track">Track my reservation</a>
                <button className="pl-link" onClick={logout} disabled={leaving}>
                  {leaving ? 'Signing out…' : 'Sign out'}
                </button>
              </div>
            </div>
          ) : (
            <AccountForm onSuccess={(profile) => { setNotice(''); setCustomer(profile); }} />
          )}
        </div>

        <footer className="pl-footer">
          <span>Are you a pharmacist?</span>
          <a href="#pharmacist">Pharmacist login</a>
        </footer>
      </section>
    </main>
  );
}
