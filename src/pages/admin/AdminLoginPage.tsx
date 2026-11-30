import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, ShieldAlert, Sparkles } from 'lucide-react';
import {
  DEMO_ADMIN_EMAIL,
  configureInitialAdmin,
  getConfiguredAdmin,
  getLoginCooldownRemainingSeconds,
  initializeDemoAdminCredentials,
  loginAdmin,
} from '../../lib/auth';
import { useStore } from '../../lib/storeContext';

interface AdminLoginPageProps {
  onLoginSuccess: () => void;
  onBackToStorefront: () => void;
}

export function AdminLoginPage({ onLoginSuccess, onBackToStorefront }: AdminLoginPageProps) {
  const { settings, refreshAdminSession } = useStore();

  const [mode, setMode] = useState<'login' | 'setup'>('login');
  const [hasConfiguredAdmin, setHasConfiguredAdmin] = useState<boolean>(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [setupName, setSetupName] = useState('Atelier Director');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState<number>(() => getLoginCooldownRemainingSeconds());

  useEffect(() => {
    let active = true;
    getConfiguredAdmin().then((cfg) => {
      if (!active) return;
      if (!cfg) {
        setHasConfiguredAdmin(false);
        setMode('setup');
      } else {
        setHasConfiguredAdmin(true);
        setEmail(cfg.email);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown(getLoginCooldownRemainingSeconds());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleLoadDemoAccount = async () => {
    setError(null);
    const demo = await initializeDemoAdminCredentials();
    setHasConfiguredAdmin(true);
    setMode('login');
    setEmail(demo.email);
    setPassword(demo.demoPasscode);
    setInfo(
      `Local demo admin initialized (${demo.email}). Click Sign In below to enter the dashboard.`,
    );
  };

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (password !== setupConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const res = await configureInitialAdmin({
      email,
      password,
      name: setupName,
      isDemo: false,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Unable to save admin credentials.');
      return;
    }

    setHasConfiguredAdmin(true);
    setMode('login');
    setSetupConfirmPassword('');
    setInfo('Admin credentials saved locally. Sign in with your configured email and password.');
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    const res = await loginAdmin({
      email,
      password,
      rememberMe,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Authentication failed.');
      if (res.cooldownSeconds) {
        setCooldown(res.cooldownSeconds);
      }
      return;
    }

    refreshAdminSession();
    onLoginSuccess();
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToStorefront}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded border border-outline-variant bg-surface-container-lowest font-label text-xs font-bold uppercase tracking-wider text-on-surface hover:border-primary hover:text-primary transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to {settings.storeName}</span>
        </button>

        <span className="font-label text-[11px] font-bold uppercase tracking-widest text-secondary">
          Protected Atelier Console
        </span>
      </div>

      <main className="w-full max-w-md mx-auto my-8 bg-surface-container-lowest border border-outline-variant rounded-lg shadow-xl p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex flex-col gap-1.5 text-center border-b border-outline-variant pb-4">
          <div className="w-11 h-11 rounded-full bg-primary text-on-primary inline-flex items-center justify-center mx-auto mb-1">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="font-label text-[11px] font-bold uppercase tracking-widest text-secondary">
            {settings.storeName} Admin
          </span>
          <h1 className="font-headline text-3xl font-semibold text-on-surface">
            {mode === 'setup' ? 'Initial Admin Setup' : 'Admin Sign In'}
          </h1>
          <p className="font-body text-xs text-on-surface-variant">
            {mode === 'setup'
              ? 'Configure local administrator credentials or load the local demo account.'
              : 'Enter your authorized administrator credentials to access store operations.'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded bg-surface-container-low border border-outline-variant">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-2 rounded font-label text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('setup');
              setError(null);
            }}
            className={`py-2 rounded font-label text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              mode === 'setup'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {hasConfiguredAdmin ? 'Reconfigure' : 'Initial Setup'}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded bg-error-container text-on-error-container px-3.5 py-2.5 text-xs font-body leading-relaxed"
          >
            {error}
          </div>
        )}

        {info && (
          <div
            role="status"
            className="rounded bg-secondary-container text-on-secondary-container px-3.5 py-2.5 text-xs font-body leading-relaxed"
          >
            {info}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Admin Email
              </span>
              <input
                type="text"
                inputMode="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={DEMO_ADMIN_EMAIL}
                className="rounded bg-surface-container-low border border-outline-variant px-3.5 py-2.5 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Admin Password
              </span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded bg-surface-container-low border border-outline-variant pl-3.5 pr-10 py-2.5 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary p-1 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-primary"
                />
                <span>Remember Me (7 days)</span>
              </label>

              {cooldown > 0 && (
                <span className="font-label text-[11px] font-bold text-error tabular-nums">
                  Locked: {cooldown}s
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || cooldown > 0}
              className="w-full py-3 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Verifying...' : 'Sign In to Dashboard'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSetupSubmit} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Administrator Name
              </span>
              <input
                type="text"
                required
                value={setupName}
                onChange={(e) => setSetupName(e.target.value)}
                placeholder="Atelier Director"
                className="rounded bg-surface-container-low border border-outline-variant px-3.5 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Admin Email
              </span>
              <input
                type="text"
                inputMode="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={DEMO_ADMIN_EMAIL}
                className="rounded bg-surface-container-low border border-outline-variant px-3.5 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Password (min 4 characters)
              </span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded bg-surface-container-low border border-outline-variant pl-3.5 pr-10 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary p-1 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Confirm Password
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={4}
                value={setupConfirmPassword}
                onChange={(e) => setSetupConfirmPassword(e.target.value)}
                className="rounded bg-surface-container-low border border-outline-variant px-3.5 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save Admin Credentials</span>
              </span>
            </button>
          </form>
        )}

        {/* Quick Local Demo Helper */}
        <div className="pt-3 border-t border-outline-variant flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleLoadDemoAccount}
            className="w-full py-2.5 px-3 rounded border border-outline-variant bg-surface-container-low font-label text-xs font-bold uppercase tracking-wider text-on-surface hover:border-primary hover:text-primary transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
            <span>Initialize Local Demo Admin</span>
          </button>

          <div className="flex items-start gap-2 rounded bg-surface-container-low p-3 border border-outline-variant">
            <ShieldAlert className="h-4 w-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
            <p className="font-body text-[11px] text-on-surface-variant leading-relaxed">
              Local-prototype session notice: Browser storage is intended strictly for local preview
              and testing. Production deployments require server-side authentication, HTTP-only
              cookies, password hashing, and protected API routes.
            </p>
          </div>
        </div>
      </main>

      <footer className="text-center font-body text-xs text-on-surface-variant">
        {settings.storeName} · Administrative Workspace
      </footer>
    </div>
  );
}
