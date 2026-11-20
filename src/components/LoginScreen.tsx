import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  FileCode2,
  Glasses,
  Loader2,
  Lock,
} from 'lucide-react';
import {
  getEffectiveAppsScriptUrl,
  loginWithAppsScript,
} from '../services/appsScript';
import type { AuthSession } from '../types/order';
import { isValidAppsScriptUrl } from '../utils/optical';

interface LoginScreenProps {
  onLoginSuccess: (session: AuthSession) => void;
  onOpenSetupGuide: () => void;
  urlVersion: number;
}

export function LoginScreen({
  onLoginSuccess,
  onOpenSetupGuide,
  urlVersion,
}: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Re-evaluate whenever urlVersion increments after user updates the Web App URL
  void urlVersion;
  const effectiveUrl = getEffectiveAppsScriptUrl();
  const isConfigured = isValidAppsScriptUrl(effectiveUrl);

  async function handleSubmit(e: FormEvent) {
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

  function handleLaunchPreview() {
    const previewSession: AuthSession = {
      token: `preview-${Date.now()}`,
      username: 'Preview Staff',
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

      <main className="w-full max-w-md mx-auto my-auto py-8">
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Glasses className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
                Staff Dispensary Login
              </h1>
              <p className="text-sm text-slate-500">
                Sign in to log prescription eyewear orders
              </p>
            </div>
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
                , or preview the portal locally.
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

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm transition-colors focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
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

          {!isConfigured && (
            <div className="mt-5 pt-5 border-t border-slate-200 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleLaunchPreview}
                className="w-full h-10 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                Preview Order Form Locally (No Google Sheets)
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="w-full max-w-md mx-auto text-center text-xs text-slate-500">
        {isConfigured ? (
          <span className="truncate block">
            Connected endpoint: <span className="font-mono">{new URL(effectiveUrl).host}</span>
          </span>
        ) : (
          <span>
            Credentials are verified server-side via Google Apps Script Properties.
          </span>
        )}
      </footer>
    </div>
  );
}
