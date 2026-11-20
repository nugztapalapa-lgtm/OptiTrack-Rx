import { FileText, Plus } from 'lucide-react';
import type { SubmittedOrderRecord } from '../types/order';
import { formatRupiah, resolveEffectiveBrand } from '../utils/optical';

interface SessionOrdersViewProps {
  records: SubmittedOrderRecord[];
  onInspectSpec: (record: SubmittedOrderRecord) => void;
  onStartNewOrder: () => void;
}

export function SessionOrdersView({
  records,
  onInspectSpec,
  onStartNewOrder,
}: SessionOrdersViewProps) {
  if (records.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto my-8">
        <FileText
          className="w-9 h-9 text-slate-400 mx-auto mb-3"
          aria-hidden="true"
        />
        <h2 className="text-base font-semibold text-slate-900">
          No orders logged in this session yet
        </h2>
        <p className="text-sm text-slate-500 mt-1 mb-5">
          Submitted orders appear here during your shift so you can quickly
          re-copy supplier Lab Spec Sheets.
        </p>
        <button
          type="button"
          onClick={onStartNewOrder}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Go to Order Entry
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Session Order Log
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {records.length} {records.length === 1 ? 'order' : 'orders'} logged
            this session
          </p>
        </div>
        <button
          type="button"
          onClick={onStartNewOrder}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          New Order
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4">Order ID</th>
              <th className="py-3 px-4">Client</th>
              <th className="py-3 px-4">Frame</th>
              <th className="py-3 px-4">Shipping / Invoice</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Sale Price</th>
              <th className="py-3 px-4 text-right">Lab Spec</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {records.map((rec) => (
              <tr
                key={`${rec.order.orderId}-${rec.submittedAt}`}
                className="hover:bg-slate-50/70 transition-colors"
              >
                <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                  <div>{rec.order.orderId}</div>
                  {rec.order.orderVersion.trim() && (
                    <div className="text-[11px] font-normal text-slate-500">
                      {rec.order.orderVersion}
                    </div>
                  )}
                </td>
                <td className="py-3 px-4 text-slate-900">
                  <div className="font-medium">{rec.order.customerName}</div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    {rec.order.phone}
                  </div>
                </td>
                <td className="py-3 px-4 text-slate-700">
                  {resolveEffectiveBrand(rec.order)} ·{' '}
                  <span className="font-mono text-xs">{rec.order.frameSku}</span>
                </td>
                <td className="py-3 px-4 text-xs text-slate-600">
                  <div>
                    {[rec.order.courier.trim(), rec.order.deliveryMethod.trim()]
                      .filter(Boolean)
                      .join(' · ') || '—'}
                  </div>
                  {rec.order.invoiceNumber.trim() && (
                    <div className="font-mono text-slate-500">
                      {rec.order.invoiceNumber}
                    </div>
                  )}
                </td>
                <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                  {rec.order.status}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                  {formatRupiah(rec.pricing.salePrice)}
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onInspectSpec(rec)}
                    className="h-8 px-3 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    View Lab Spec
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
