import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileCode2,
  Link2,
  Loader2,
  X,
} from 'lucide-react';
import { CODE_GS_SOURCE, DEPLOYMENT_STEPS } from '../data/codeGsTemplate';
import {
  APPS_SCRIPT_URL,
  getEffectiveAppsScriptUrl,
  setCustomAppsScriptUrl,
} from '../services/appsScript';
import { isValidAppsScriptUrl } from '../utils/optical';

interface AppsScriptGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUrlUpdated: () => void;
}

export function AppsScriptGuideModal({
  isOpen,
  onClose,
  onUrlUpdated,
}: AppsScriptGuideModalProps) {
  const [activeTab, setActiveTab] = useState<'connection' | 'code'>('connection');
  const [urlInput, setUrlInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [testStatus, setTestStatus] = useState<{
    type: 'idle' | 'testing' | 'success' | 'error';
    message?: string;
  }>({ type: 'idle' });

  useEffect(() => {
    if (!isOpen) return;
    const current = getEffectiveAppsScriptUrl();
    setUrlInput(current === 'YOUR_WEB_APP_URL_HERE' ? '' : current);
    setSaveFeedback(null);
    setTestStatus({ type: 'idle' });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(CODE_GS_SOURCE);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = CODE_GS_SOURCE;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2200);
  }

  function handleSaveUrl() {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setCustomAppsScriptUrl('');
      onUrlUpdated();
      setSaveFeedback('Cleared custom URL override. Using APPS_SCRIPT_URL constant.');
      return;
    }
    if (!isValidAppsScriptUrl(trimmed)) {
      setTestStatus({
        type: 'error',
        message: 'Enter a valid https://script.google.com/macros/s/.../exec URL.',
      });
      return;
    }
    setCustomAppsScriptUrl(trimmed);
    onUrlUpdated();
    setSaveFeedback('Web App URL saved in this browser.');
    setTestStatus({ type: 'idle' });
  }

  async function handleTestConnection() {
    const candidate = urlInput.trim();
    if (!isValidAppsScriptUrl(candidate)) {
      setTestStatus({
        type: 'error',
        message: 'Enter a valid https:// URL before testing.',
      });
      return;
    }

    setTestStatus({ type: 'testing' });
    try {
      const res = await fetch(candidate, { method: 'GET', redirect: 'follow' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { ok?: boolean; service?: string };
      if (data.ok) {
        setTestStatus({
          type: 'success',
          message: `Connected successfully (${data.service || 'Apps Script ready'}).`,
        });
      } else {
        throw new Error('Unexpected response payload.');
      }
    } catch (err) {
      setTestStatus({
        type: 'error',
        message:
          err instanceof Error
            ? `Connection failed: ${err.message}. Confirm deployment access is set to "Anyone".`
            : 'Connection failed.',
      });
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2
              id="setup-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              Google Apps Script Backend Setup
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Connect OptiTrack Rx to your Google Sheet via{' '}
              <span className="font-mono">Code.gs</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup modal"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 pt-3 border-b border-slate-200 flex items-center gap-2 bg-slate-50/70">
          <button
            type="button"
            onClick={() => setActiveTab('connection')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'connection'
                ? 'border-teal-600 text-teal-800 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Link2 className="w-4 h-4" aria-hidden="true" />
            Web App Connection
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('code')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'code'
                ? 'border-teal-600 text-teal-800 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileCode2 className="w-4 h-4" aria-hidden="true" />
            Code.gs & Deployment Steps
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {activeTab === 'connection' ? (
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="apps-script-url-input"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Deployed Google Apps Script Web App URL
                </label>
                <input
                  id="apps-script-url-input"
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                />
                <p className="text-xs text-slate-500 mt-1.5">
                  Default constant in <span className="font-mono">src/services/appsScript.ts</span>:{' '}
                  <span className="font-mono text-slate-700">{APPS_SCRIPT_URL}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveUrl}
                  className="h-10 px-4 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  Save Web App URL
                </button>
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testStatus.type === 'testing'}
                  className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  {testStatus.type === 'testing' ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  )}
                  Test GET Endpoint
                </button>
              </div>

              {saveFeedback && (
                <p className="text-xs font-medium text-teal-700">{saveFeedback}</p>
              )}

              {testStatus.type !== 'idle' && testStatus.message && (
                <div
                  role="status"
                  className={`rounded-lg border p-3 text-xs ${
                    testStatus.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  {testStatus.message}
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 space-y-2 text-xs text-slate-600 leading-relaxed">
                <p className="font-semibold text-slate-900">
                  Required Script Properties (Apps Script → Project Settings)
                </p>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                        <th className="py-2 px-3 font-medium">Property Key</th>
                        <th className="py-2 px-3 font-medium">Requirement</th>
                        <th className="py-2 px-3 font-medium">Purpose</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="py-2 px-3 font-mono text-slate-900">ADMIN_USER</td>
                        <td className="py-2 px-3">Required</td>
                        <td className="py-2 px-3">Administrator username (approves &amp; activates staff accounts)</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-mono text-slate-900">ADMIN_PASS</td>
                        <td className="py-2 px-3">Required</td>
                        <td className="py-2 px-3">Administrator password or numeric PIN</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-mono text-slate-900">ADMIN_EMAIL</td>
                        <td className="py-2 px-3">Optional</td>
                        <td className="py-2 px-3">Email notified whenever a new staff account registers</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-mono text-slate-900">TOKEN_SECRET</td>
                        <td className="py-2 px-3">Optional</td>
                        <td className="py-2 px-3">HMAC key for session tokens &amp; password hashing (auto-generated if omitted)</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-mono text-slate-900">SHEET_ID</td>
                        <td className="py-2 px-3">Optional</td>
                        <td className="py-2 px-3">Target Sheet ID if Code.gs is standalone</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <ol className="space-y-3">
                {DEPLOYMENT_STEPS.map((item) => (
                  <li
                    key={item.step}
                    className="flex items-start gap-3 text-sm text-slate-700"
                  >
                    <span className="font-mono text-xs font-semibold text-teal-700 pt-0.5 shrink-0">
                      {item.step}.
                    </span>
                    <div>
                      <p className="font-medium text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-800 font-mono">
                    Code.gs
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                        Copied Code.gs
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy Code.gs
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto max-h-72">
                  <code>{CODE_GS_SOURCE}</code>
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
