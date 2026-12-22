import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import {
  loginWithEmail,
  mapAuthError,
  registerWithEmail,
  sendPasswordReset,
  signInWithGoogle,
  validateEmailAddress,
  validatePasswordStrength,
} from '../services/authService';
import { PrivacyPolicyPage } from './PrivacyPolicyPage';

type AuthMode = 'login' | 'register' | 'reset';

export function AuthPage() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (showPrivacy) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-4">
          <button
            type="button"
            onClick={() => setShowPrivacy(false)}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#0F2342] dark:text-slate-200 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Sign In</span>
          </button>
          <PrivacyPolicyPage />
        </div>
      </div>
    );
  }

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setSuccess(null);
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setSuccess(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const emailErr = validateEmailAddress(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    if (mode === 'reset') {
      setLoading(true);
      try {
        await sendPasswordReset(email);
        setSuccess(
          'Password reset instructions have been sent to your email address. Please check your inbox and spam folder.'
        );
      } catch (err) {
        setError(mapAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'register') {
      const trimmedName = fullName.trim();
      if (trimmedName.length < 2 || trimmedName.length > 120) {
        setError('Please enter your full name (2 to 120 characters).');
        return;
      }
      const pwdErr = validatePasswordStrength(password);
      if (pwdErr) {
        setError(pwdErr);
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter carefully.');
        return;
      }
      if (!acceptedTerms) {
        setError('Please accept the Terms and Privacy Policy to create an account.');
        return;
      }

      setLoading(true);
      try {
        await registerWithEmail({ fullName: trimmedName, email, password });
        setSuccess(
          'Account created successfully. A verification link has been sent to your email address.'
        );
      } catch (err) {
        setError(mapAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    // Login mode
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      await loginWithEmail({ email, password, rememberMe });
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] flex flex-col lg:flex-row">
      {/* Left Brand Column */}
      <div className="hidden lg:flex lg:w-[46%] bg-[#0F2342] text-white p-12 flex-col justify-between">
        <div>
          <div className="inline-flex items-center bg-white/95 rounded-lg px-3 py-2">
            <BrandLogo />
          </div>
          <h1 className="mt-10 font-display text-3xl xl:text-[36px] font-bold tracking-tight leading-tight">
            Plan Indian income taxes with clarity and control.
          </h1>
          <p className="mt-4 text-slate-300 text-base leading-relaxed max-w-md">
            Calculate FY 2025–26 liability deterministically across Old and New Regimes,
            optimise eligible deductions, review saved reports, and ask educational
            questions with Google Gemini.
          </p>
        </div>

        <div className="space-y-4 border-t border-white/15 pt-8">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-sm text-slate-200 leading-relaxed">
              Your financial records, calculation history, reports, and AI conversations
              are isolated to your account using Firebase Authentication and Firestore
              security rules.
            </p>
          </div>
          <p className="text-xs text-slate-400">
            Educational planning tool for FY 2025–26 (AY 2026–27). Not an official
            government tax filing portal.
          </p>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[440px] space-y-6">
          <div className="lg:hidden">
            <BrandLogo />
          </div>

          <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                {mode === 'login'
                  ? 'Sign in to your account'
                  : mode === 'register'
                    ? 'Create your account'
                    : 'Reset your password'}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                {mode === 'login'
                  ? 'Access your saved FY 2025–26 tax calculations, reports, and AI chats.'
                  : mode === 'register'
                    ? 'Start securely tracking your Indian income tax planning records.'
                    : 'Enter your registered email to receive a password reset link.'}
              </p>
            </div>

            {mode !== 'reset' && (
              <>
                <button
                  type="button"
                  onClick={() => void handleGoogleSignIn()}
                  disabled={googleLoading || loading}
                  className="w-full flex items-center justify-center gap-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors"
                >
                  {googleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                  )}
                  <span>Continue with Google</span>
                </button>

                <div className="relative flex items-center">
                  <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
                  <span className="px-3 text-xs text-slate-500 dark:text-slate-400">
                    or continue with email
                  </span>
                  <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
                </div>
              </>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/70 dark:bg-red-950/30 px-3.5 py-2.5 text-sm text-red-800 dark:text-red-200"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {success && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-900/70 dark:bg-emerald-950/30 px-3.5 py-2.5 text-sm text-emerald-800 dark:text-emerald-200"
              >
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                <p>{success}</p>
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    maxLength={120}
                    autoComplete="name"
                    placeholder="e.g., Priya Nair"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={200}
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
                />
              </div>

              {mode !== 'reset' && (
                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={
                        mode === 'register' ? 'new-password' : 'current-password'
                      }
                      placeholder={
                        mode === 'register'
                          ? 'At least 8 characters with letters & numbers'
                          : 'Enter your password'
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 pr-10 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="auth-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
                  />
                </div>
              )}

              {mode === 'login' && (
                <div className="flex items-center justify-between gap-2 text-sm">
                  <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-[#0F2342] focus:ring-[#0F2342]"
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="font-medium text-[#0F2342] dark:text-slate-200 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {mode === 'register' && (
                <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0F2342] focus:ring-[#0F2342]"
                  />
                  <span>
                    I accept the Terms of Use and{' '}
                    <button
                      type="button"
                      onClick={() => setShowPrivacy(true)}
                      className="font-semibold text-[#0F2342] dark:text-slate-200 underline underline-offset-2"
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] disabled:opacity-60 dark:bg-[#1E3A66] dark:hover:bg-[#274B82] px-4 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {mode === 'login'
                    ? 'Sign In'
                    : mode === 'register'
                      ? 'Create Account'
                      : 'Send Reset Link'}
                </span>
              </button>
            </form>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center text-sm text-slate-600 dark:text-slate-400">
              {mode === 'login' && (
                <p>
                  New to Tax Saving Assistant?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-semibold text-[#0F2342] dark:text-slate-100 hover:underline"
                  >
                    Create New Account
                  </button>
                </p>
              )}
              {mode === 'register' && (
                <p>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-semibold text-[#0F2342] dark:text-slate-100 hover:underline"
                  >
                    Sign In
                  </button>
                </p>
              )}
              {mode === 'reset' && (
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[#0F2342] dark:text-slate-100 hover:underline"
                >
                  Back to Sign In
                </button>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            <button
              type="button"
              onClick={() => setShowPrivacy(true)}
              className="hover:underline"
            >
              Privacy Policy &amp; Data Handling
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
