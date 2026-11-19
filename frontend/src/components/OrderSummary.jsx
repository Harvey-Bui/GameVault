// Subtotal / discount / total box used on the Cart and Checkout pages.
import { formatMoney } from '../utils';

export default function OrderSummary({ summary, children }) {
  return (
    <div className="card p-5">
      <h2 className="mb-4 text-lg font-semibold">Order summary</h2>
      <dl className="space-y-2.5 text-sm">
        <div className="flex justify-between"><dt className="text-slate-400">Subtotal ({summary.item_count} item{summary.item_count === 1 ? '' : 's'})</dt><dd className="text-slate-200">{formatMoney(summary.subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-slate-400">Discounts</dt><dd className="text-cyan">−{formatMoney(summary.discount)}</dd></div>
        <div className="flex justify-between border-t border-vault-700 pt-3 text-base"><dt className="font-semibold text-white">Total</dt><dd className="font-bold text-white">{formatMoney(summary.total)}</dd></div>
      </dl>
      {children && <div className="mt-5 space-y-2">{children}</div>}
    </div>
  );
}
