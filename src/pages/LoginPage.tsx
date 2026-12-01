import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/api/client';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isServerWaking, setIsServerWaking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user, login, sessionExpiredMessage, clearSessionMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  React.useEffect(() => {
    if (user) {
      navigate('/map', { replace: true });
    }
  }, [user, navigate]);

  const fromLocation = (location.state as { from?: { pathname?: string } })?.from?.pathname || '/map';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsServerWaking(false);
    clearSessionMessage();

    if (!username.trim()) {
      setErrorMessage('Enter your username.');
      return;
    }
    if (!password) {
      setErrorMessage('Enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate(fromLocation, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'invalid_credentials') {
          setErrorMessage('Invalid username or password. Check your entries and try again.');
        } else if (err.code === 'user_inactive') {
          setErrorMessage('This account is inactive. Contact an administrator to restore access.');
        } else if (err.status === 429 || err.code === 'throttled') {
          setErrorMessage('Too many sign-in attempts. Wait a minute before trying again.');
        } else if (err.code === 'network_error' || err.code === 'request_timeout' || err.status === 0) {
          setIsServerWaking(true);
          setErrorMessage(
            err.message ||
              'Unable to reach the warehouse server. The server may be waking up from sleep. Wait about a minute and retry.'
          );
        } else {
          setErrorMessage(err.message || 'Sign in failed. Check your credentials and try again.');
        }
      } else {
        setIsServerWaking(true);
        setErrorMessage(
          'Unable to reach the warehouse server. The server may be waking up from sleep. Wait about a minute and retry.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto overflow-x-hidden bg-[var(--bg-canvas)]">
      <div className="grid min-h-full grid-cols-1 lg:grid-cols-[45%_55%]">
        {/* Left Brand Panel (45% desktop, compact top header on mobile) */}
        <div className="login-grid-bg flex flex-col justify-center bg-[var(--accent)] px-6 py-7 text-white lg:px-12 lg:py-12">
          <div className="max-w-md">
            <h1 className="text-[24px] sm:text-[28px] lg:text-[32px] font-semibold tracking-tight leading-tight text-white">
              Warehouse Management
            </h1>
            <p className="mt-2.5 text-[16px] lg:text-[18px] leading-relaxed text-white/90">
              Track pallets, shuttle status and stock levels across the 5x5 warehouse.
            </p>
          </div>
        </div>

        {/* Right Sign-in Form Panel */}
        <div className="flex items-center justify-center px-4 py-8 sm:px-8 lg:px-12">
          <div className="w-full max-w-[420px]">
            <div className="panel p-6 sm:p-8">
              <h2 className="text-[28px] font-semibold tracking-tight text-[var(--text-primary)] leading-tight">
                Sign in
              </h2>

              {/* Session Expired Note (icon-free bordered box) */}
              {sessionExpiredMessage && (
                <div
                  role="status"
                  className="mt-5 rounded-[4px] border border-[var(--warning-border)] bg-[var(--warning-soft)] p-3.5 text-[15px] text-[var(--warning-text)]"
                >
                  {sessionExpiredMessage}
                </div>
              )}

              {/* Error or Waking-Server Note (icon-free bordered box) */}
              {errorMessage && (
                <div
                  data-testid="login-error"
                  role="alert"
                  className={
                    isServerWaking
                      ? 'mt-5 rounded-[4px] border border-[var(--warning-border)] bg-[var(--warning-soft)] p-3.5 text-[15px] text-[var(--warning-text)]'
                      : 'mt-5 rounded-[4px] border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3.5 text-[15px] text-[var(--danger-text)]'
                  }
                >
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="username"
                    className="block text-[15px] font-semibold text-[var(--text-primary)] mb-1.5"
                  >
                    Username
                  </label>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    data-testid="login-username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={isSubmitting}
                    className="input-control h-12 font-mono text-[16px]"
                    placeholder="demo_technician"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="block text-[15px] font-semibold text-[var(--text-primary)] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      data-testid="login-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={isSubmitting}
                      className="input-control h-12 pr-12 font-mono text-[16px]"
                      placeholder="Enter password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Eye className="h-5 w-5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    data-testid="login-submit"
                    disabled={isSubmitting}
                    className="btn-base btn-primary h-12 w-full text-[16px]"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                        <span>Signing in...</span>
                      </>
                    ) : (
                      <span>Sign in</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
