import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { AuthActionResult, useFindBack } from '../context/FindBackContext';
import { BLUEPRINT_CONSTRAINTS } from '../types/findback';

export type AuthMode = 'login' | 'register';

interface AuthPanelProps {
  initialMode?: AuthMode;
  onAuthenticated?: (result: AuthActionResult) => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPanel({ initialMode = 'login', onAuthenticated }: AuthPanelProps) {
  const {
    authError,
    clearAuthError,
    loginWithEmail,
    registerWithEmail,
    signInWithGoogle,
    sendPasswordReset,
  } = useFindBack();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [forgotMode, setForgotMode] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [localError, setLocalError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setForgotMode(false);
    setLocalError(null);
    setResetSuccess(null);
    clearAuthError();
  }, [initialMode, clearAuthError]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setForgotMode(false);
    setLocalError(null);
    setResetSuccess(null);
    clearAuthError();
  };

  const activeError = localError || authError;

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    const cleanEmail = email.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setLocalError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginWithEmail(cleanEmail, password);
      if (res) {
        onAuthenticated?.(res);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    if (
      cleanName.length < BLUEPRINT_CONSTRAINTS.profile.displayNameMin ||
      cleanName.length > BLUEPRINT_CONSTRAINTS.profile.displayNameMax
    ) {
      setLocalError(
        `Full name must be between ${BLUEPRINT_CONSTRAINTS.profile.displayNameMin} and ${BLUEPRINT_CONSTRAINTS.profile.displayNameMax} characters.`
      );
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Password and confirm password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerWithEmail(cleanName, cleanEmail, password);
      if (res) {
        onAuthenticated?.(res);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setResetSuccess(null);
    clearAuthError();

    const cleanEmail = email.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setLocalError('Please enter the email address associated with your account.');
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordReset(cleanEmail);
      setResetSuccess(
        `Password reset instructions have been sent to ${cleanEmail}. Please check your inbox and spam folder.`
      );
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Unable to send password reset email.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    setLocalError(null);
    clearAuthError();
    setGoogleSubmitting(true);
    try {
      const res = await signInWithGoogle();
      if (res) {
        onAuthenticated?.(res);
      }
    } finally {
      setGoogleSubmitting(false);
    }
  };

  if (forgotMode) {
    return (
      <div>
        <button
          type="button"
          onClick={() => {
            setForgotMode(false);
            setLocalError(null);
            setResetSuccess(null);
            clearAuthError();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#0F2138] mb-5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Login</span>
        </button>

        <h2 className="text-xl font-bold text-[#0F2138] mb-1.5">Reset Your Password</h2>
        <p className="text-sm text-slate-600 mb-6">
          Enter your registered email address and Firebase will send you a password reset link.
        </p>

        {activeError && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {activeError}
          </div>
        )}

        {resetSuccess && (
          <div className="mb-4 p-3.5 rounded-lg bg-[#0D9488]/10 border border-[#0D9488]/25 text-xs text-[#0F2138] flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
            <span>{resetSuccess}</span>
          </div>
        )}

        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-xs font-semibold text-[#0F2138] mb-1.5">
              Email Address
            </label>
            <input
              id="reset-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-5 rounded-xl bg-[#0F2138] hover:bg-[#183252] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {submitting ? 'Sending Reset Link...' : 'Send Reset Link'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div>
      {/* Separated Login / Register Tabs */}
      <div
        role="tablist"
        aria-label="Authentication Options"
        className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-6"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          onClick={() => switchMode('login')}
          className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
            mode === 'login'
              ? 'bg-white text-[#0F2138] shadow-xs'
              : 'text-slate-600 hover:text-[#0F2138]'
          }`}
        >
          Login
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          onClick={() => switchMode('register')}
          className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
            mode === 'register'
              ? 'bg-[#0F2138] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0F2138]'
          }`}
        >
          Register
        </button>
      </div>

      {activeError && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 leading-relaxed"
        >
          {activeError}
        </div>
      )}

      {mode === 'login' ? (
        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-[#0F2138] mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="text-xs font-semibold text-[#0F2138]">
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setLocalError(null);
                  clearAuthError();
                }}
                className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#0F2138] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || googleSubmitting}
            className="w-full py-2.5 px-5 rounded-xl bg-[#0F2138] hover:bg-[#183252] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {submitting ? 'Logging in...' : 'Login'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div>
            <label htmlFor="register-name" className="block text-xs font-semibold text-[#0F2138] mb-1.5">
              Full Name
            </label>
            <input
              id="register-name"
              type="text"
              required
              autoComplete="name"
              maxLength={BLUEPRINT_CONSTRAINTS.profile.displayNameMax}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          <div>
            <label htmlFor="register-email" className="block text-xs font-semibold text-[#0F2138] mb-1.5">
              Email Address
            </label>
            <input
              id="register-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          <div>
            <label htmlFor="register-password" className="block text-xs font-semibold text-[#0F2138] mb-1.5">
              Password (minimum 6 characters)
            </label>
            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#0F2138] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="register-confirm-password"
              className="block text-xs font-semibold text-[#0F2138] mb-1.5"
            >
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="register-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#0F2138] cursor-pointer"
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || googleSubmitting}
            className="w-full py-2.5 px-5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
      )}

      {/* Divider */}
      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-medium text-slate-400">or</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      {/* Continue with Google (on both Login and Register screens) */}
      <button
        type="button"
        onClick={handleGoogleClick}
        disabled={submitting || googleSubmitting}
        className="w-full py-2.5 px-5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-60 text-[#0F2138] text-sm font-semibold transition-colors flex items-center justify-center gap-3 cursor-pointer"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        <span>{googleSubmitting ? 'Connecting with Google...' : 'Continue with Google'}</span>
      </button>

      <p className="mt-3 text-[11px] text-slate-500 leading-relaxed text-center">
        {mode === 'register'
          ? 'First-time Google users are automatically registered with 25 welcome points. Returning Google users sign in to their existing profile and keep their balance.'
          : 'Returning Google users log into their existing profile. First-time Google users are registered automatically with 25 welcome points.'}
      </p>
    </div>
  );
}
