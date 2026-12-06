import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileCode2,
  Glasses,
  Loader2,
  Lock,
  UserPlus,
} from 'lucide-react';
import {
  getEffectiveAppsScriptUrl,
  loginWithAppsScript,
  registerWithAppsScript,
} from '../services/appsScript';
import type {
  AuthSession,
  RegistrationFormErrors,
  RegistrationFormInput,
} from '../types/order';
import { validateRegistrationForm } from '../utils/auth';
import { isValidAppsScriptUrl } from '../utils/optical';

interface LoginScreenProps {
  onLoginSuccess: (session: AuthSession) => void;
  onOpenSetupGuide: () => void;
  urlVersion: number;
}

type AuthMode = 'login' | 'register';

const INITIAL_REGISTER_FORM: RegistrationFormInput = {
  fullName: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const inputBaseClass =
  'w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm transition-colors focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20';

const inputErrorClass =
  'w-full h-11 px-3.5 rounded-lg border border-red-400 bg-red-50/30 text-slate-900 placeholder:text-slate-400 text-sm transition-colors focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/20';

export function LoginScreen({
  onLoginSuccess,
  onOpenSetupGuide,
  urlVersion,
}: LoginScreenProps) {
  const [authMode, setAuthMode] = useState<AuthMode>('login');

  // Sign-in state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Registration state
  const [regForm, setRegForm] = useState<RegistrationFormInput>(
    INITIAL_REGISTER_FORM,
  );
  const [regErrors, setRegErrors] = useState<RegistrationFormErrors>({});
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regSuccess, setRegSuccess] = useState<{
    username: string;
    message: string;
  } | null>(null);

  // Re-evaluate whenever urlVersion increments after user updates the Web App URL
  void urlVersion;
  const effectiveUrl = getEffectiveAppsScriptUrl();
  const isConfigured = isValidAppsScriptUrl(effectiveUrl);

  function switchMode(nextMode: AuthMode) {
    setAuthMode(nextMode);
    setErrorMessage(null);
    setRegErrors({});
    if (nextMode === 'register') {
      setRegSuccess(null);
    }
  }

  function updateRegField<K extends keyof RegistrationFormInput>(
    key: K,
    value: RegistrationFormInput[K],
  ) {
    setRegForm((prev) => ({ ...prev, [key]: value }));
    setRegErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    if (!username.trim() || !password) {
      setErrorMessage('Please enter both your staff username and password/PIN.');
      return;
    }

    setIsSubmitting(true);
    try {
      const session = await loginWithAppsScript(username, password);
      onLoginSuccess(session);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to authenticate with Google Apps Script.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    const validationErrors = validateRegistrationForm(regForm);
    if (Object.keys(validationErrors).length > 0) {
      setRegErrors(validationErrors);
      return;
    }

    setRegErrors({});
    setIsSubmitting(true);
    try {
      const result = await registerWithAppsScript(regForm);
      const createdUsername = result.username || regForm.username.trim();
      setRegSuccess({
        username: createdUsername,
        message:
          result.message ||
          'Registration submitted. Your account must be approved and activated by the administrator before you can sign in.',
      });
      setUsername(createdUsername);
      setPassword('');
      setRegForm(INITIAL_REGISTER_FORM);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to submit registration request.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleLaunchPreview() {
    const previewSession: AuthSession = {
      token: `preview-admin-${Date.now()}`,
      username: 'Preview Admin',
      role: 'admin',
      expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      mode: 'preview',
    };
    onLoginSuccess(previewSession);
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between px-4 py-8 sm:px-6">
      <div className="w-full max-w-md mx-auto flex items-center justify-between text-xs text-slate-500">
        <span className="font-display font-semibold text-slate-900 tracking-tight">
          OptiTrack Rx
        </span>
        <button
          type="button"
          onClick={onOpenSetupGuide}
          className="inline-flex items-center gap-1.5 text-teal-700 hover:text-teal-800 font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded px-1.5 py-1 whitespace-nowrap"
        >
          <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
          Apps Script Setup
        </button>
      </div>

      <main className="w-full max-w-md mx-auto my-auto py-6">
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Glasses className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
                {authMode === 'login'
                  ? 'Staff Dispensary Login'
                  : 'Request Staff Account'}
              </h1>
              <p className="text-sm text-slate-500">
                {authMode === 'login'
                  ? 'Sign in to log prescription eyewear orders'
                  : 'Register for portal access pending admin approval'}
              </p>
            </div>
          </div>

          {/* Auth Mode Switcher */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1 p-1 mb-5 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'login'}
              onClick={() => switchMode('login')}
              className={`h-9 rounded-md text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                authMode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'register'}
              onClick={() => switchMode('register')}
              className={`h-9 rounded-md text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                authMode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register Account
            </button>
          </div>

          {!isConfigured && (
            <div
              role="status"
              className="mb-5 rounded-lg bg-amber-50/80 p-3.5 text-xs text-amber-900 space-y-1.5"
            >
              <p className="font-medium text-amber-950">
                Google Apps Script Web App URL is not configured yet.
              </p>
              <p className="text-amber-800 leading-relaxed">
                Deploy <span className="font-mono font-medium">Code.gs</span> in
                Google Sheets and paste your Web App URL in{' '}
                <button
                  type="button"
                  onClick={onOpenSetupGuide}
                  className="font-medium underline text-amber-950 hover:text-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
                >
                  Apps Script Setup
                </button>
                , or test registration &amp; admin approval locally in Preview Mode.
              </p>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              <AlertCircle
                className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Staff Username
                </label>
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className={inputBaseClass}
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Password or PIN
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password or PIN"
                    className="w-full h-11 pl-3.5 pr-11 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm transition-colors focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Verifying with Google Sheets...
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    Sign In to Order Portal
                  </>
                )}
              </button>
            </form>
          ) : regSuccess ? (
            <div className="space-y-4">
              <div
                role="status"
                className="rounded-lg border border-teal-200 bg-teal-50/70 p-4 space-y-2"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-5 h-5 text-teal-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">
                      Registration Pending Approval
                    </p>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {regSuccess.message}
                    </p>
                    <p className="text-xs text-slate-600 pt-1">
                      Registered username:{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        {regSuccess.username}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
              >
                Back to Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3.5">
              <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                <Clock
                  className="w-4 h-4 text-teal-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  New accounts start as <strong className="text-slate-800">Pending</strong> and must be approved and activated by the administrator before signing in.
                </span>
              </div>

              <div>
                <label
                  htmlFor="reg-fullname"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-fullname"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  required
                  value={regForm.fullName}
                  onChange={(e) => updateRegField('fullName', e.target.value)}
                  placeholder="e.g. Rina Kusuma"
                  aria-invalid={Boolean(regErrors.fullName)}
                  className={regErrors.fullName ? inputErrorClass : inputBaseClass}
                />
                {regErrors.fullName && (
                  <p className="mt-1 text-xs text-red-600 font-medium">
                    {regErrors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reg-username"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Username <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={regForm.username}
                  onChange={(e) => updateRegField('username', e.target.value)}
                  placeholder="e.g. rina.optician"
                  aria-invalid={Boolean(regErrors.username)}
                  className={regErrors.username ? inputErrorClass : inputBaseClass}
                />
                {regErrors.username && (
                  <p className="mt-1 text-xs text-red-600 font-medium">
                    {regErrors.username}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Work Email <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={regForm.email}
                  onChange={(e) => updateRegField('email', e.target.value)}
                  placeholder="staff@eyewearclinic.com"
                  aria-invalid={Boolean(regErrors.email)}
                  className={regErrors.email ? inputErrorClass : inputBaseClass}
                />
                {regErrors.email && (
                  <p className="mt-1 text-xs text-red-600 font-medium">
                    {regErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Password or PIN <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    name="new-password"
                    type={showRegPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={regForm.password}
                    onChange={(e) => updateRegField('password', e.target.value)}
                    placeholder="Minimum 6 characters"
                    aria-invalid={Boolean(regErrors.password)}
                    className={`${
                      regErrors.password ? inputErrorClass : inputBaseClass
                    } pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label={
                      showRegPassword ? 'Hide registration password' : 'Show registration password'
                    }
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    {showRegPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {regErrors.password && (
                  <p className="mt-1 text-xs text-red-600 font-medium">
                    {regErrors.password}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reg-confirm-password"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Confirm Password or PIN <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-confirm-password"
                  name="confirm-password"
                  type={showRegPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={regForm.confirmPassword}
                  onChange={(e) =>
                    updateRegField('confirmPassword', e.target.value)
                  }
                  placeholder="Re-enter password or PIN"
                  aria-invalid={Boolean(regErrors.confirmPassword)}
                  className={
                    regErrors.confirmPassword ? inputErrorClass : inputBaseClass
                  }
                />
                {regErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600 font-medium">
                    {regErrors.confirmPassword}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Submitting Registration...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    Submit Registration for Approval
                  </>
                )}
              </button>
            </form>
          )}

          {!isConfigured && (
            <div className="mt-5 pt-5 border-t border-slate-200 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleLaunchPreview}
                className="w-full h-10 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                Preview Portal Locally as Admin (No Google Sheets)
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="w-full max-w-md mx-auto text-center text-xs text-slate-500">
        {isConfigured ? (
          <span className="truncate block">
            Connected endpoint:{' '}
            <span className="font-mono">{new URL(effectiveUrl).host}</span>
          </span>
        ) : (
          <span>
            Accounts are verified server-side via Google Apps Script and approved by the administrator.
          </span>
        )}
      </footer>
    </div>
  );
}
