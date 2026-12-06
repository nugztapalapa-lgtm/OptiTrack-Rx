/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { LogOut } from 'lucide-react';
import { AccountApprovalsView } from './components/AccountApprovalsView';
import { AppsScriptGuideModal } from './components/AppsScriptGuideModal';
import { LoginScreen } from './components/LoginScreen';
import { OrderForm } from './components/OrderForm';
import { PostSubmissionModal } from './components/PostSubmissionModal';
import { SessionOrdersView } from './components/SessionOrdersView';
import {
  APPS_SCRIPT_URL,
  clearSession,
  fetchStaffAccounts,
  getStoredSession,
  submitOrderToAppsScript,
  updateStaffAccountStatus,
} from './services/appsScript';
import type {
  AccountStatus,
  AuthSession,
  OrderFormErrors,
  OrderFormState,
  StaffAccount,
  SubmittedOrderRecord,
} from './types/order';
import { countPendingAccounts } from './utils/auth';
import {
  buildLabSpecSheet,
  calculatePricing,
  createInitialOrderForm,
  generateOrderId,
  validateOrderForm,
} from './utils/optical';

// Re-export APPS_SCRIPT_URL for convenient configuration visibility
export { APPS_SCRIPT_URL };

type ActiveTab = 'entry' | 'history' | 'accounts';

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(() =>
    getStoredSession(),
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('entry');
  const [form, setForm] = useState<OrderFormState>(() =>
    createInitialOrderForm(),
  );
  const [errors, setErrors] = useState<OrderFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sessionOrders, setSessionOrders] = useState<SubmittedOrderRecord[]>(
    [],
  );
  const [modalRecord, setModalRecord] = useState<SubmittedOrderRecord | null>(
    null,
  );
  const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);
  const [urlVersion, setUrlVersion] = useState(0);

  // Admin account approval state
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>([]);
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(false);
  const [accountsError, setAccountsError] = useState<string | null>(null);
  const [busyAccountUsername, setBusyAccountUsername] = useState<string | null>(
    null,
  );

  const isAdmin = session?.role === 'admin';
  const pendingAccountsCount = countPendingAccounts(staffAccounts);

  const loadAccounts = useCallback(async (activeSession: AuthSession) => {
    if (activeSession.role !== 'admin') return;
    setIsLoadingAccounts(true);
    setAccountsError(null);
    try {
      const list = await fetchStaffAccounts(activeSession);
      setStaffAccounts(list);
    } catch (err) {
      const code = (err as Error & { code?: string })?.code;
      if (code === 'UNAUTHORIZED') {
        clearSession();
        setSession(null);
        return;
      }
      setAccountsError(
        err instanceof Error
          ? err.message
          : 'Unable to load registered staff accounts.',
      );
    } finally {
      setIsLoadingAccounts(false);
    }
  }, []);

  useEffect(() => {
    if (session?.role === 'admin') {
      void loadAccounts(session);
    } else {
      setStaffAccounts([]);
      setAccountsError(null);
    }
  }, [session, loadAccounts]);

  function handleLoginSuccess(nextSession: AuthSession) {
    setSession(nextSession);
    setActiveTab('entry');
    setSubmitError(null);
  }

  function handleLogout() {
    clearSession();
    setSession(null);
    setActiveTab('entry');
    setForm(createInitialOrderForm());
    setErrors({});
    setSubmitError(null);
    setModalRecord(null);
    setStaffAccounts([]);
    setAccountsError(null);
  }

  async function handleUpdateAccountStatus(
    targetUsername: string,
    status: AccountStatus,
  ) {
    if (!session || session.role !== 'admin') return;
    setBusyAccountUsername(targetUsername);
    setAccountsError(null);
    try {
      const updated = await updateStaffAccountStatus(
        session,
        targetUsername,
        status,
      );
      setStaffAccounts((prev) =>
        prev.map((acc) =>
          acc.username.toLowerCase() === updated.username.toLowerCase()
            ? updated
            : acc,
        ),
      );
    } catch (err) {
      const code = (err as Error & { code?: string })?.code;
      if (code === 'UNAUTHORIZED') {
        clearSession();
        setSession(null);
        return;
      }
      setAccountsError(
        err instanceof Error
          ? err.message
          : 'Unable to update staff account status.',
      );
    } finally {
      setBusyAccountUsername(null);
    }
  }

  function handleClearError(field: keyof OrderFormErrors) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleRegenerateOrderId() {
    setForm((prev) => ({
      ...prev,
      orderId: generateOrderId(),
    }));
  }

  function handleResetForm() {
    setForm(createInitialOrderForm());
    setErrors({});
    setSubmitError(null);
  }

  function handleNewOrderFromModal() {
    setModalRecord(null);
    handleResetForm();
    setActiveTab('entry');
  }

  async function handleSubmitOrder(e: FormEvent) {
    e.preventDefault();
    if (!session) return;

    setSubmitError(null);
    const validationErrors = validateOrderForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const response = await submitOrderToAppsScript(session, form);
      const pricing = calculatePricing(form.salePrice, form.cogs);
      const labSpecText = buildLabSpecSheet(form);

      const record: SubmittedOrderRecord = {
        order: structuredClone(form),
        pricing,
        labSpecText,
        submittedAt: response.timestamp || new Date().toISOString(),
        rowNumber: response.rowNumber,
        mode: session.mode,
      };

      setSessionOrders((prev) => [record, ...prev]);
      setModalRecord(record);
    } catch (err) {
      const code = (err as Error & { code?: string })?.code;
      if (code === 'UNAUTHORIZED') {
        clearSession();
        setSession(null);
        return;
      }
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while saving the order.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!session) {
    return (
      <>
        <LoginScreen
          onLoginSuccess={handleLoginSuccess}
          onOpenSetupGuide={() => setIsSetupModalOpen(true)}
          urlVersion={urlVersion}
        />
        <AppsScriptGuideModal
          isOpen={isSetupModalOpen}
          onClose={() => setIsSetupModalOpen(false)}
          onUrlUpdated={() => setUrlVersion((v) => v + 1)}
        />
      </>
    );
  }

  const pageHeading =
    activeTab === 'entry'
      ? 'New Eyewear Order Entry'
      : activeTab === 'history'
        ? 'Session Order Log'
        : 'Staff Account Approvals';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* 3-Zone Top Navigation Bar */}
      <header className="sm:sticky sm:top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#order-entry"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('entry');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
          >
            OptiTrack Rx
          </a>

          {/* Zone 2: Clean Single-Line Nav Links (Desktop & Tablet) */}
          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex items-center gap-7 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveTab('entry')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                activeTab === 'entry'
                  ? 'border-teal-700 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Order Entry
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                activeTab === 'history'
                  ? 'border-teal-700 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Session Log ({sessionOrders.length})
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('accounts');
                  void loadAccounts(session);
                }}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  activeTab === 'accounts'
                    ? 'border-teal-700 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Accounts
                {pendingAccountsCount > 0 ? ` (${pendingAccountsCount})` : ''}
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsSetupModalOpen(true)}
              className="py-1 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              Apps Script Setup
            </button>
          </nav>

          {/* Zone 3: Primary Action (Logout) */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip (< 640px) */}
        <nav
          aria-label="Mobile navigation"
          className="sm:hidden border-t border-slate-100 px-4 flex items-center justify-between gap-3 text-xs font-medium bg-slate-50/70 overflow-x-auto"
        >
          <button
            type="button"
            onClick={() => setActiveTab('entry')}
            className={`py-2.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'entry'
                ? 'border-teal-700 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600'
            }`}
          >
            Order Entry
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-2.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'history'
                ? 'border-teal-700 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600'
            }`}
          >
            Log ({sessionOrders.length})
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('accounts');
                void loadAccounts(session);
              }}
              className={`py-2.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'accounts'
                  ? 'border-teal-700 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-600'
              }`}
            >
              Accounts
              {pendingAccountsCount > 0 ? ` (${pendingAccountsCount})` : ''}
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsSetupModalOpen(true)}
            className="py-2.5 border-b-2 border-transparent text-slate-600 whitespace-nowrap shrink-0"
          >
            Setup
          </button>
        </nav>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {pageHeading}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Signed in as{' '}
              <span className="font-medium text-slate-700">
                {session.username}
              </span>
              <span className="ml-1.5 text-xs text-slate-500">
                ({session.role === 'admin' ? 'Administrator' : 'Staff'})
              </span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              {session.mode === 'preview' ? (
                <span>
                  Local Preview Mode (not connected to Google Sheets) —{' '}
                  <button
                    type="button"
                    onClick={() => setIsSetupModalOpen(true)}
                    className="text-teal-700 font-medium underline hover:text-teal-800"
                  >
                    Connect Web App URL
                  </button>
                </span>
              ) : (
                <span>Connected to Google Sheets via Apps Script</span>
              )}
            </p>
          </div>
        </div>

        {activeTab === 'entry' ? (
          <OrderForm
            form={form}
            errors={errors}
            isSubmitting={isSubmitting}
            submitError={submitError}
            onChange={setForm}
            onClearError={handleClearError}
            onRegenerateOrderId={handleRegenerateOrderId}
            onResetForm={handleResetForm}
            onSubmit={handleSubmitOrder}
          />
        ) : activeTab === 'history' ? (
          <SessionOrdersView
            records={sessionOrders}
            onInspectSpec={(rec) => setModalRecord(rec)}
            onStartNewOrder={() => setActiveTab('entry')}
          />
        ) : (
          <AccountApprovalsView
            accounts={staffAccounts}
            isLoading={isLoadingAccounts}
            errorMessage={accountsError}
            busyUsername={busyAccountUsername}
            mode={session.mode}
            onRefresh={() => void loadAccounts(session)}
            onUpdateStatus={(uname, status) =>
              void handleUpdateAccountStatus(uname, status)
            }
          />
        )}
      </main>

      <PostSubmissionModal
        record={modalRecord}
        onClose={() => setModalRecord(null)}
        onNewOrder={handleNewOrderFromModal}
      />

      <AppsScriptGuideModal
        isOpen={isSetupModalOpen}
        onClose={() => setIsSetupModalOpen(false)}
        onUrlUpdated={() => setUrlVersion((v) => v + 1)}
      />
    </div>
  );
}
