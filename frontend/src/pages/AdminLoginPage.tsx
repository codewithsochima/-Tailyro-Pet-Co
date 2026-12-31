import { useState, type FormEvent } from 'react';
import { PawPrint, ShieldCheck, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { loginAdmin, type AdminUser } from '../services/adminAuthService';

type AdminLoginPageProps = {
  onLoginSuccess: (admin: AdminUser) => void;
};

export default function AdminLoginPage({
  onLoginSuccess,
}: AdminLoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const admin = await loginAdmin(email.trim(), password);
      onLoginSuccess(admin);
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : 'Unable to sign in. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-login-page">
      <style>{`
        .admin-login-page {
          min-height: 100vh;
          display: grid;
          place-items: center;
          padding: 28px 18px;
          background:
            radial-gradient(circle at 12% 10%, rgba(7, 84, 199, .10), transparent 34%),
            radial-gradient(circle at 88% 90%, rgba(255, 206, 54, .13), transparent 30%),
            #f4f7fc;
          color: #172b48;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .admin-login-card {
          width: min(100%, 440px);
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          padding: 38px;
          box-shadow: 0 22px 65px rgba(9, 43, 98, .10);
        }
        .admin-login-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 34px;
        }
        .admin-login-mark {
          width: 46px;
          height: 46px;
          display: grid;
          place-items: center;
          color: #fff;
          background: #0754c7;
          border-radius: 14px;
        }
        .admin-login-brand-name {
          color: #092b62;
          font-size: 23px;
          font-weight: 800;
          letter-spacing: -1px;
          line-height: 1;
        }
        .admin-login-brand-caption {
          margin-top: 5px;
          color: #718096;
          font-size: 10px;
          font-weight: 750;
          letter-spacing: 1.1px;
        }
        .admin-login-security {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 7px 10px;
          color: #0754c7;
          background: #e9f0ff;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 700;
          margin-bottom: 17px;
        }
        .admin-login-card h1 {
          margin: 0;
          color: #092b62;
          font-size: 28px;
          letter-spacing: -.9px;
          line-height: 1.2;
        }
        .admin-login-intro {
          margin: 10px 0 27px;
          color: #718096;
          font-size: 13px;
          line-height: 1.65;
        }
        .admin-login-field { margin-bottom: 18px; }
        .admin-login-field label {
          display: block;
          margin-bottom: 8px;
          color: #263b58;
          font-size: 12px;
          font-weight: 700;
        }
        .admin-login-input-wrap { position: relative; }
        .admin-login-input-icon {
          position: absolute;
          top: 50%;
          left: 13px;
          transform: translateY(-50%);
          color: #8a9ab0;
          pointer-events: none;
        }
        .admin-login-input {
          width: 100%;
          height: 47px;
          padding: 0 44px 0 40px;
          border: 1px solid #dce4ef;
          border-radius: 10px;
          outline: none;
          color: #172b48;
          background: #fff;
          font: inherit;
          font-size: 13px;
          transition: border-color .15s, box-shadow .15s;
        }
        .admin-login-input:focus {
          border-color: #0754c7;
          box-shadow: 0 0 0 3px rgba(7, 84, 199, .10);
        }
        .admin-login-input::placeholder { color: #a0acbc; }
        .admin-login-toggle {
          position: absolute;
          top: 50%;
          right: 10px;
          transform: translateY(-50%);
          width: 30px;
          height: 30px;
          display: grid;
          place-items: center;
          border: 0;
          border-radius: 7px;
          background: transparent;
          color: #718096;
          cursor: pointer;
        }
        .admin-login-toggle:hover { background: #f1f5fb; color: #0754c7; }
        .admin-login-error {
          margin: 0 0 17px;
          padding: 11px 12px;
          border: 1px solid #f3c6c6;
          border-radius: 9px;
          background: #fff5f5;
          color: #a52828;
          font-size: 12px;
          line-height: 1.5;
        }
        .admin-login-submit {
          width: 100%;
          height: 48px;
          margin-top: 5px;
          border: 0;
          border-radius: 10px;
          background: #0754c7;
          color: #fff;
          font: inherit;
          font-size: 13px;
          font-weight: 750;
          cursor: pointer;
          transition: background .15s, transform .15s;
        }
        .admin-login-submit:hover:not(:disabled) { background: #0646a8; }
        .admin-login-submit:active:not(:disabled) { transform: translateY(1px); }
        .admin-login-submit:disabled { opacity: .65; cursor: not-allowed; }
        .admin-login-footer {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 7px;
          margin-top: 25px;
          color: #8a97a9;
          font-size: 11px;
        }
        @media (max-width: 480px) {
          .admin-login-card { padding: 29px 22px; border-radius: 16px; }
          .admin-login-card h1 { font-size: 25px; }
        }
      `}</style>

      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <div className="admin-login-brand">
          <div className="admin-login-mark">
            <PawPrint size={27} strokeWidth={2.5} />
          </div>
          <div>
            <div className="admin-login-brand-name">tailyro</div>
            <div className="admin-login-brand-caption">STORE ADMINISTRATION</div>
          </div>
        </div>

        <div className="admin-login-security">
          <ShieldCheck size={14} />
          Secure administrator access
        </div>

        <h1 id="admin-login-title">Welcome back</h1>
        <p className="admin-login-intro">
          Sign in with your administrator account to manage your Tailyro store.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="admin-login-field">
            <label htmlFor="admin-email">Email address</label>
            <div className="admin-login-input-wrap">
              <Mail className="admin-login-input-icon" size={16} />
              <input
                id="admin-email"
                className="admin-login-input"
                type="email"
                autoComplete="username"
                placeholder="Enter your admin email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="admin-login-field">
            <label htmlFor="admin-password">Password</label>
            <div className="admin-login-input-wrap">
              <LockKeyhole className="admin-login-input-icon" size={16} />
              <input
                id="admin-password"
                className="admin-login-input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                disabled={loading}
              />
              <button
                className="admin-login-toggle"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <p className="admin-login-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="admin-login-submit"
            type="submit"
            disabled={loading || !email.trim() || !password}
          >
            {loading ? 'Signing in...' : 'Sign in to dashboard'}
          </button>
        </form>

        <div className="admin-login-footer">
          <ShieldCheck size={13} />
          Protected Tailyro administrator area
        </div>
      </section>
    </main>
  );
}
