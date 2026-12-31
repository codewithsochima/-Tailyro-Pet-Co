import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, PawPrint, ShieldCheck, UserRound } from 'lucide-react';
import {
  fetchCurrentCustomer,
  loginCustomer,
  loginCustomerWithGoogle,
  logoutCustomer,
  registerCustomer,
  type Customer,
} from '../services/customerAuthService';
import { fetchCustomerOrders, type CustomerOrder } from '../services/orderService';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: { theme: string; size: string; shape: string; width: number; text: string }
          ) => void;
        };
      };
    };
  }
}

type AuthMode = 'login' | 'register';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? '';

export default function CustomerAuthPage({ ordersOnly = false }: { ordersOnly?: boolean }) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const googleButtonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentCustomer()
      .then((current) => {
        if (!cancelled) setCustomer(current);
      })
      .catch(() => {
        if (!cancelled) setCustomer(null);
      })
      .finally(() => {
        if (!cancelled) setCheckingSession(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (ordersOnly && !checkingSession && !customer) {
      window.location.replace('/customer');
    }
  }, [ordersOnly, checkingSession, customer]);

  useEffect(() => {
    if (!customer) {
      setOrders([]);
      setOrdersError('');
      setOrdersLoading(false);
      return;
    }

    let cancelled = false;
    setOrdersLoading(true);
    setOrdersError('');

    fetchCustomerOrders()
      .then((customerOrders) => {
        if (!cancelled) setOrders(customerOrders);
      })
      .catch((err) => {
        if (!cancelled) {
          setOrdersError(err instanceof Error ? err.message : 'Unable to load your orders.');
        }
      })
      .finally(() => {
        if (!cancelled) setOrdersLoading(false);
      });

    return () => { cancelled = true; };
  }, [customer]);

  const handleGoogleCredential = useCallback(async (idToken: string) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const signedIn = await loginCustomerWithGoogle(idToken);
      setCustomer(signedIn);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleButtonRef.current || customer) return;
    let cancelled = false;
    const renderGoogleButton = () => {
      if (cancelled || !window.google || !googleButtonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          if (response.credential) void handleGoogleCredential(response.credential);
          else setError('Google did not return an identity token. Please try again.');
        },
      });
      googleButtonRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'rectangular',
        width: Math.max(240, Math.min(360, googleButtonRef.current.clientWidth || 320)),
        text: mode === 'register' ? 'signup_with' : 'signin_with',
      });
    };
    if (window.google) {
      renderGoogleButton();
    } else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-google-identity]');
      const script = existing ?? document.createElement('script');
      if (!existing) {
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.dataset.googleIdentity = 'true';
        document.head.appendChild(script);
      }
      script.addEventListener('load', renderGoogleButton);
    }
    return () => { cancelled = true; };
  }, [mode, customer, checkingSession, handleGoogleCredential]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (mode === 'register') {
      const parts = fullName.trim().split(/\s+/).filter(Boolean);
      if (parts.length < 2) {
        setError('Enter your first and last name.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Your passwords do not match.');
        return;
      }
      setBusy(true);
      try {
        const created = await registerCustomer({
          firstName: parts[0],
          lastName: parts.slice(1).join(' '),
          email: email.trim(),
          password,
          ...(phone.trim() ? { phone: phone.trim() } : {}),
        });
        setCustomer(created);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to create your account.');
      } finally {
        setBusy(false);
      }
      return;
    }
    setBusy(true);
    try {
      const signedIn = await loginCustomer(email.trim(), password);
      setCustomer(signedIn);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setError('');
    try {
      await logoutCustomer();
      setCustomer(null);
      setPassword('');
      setNotice('You have signed out successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign out.');
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setNotice('');
    setPassword('');
    setConfirmPassword('');
  };

  if (checkingSession) {
    return <main style={styles.page}><p style={styles.muted}>Checking your customer account...</p></main>;
  }

  return (
    <main style={styles.page}>
      <a href="/" style={styles.back}><ArrowLeft size={17} /> Back to shopping</a>
      <section style={styles.panel}>
        <a href="/" style={styles.brand} aria-label="Tailyro home">
          <span style={styles.brandIcon}><PawPrint size={24} /></span>
          <span>Tailyro<span style={{ color: '#e7b52d' }}>.</span></span>
        </a>

        {customer ? (
          <div style={styles.successArea}>
            <div style={styles.successIcon}><ShieldCheck size={30} /></div>
            <p style={styles.eyebrow}>{ordersOnly ? 'ORDER HISTORY' : 'CUSTOMER ACCOUNT'}</p>
            <h1 style={styles.heading}>{ordersOnly ? 'My Orders' : `Welcome, ${customer.firstName}!`}</h1>
            <p style={styles.description}>
              {ordersOnly ? 'View your previous purchases and order statuses.' : 'You are signed in to your Tailyro customer account.'}
            </p>
            {!ordersOnly && (
              <div style={styles.profile}>
                <div style={styles.profileRow}><span>Name</span><strong>{customer.firstName} {customer.lastName}</strong></div>
                <div style={styles.profileRow}><span>Email</span><strong>{customer.email}</strong></div>
                {customer.phone && <div style={styles.profileRow}><span>Phone</span><strong>{customer.phone}</strong></div>}
              </div>
            )}
            <section style={styles.ordersSection}>
              <h2 style={styles.ordersHeading}>{ordersOnly ? 'Order history' : 'Your orders'}</h2>
              {ordersLoading ? (
                <p style={styles.ordersMessage}>Loading your order history...</p>
              ) : ordersError ? (
                <p role="alert" style={styles.error}>{ordersError}</p>
              ) : orders.length === 0 ? (
                <p style={styles.ordersMessage}>You have no orders yet. Orders placed while signed in will appear here.</p>
              ) : (
                <div style={styles.ordersList}>
                  {orders.map((order) => (
                    <article key={order.id} style={styles.orderCard}>
                      <div style={styles.orderTop}>
                        <strong>#{order.orderNumber}</strong>
                        <span style={styles.orderStatus}>{order.status.replace(/_/g, ' ')}</span>
                      </div>
                      <p style={styles.orderDate}>{new Date(order.createdAt).toLocaleDateString()}</p>
                      <div style={styles.orderItems}>
                        {order.items.map((item) => (
                          <div key={item.id} style={styles.orderItem}>
                            <span>{item.productName} × {item.quantity}</span>
                            <strong>{order.currency} {Number(item.lineTotal).toFixed(2)}</strong>
                          </div>
                        ))}
                      </div>
                      <div style={styles.orderTotal}>
                        <span>Total · {order.paymentStatus.replace(/_/g, ' ')}</span>
                        <strong>{order.currency} {Number(order.total).toFixed(2)}</strong>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
            <a href="/" style={styles.primaryLink}>Continue shopping</a>
            {!ordersOnly && (
              <button type="button" onClick={() => void handleSignOut()} disabled={busy} style={styles.textButton}>
                {busy ? 'Signing out...' : 'Sign out'}
              </button>
            )}
          </div>
        ) : (
          <>
            <p style={styles.eyebrow}>WELCOME TO TAILYRO</p>
            <h1 style={styles.heading}>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
            <p style={styles.description}>
              {mode === 'login' ? 'Sign in to access your customer account.' : 'Join Tailyro to keep your customer account in one place.'}
            </p>

            <div style={styles.tabs}>
              <button type="button" onClick={() => switchMode('login')} style={mode === 'login' ? styles.activeTab : styles.tab}>Sign in</button>
              <button type="button" onClick={() => switchMode('register')} style={mode === 'register' ? styles.activeTab : styles.tab}>Create account</button>
            </div>

            {error && <p role="alert" style={styles.error}>{error}</p>}
            {notice && <p role="status" style={styles.notice}>{notice}</p>}

            <form onSubmit={handleSubmit} style={styles.form}>
              {mode === 'register' && (
                <>
                  <label style={styles.label}>Full name<input style={styles.input} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your first and last name" required /></label>
                  <label style={styles.label}>Phone number <span style={styles.optional}>(optional)</span><input style={styles.input} autoComplete="tel" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" /></label>
                </>
              )}
              <label style={styles.label}>Email address<input style={styles.input} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required /></label>
              <label style={styles.label}>Password
                <span style={styles.passwordWrap}>
                  <input style={{ ...styles.input, paddingRight: 46 }} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required minLength={12} maxLength={128} />
                  <button type="button" style={styles.eye} aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                </span>
              </label>
              {mode === 'register' && (
                <label style={styles.label}>Confirm password<input style={styles.input} type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Enter your password again" required minLength={12} maxLength={128} /></label>
              )}
              <button type="submit" disabled={busy} style={{ ...styles.submit, opacity: busy ? .7 : 1 }}>
                {busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
              </button>
            </form>

            <div style={styles.separator}><span />or<span /></div>
            {GOOGLE_CLIENT_ID ? (
              <div ref={googleButtonRef} style={styles.googleButton} />
            ) : (
              <p style={styles.googleSetup}>Google sign-in will appear after <code>VITE_GOOGLE_CLIENT_ID</code> is configured in the frontend environment.</p>
            )}
            <p style={styles.switchText}>
              {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <button type="button" style={styles.inlineButton} onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>
                {mode === 'login' ? 'Create one' : 'Sign in'}
              </button>
            </p>
          </>
        )}
      </section>
      <p style={styles.footer}><UserRound size={14} /> Customer accounts are separate from store administration.</p>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  page: { minHeight: '100vh', boxSizing: 'border-box', padding: '28px 18px 36px', background: 'linear-gradient(145deg, #f4f7fc 0%, #eef3fb 100%)', color: '#172b48', fontFamily: 'Manrope, Inter, ui-sans-serif, system-ui, sans-serif', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  back: { alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 8, color: '#31527e', textDecoration: 'none', fontSize: 13, fontWeight: 800, marginBottom: 22 },
  panel: { width: 'min(100%, 460px)', boxSizing: 'border-box', padding: '34px clamp(22px, 6vw, 42px)', border: '1px solid #e3eaf4', borderRadius: 18, background: '#fff', boxShadow: '0 18px 55px rgba(20, 48, 88, .09)' },
  brand: { display: 'inline-flex', alignItems: 'center', gap: 10, color: '#0754c7', textDecoration: 'none', fontSize: 25, fontWeight: 1000, letterSpacing: '-1px', marginBottom: 27 },
  brandIcon: { width: 42, height: 42, display: 'grid', placeItems: 'center', borderRadius: 12, background: '#eaf1ff' },
  eyebrow: { margin: '0 0 8px', color: '#0754c7', fontSize: 10, fontWeight: 900, letterSpacing: 1.5 },
  heading: { margin: 0, color: '#14243c', fontSize: 27, lineHeight: 1.2, letterSpacing: '-.8px' },
  description: { margin: '10px 0 23px', color: '#718096', fontSize: 13, lineHeight: 1.6 },
  tabs: { display: 'grid', gridTemplateColumns: '1fr 1fr', padding: 4, gap: 4, borderRadius: 9, background: '#f1f5fb', marginBottom: 20 },
  tab: { padding: '10px 8px', border: 0, borderRadius: 7, background: 'transparent', color: '#6d7d93', font: 'inherit', fontSize: 12, fontWeight: 800, cursor: 'pointer' },
  activeTab: { padding: '10px 8px', border: 0, borderRadius: 7, background: '#fff', color: '#0754c7', boxShadow: '0 1px 5px rgba(20,40,70,.1)', font: 'inherit', fontSize: 12, fontWeight: 900, cursor: 'pointer' },
  form: { display: 'grid', gap: 15 },
  label: { display: 'grid', gap: 7, color: '#30435e', fontSize: 12, fontWeight: 800 },
  optional: { color: '#8b98a9', fontWeight: 500 },
  input: { width: '100%', boxSizing: 'border-box', height: 45, padding: '0 13px', border: '1px solid #dce4ef', borderRadius: 8, outlineColor: '#0754c7', color: '#172b48', background: '#fff', font: 'inherit', fontSize: 13, fontWeight: 500 },
  passwordWrap: { position: 'relative', display: 'block' },
  eye: { position: 'absolute', top: 0, right: 4, height: 45, width: 40, display: 'grid', placeItems: 'center', border: 0, background: 'transparent', color: '#718096', cursor: 'pointer' },
  submit: { height: 47, marginTop: 3, border: 0, borderRadius: 8, background: '#0754c7', color: '#fff', font: 'inherit', fontSize: 13, fontWeight: 900, cursor: 'pointer' },
  separator: { display: 'flex', alignItems: 'center', gap: 12, margin: '21px 0 16px', color: '#98a3b2', fontSize: 11, fontWeight: 700 },
  googleButton: { display: 'flex', justifyContent: 'center', minHeight: 42 },
  googleSetup: { margin: 0, padding: 12, borderRadius: 8, background: '#f7f9fc', color: '#77869a', fontSize: 11, lineHeight: 1.6, textAlign: 'center' },
  switchText: { margin: '20px 0 0', color: '#77869a', fontSize: 12, textAlign: 'center' },
  inlineButton: { padding: 0, border: 0, background: 'transparent', color: '#0754c7', font: 'inherit', fontWeight: 900, cursor: 'pointer' },
  error: { margin: '0 0 14px', padding: 11, borderRadius: 8, background: '#fff0f0', color: '#a52b35', fontSize: 12, lineHeight: 1.5 },
  notice: { margin: '0 0 14px', padding: 11, borderRadius: 8, background: '#eff8f2', color: '#28623c', fontSize: 12 },
  muted: { margin: 'auto', color: '#68778b', fontSize: 13 },
  successArea: { textAlign: 'center' },
  successIcon: { width: 58, height: 58, display: 'grid', placeItems: 'center', margin: '0 auto 17px', borderRadius: '50%', background: '#eaf6ee', color: '#27804a' },
  profile: { margin: '22px 0', padding: '4px 14px', border: '1px solid #e5ebf3', borderRadius: 10, textAlign: 'left' },
  ordersSection: { margin: '0 0 20px', textAlign: 'left' },
  ordersHeading: { margin: '0 0 12px', color: '#172b48', fontSize: 16 },
  ordersMessage: { color: '#718096', fontSize: 12, lineHeight: 1.6 },
  ordersList: { display: 'grid', gap: 12 },
  orderCard: { padding: 13, border: '1px solid #e5ebf3', borderRadius: 10, background: '#fff' },
  orderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, color: '#172b48', fontSize: 12 },
  orderStatus: { color: '#31527e', background: '#edf3fc', borderRadius: 20, padding: '4px 8px', fontSize: 9, fontWeight: 800 },
  orderDate: { margin: '7px 0 10px', color: '#8793a3', fontSize: 10 },
  orderItems: { display: 'grid', gap: 7, padding: '9px 0', borderTop: '1px solid #edf1f6', borderBottom: '1px solid #edf1f6' },
  orderItem: { display: 'flex', justifyContent: 'space-between', gap: 10, color: '#52647d', fontSize: 10 },
  orderTotal: { display: 'flex', justifyContent: 'space-between', gap: 10, paddingTop: 10, color: '#172b48', fontSize: 11, fontWeight: 800 },
  profileRow: { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '12px 0', borderBottom: '1px solid #edf1f6', fontSize: 11 },
  primaryLink: { display: 'block', padding: 14, borderRadius: 8, background: '#0754c7', color: '#fff', textDecoration: 'none', fontSize: 13, fontWeight: 900 },
  textButton: { marginTop: 13, padding: 8, border: 0, background: 'transparent', color: '#66778e', font: 'inherit', fontSize: 12, fontWeight: 800, cursor: 'pointer' },
  footer: { display: 'flex', alignItems: 'center', gap: 7, margin: '18px 0 0', color: '#8190a3', fontSize: 10 },
};
