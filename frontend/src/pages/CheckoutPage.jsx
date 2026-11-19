// Simulated checkout. "Confirm purchase" calls POST /api/orders/checkout, which runs
// the whole purchase in a single PostgreSQL transaction.
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CreditCard, ShieldCheck, Lock, ShoppingCart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { ordersApi } from '../services/api';
import GameImage from '../components/GameImage';
import OrderSummary from '../components/OrderSummary';
import { EmptyState, LoadingState, Spinner } from '../components/StatusStates';
import { formatMoney, formatPrice } from '../utils';

const METHODS = [['vault', 'GameVault Wallet (demo)'], ['card', 'Credit card (demo – no real charge)']];

export default function CheckoutPage() {
  const { cart, loading, refresh } = useCart();
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [method, setMethod] = useState('vault');
  const [agreed, setAgreed] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [doneOrderId, setDoneOrderId] = useState(null);

  if (doneOrderId) return <Navigate to={`/orders/${doneOrderId}`} replace />;
  if (loading && !cart.items.length) return <LoadingState label="Preparing checkout…" />;
  if (!cart.items.length) {
    return (
      <div className="container-page py-16">
        <EmptyState icon={ShoppingCart} title="Nothing to check out" message="Your cart is empty." action="Browse games" actionTo="/browse" />
      </div>
    );
  }

  const placeOrder = async () => {
    const ok = await confirm({
      title: 'Confirm your purchase',
      message: `You will be charged ${formatMoney(cart.summary.total)} (simulated) for ${cart.items.length} game${cart.items.length === 1 ? '' : 's'}.`,
      confirmText: 'Place order',
    });
    if (!ok) return;
    setPlacing(true);
    try {
      const { data, message } = await ordersApi.checkout();
      toast.success(message);
      setDoneOrderId(data.order_id); // redirect first so the emptied cart never flashes
      refresh().catch(() => {});
      refreshUser();
    } catch (err) {
      toast.error(err.message);
      await refresh(); // cart may have changed (e.g. a game was already owned)
      setPlacing(false);
    }
  };

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-3xl font-bold sm:text-4xl">Checkout</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-4 text-lg font-semibold">Account</h2>
            <p className="text-sm text-slate-300">Purchasing as <span className="font-semibold text-white">{user.username}</span> ({user.email})</p>
            <p className="mt-1 text-xs text-slate-500">Games are added to this account's library immediately after purchase.</p>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><CreditCard className="h-5 w-5 text-electric-light" /> Payment method</h2>
            <div className="space-y-2">
              {METHODS.map(([value, label]) => (
                <label key={value} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm transition ${method === value ? 'border-electric bg-electric/10 text-white' : 'border-vault-700 text-slate-300 hover:border-vault-600'}`}>
                  <input type="radio" name="method" value={value} checked={method === value} onChange={() => setMethod(value)} className="accent-[#2f7bff]" />
                  {label}
                </label>
              ))}
            </div>
            <p className="mt-3 flex items-center gap-2 text-xs text-slate-500"><Lock className="h-3.5 w-3.5" /> This is a simulated checkout. No payment details are collected or charged.</p>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 text-lg font-semibold">Items ({cart.items.length})</h2>
            <ul className="divide-y divide-vault-700/60">
              {cart.items.map((item) => (
                <li key={item.game_id} className="flex items-center gap-3 py-3">
                  <GameImage src={item.cover_image} alt={item.title} className="h-16 w-12 shrink-0 rounded-lg" />
                  <span className="flex-1 font-medium text-white">{item.title}</span>
                  <span className="text-sm text-slate-200">{formatPrice(item.final_price)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="h-fit lg:sticky lg:top-24">
          <OrderSummary summary={cart.summary}>
            <label className="flex items-start gap-2 text-xs text-slate-400">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 accent-[#2f7bff]" />
              I understand this is a demo purchase for a university project.
            </label>
            <button onClick={placeOrder} disabled={!agreed || placing} className="btn-primary w-full py-3">
              {placing ? <Spinner className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />} Confirm purchase
            </button>
            <Link to="/cart" className="btn-ghost w-full">Back to cart</Link>
          </OrderSummary>
        </aside>
      </div>
    </div>
  );
}
