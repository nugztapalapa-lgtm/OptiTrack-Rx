import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import type { AccountStatus, StaffAccount } from '../types/order';

interface AccountApprovalsViewProps {
  accounts: StaffAccount[];
  isLoading: boolean;
  errorMessage: string | null;
  busyUsername: string | null;
  mode: 'apps-script' | 'preview';
  onRefresh: () => void;
  onUpdateStatus: (username: string, status: AccountStatus) => void;
}

type StatusFilter = 'all' | 'Pending' | 'Active' | 'inactive';

function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatusTone(status: AccountStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'Active':
      return {
        label: 'Active',
        className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      };
    case 'Pending':
      return {
        label: 'Pending Approval',
        className: 'bg-amber-50 text-amber-900 border-amber-200',
      };
    case 'Rejected':
      return {
        label: 'Rejected',
        className: 'bg-red-50 text-red-800 border-red-200',
      };
    case 'Disabled':
    default:
      return {
        label: 'Disabled',
        className: 'bg-slate-100 text-slate-700 border-slate-200',
      };
  }
}

export function AccountApprovalsView({
  accounts,
  isLoading,
  errorMessage,
  busyUsername,
  mode,
  onRefresh,
  onUpdateStatus,
}: AccountApprovalsViewProps) {
  const [filter, setFilter] = useState<StatusFilter>('all');

  const counts = useMemo(() => {
    let pending = 0;
    let active = 0;
    let inactive = 0;
    for (const acc of accounts) {
      if (acc.status === 'Pending') pending += 1;
      else if (acc.status === 'Active') active += 1;
      else inactive += 1;
    }
    return { total: accounts.length, pending, active, inactive };
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    if (filter === 'all') return accounts;
    if (filter === 'inactive') {
      return accounts.filter(
        (acc) => acc.status === 'Disabled' || acc.status === 'Rejected',
      );
    }
    return accounts.filter((acc) => acc.status === filter);
  }, [accounts, filter]);

  return (
    <div className="space-y-6">
      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Pending Approval</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
              {counts.pending}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Active Staff</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
              {counts.active}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Disabled / Rejected
            </p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-700 mt-1">
              {counts.inactive}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Main Accounts Card */}
      <section
        aria-labelledby="accounts-panel-title"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="accounts-panel-title"
              className="text-base font-semibold text-slate-900 flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-teal-700" aria-hidden="true" />
              Registered Staff Accounts
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'preview'
                ? 'Local Preview accounts — approve pending requests to test staff login.'
                : 'Stored in the "Users" tab of your Google Sheet. Staff cannot sign in until status is Active.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Refresh List
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/60 flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'all', label: `All (${counts.total})` },
              { key: 'Pending', label: `Pending (${counts.pending})` },
              { key: 'Active', label: `Active (${counts.active})` },
              {
                key: 'inactive',
                label: `Disabled / Rejected (${counts.inactive})`,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                filter === item.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="m-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
          >
            <AlertCircle
              className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </div>
        )}

        {isLoading && accounts.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-teal-700" aria-hidden="true" />
            Loading staff accounts...
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <p className="text-sm font-semibold text-slate-800">
              {accounts.length === 0
                ? 'No staff account registrations yet'
                : 'No accounts match this filter'}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              {accounts.length === 0
                ? 'When staff register from the login page, their requests will appear here as Pending until you approve and activate them.'
                : 'Switch filter tabs above to view other staff accounts.'}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-200">
              {filteredAccounts.map((account) => {
                const tone = getStatusTone(account.status);
                const isBusy = busyUsername === account.username;

                return (
                  <div key={account.username} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-slate-900 truncate">
                          {account.fullName}
                        </p>
                        <p className="font-mono text-xs text-slate-600 truncate">
                          {account.username}
                        </p>
                        {account.email && (
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {account.email}
                          </p>
                        )}
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-semibold shrink-0 ${tone.className}`}
                      >
                        {tone.label}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                      <span>Registered: {formatShortDate(account.registeredAt)}</span>
                      {account.reviewedBy && (
                        <span>
                          Reviewed by {account.reviewedBy}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {account.status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              onUpdateStatus(account.username, 'Active')
                            }
                            aria-label={`Approve and activate ${account.username}`}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                          >
                            {isBusy ? (
                              <Loader2
                                className="w-3.5 h-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <UserCheck
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                            )}
                            Approve &amp; Activate
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              onUpdateStatus(account.username, 'Rejected')
                            }
                            aria-label={`Reject ${account.username}`}
                            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-red-50 hover:text-red-700 hover:border-red-200 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                          >
                            <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                            Reject
                          </button>
                        </>
                      )}

                      {account.status === 'Active' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            onUpdateStatus(account.username, 'Disabled')
                          }
                          aria-label={`Disable ${account.username}`}
                          className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-100 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                        >
                          {isBusy ? (
                            <Loader2
                              className="w-3.5 h-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          Disable Account
                        </button>
                      )}

                      {(account.status === 'Disabled' ||
                        account.status === 'Rejected') && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            onUpdateStatus(account.username, 'Active')
                          }
                          aria-label={`Activate ${account.username}`}
                          className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg border border-teal-300 bg-teal-50 text-teal-800 text-xs font-semibold hover:bg-teal-100 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                        >
                          {isBusy ? (
                            <Loader2
                              className="w-3.5 h-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <UserCheck
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                          )}
                          Activate Account
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-5">Staff Member</th>
                    <th className="py-3 px-4">Username</th>
                    <th className="py-3 px-4">Registered</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Reviewed</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredAccounts.map((account) => {
                    const tone = getStatusTone(account.status);
                    const isBusy = busyUsername === account.username;

                    return (
                      <tr
                        key={account.username}
                        className="hover:bg-slate-50/60 transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <p className="font-medium text-slate-900">
                            {account.fullName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {account.email || 'No email provided'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-800">
                          {account.username}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {formatShortDate(account.registeredAt)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-semibold ${tone.className}`}
                          >
                            {tone.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500">
                          {account.reviewedBy ? (
                            <div>
                              <p className="text-slate-700 font-medium">
                                {account.reviewedBy}
                              </p>
                              <p>{formatShortDate(account.reviewedAt)}</p>
                            </div>
                          ) : (
                            <span>Awaiting review</span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            {account.status === 'Pending' && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    onUpdateStatus(account.username, 'Active')
                                  }
                                  aria-label={`Approve and activate ${account.username}`}
                                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                                >
                                  {isBusy ? (
                                    <Loader2
                                      className="w-3.5 h-3.5 animate-spin"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <UserCheck
                                      className="w-3.5 h-3.5"
                                      aria-hidden="true"
                                    />
                                  )}
                                  Approve &amp; Activate
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    onUpdateStatus(account.username, 'Rejected')
                                  }
                                  aria-label={`Reject ${account.username}`}
                                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-red-50 hover:text-red-700 hover:border-red-200 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                                >
                                  <UserX
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                  Reject
                                </button>
                              </>
                            )}

                            {account.status === 'Active' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  onUpdateStatus(account.username, 'Disabled')
                                }
                                aria-label={`Disable ${account.username}`}
                                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-100 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                              >
                                {isBusy ? (
                                  <Loader2
                                    className="w-3.5 h-3.5 animate-spin"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <UserX
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                )}
                                Disable
                              </button>
                            )}

                            {(account.status === 'Disabled' ||
                              account.status === 'Rejected') && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  onUpdateStatus(account.username, 'Active')
                                }
                                aria-label={`Activate ${account.username}`}
                                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-teal-300 bg-teal-50 text-teal-800 text-xs font-semibold hover:bg-teal-100 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                              >
                                {isBusy ? (
                                  <Loader2
                                    className="w-3.5 h-3.5 animate-spin"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <UserCheck
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                )}
                                Activate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
