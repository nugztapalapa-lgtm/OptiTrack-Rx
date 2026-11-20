import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Plus, X } from 'lucide-react';
import type { SubmittedOrderRecord } from '../types/order';

interface PostSubmissionModalProps {
  record: SubmittedOrderRecord | null;
  onClose: () => void;
  onNewOrder: () => void;
}

export function PostSubmissionModal({
  record,
  onClose,
  onNewOrder,
}: PostSubmissionModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [record]);

  useEffect(() => {
    if (!record) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [record, onClose]);

  if (!record) return null;

  async function handleCopyLabSpec() {
    if (!record) return;
    try {
      await navigator.clipboard.writeText(record.labSpecText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = record.labSpecText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="submission-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="submission-modal-title"
                className="text-lg font-semibold text-slate-900"
              >
                Order Logged Successfully
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                <span className="font-mono font-semibold text-slate-900">
                  {record.order.orderId}
                </span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                {record.mode === 'preview'
                  ? 'Saved to local session preview'
                  : `Saved to Google Sheets${
                      record.rowNumber ? ` (Row ${record.rowNumber})` : ''
                    }`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation modal"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Supplier Lab Spec Sheet
              </h3>
              <p className="text-xs text-slate-500">
                Plain-text optical summary — customer pricing &amp; COGS excluded
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyLabSpec}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-300" aria-hidden="true" />
                  Copied to Clipboard
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Lab Spec
                </>
              )}
            </button>
          </div>

          <pre
            data-testid="lab-spec-sheet-output"
            className="p-4 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto whitespace-pre"
          >
            {record.labSpecText}
          </pre>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            Keep Editing
          </button>
          <button
            type="button"
            onClick={onNewOrder}
            className="h-10 px-4 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Order
          </button>
        </div>
      </div>
    </div>
  );
}
