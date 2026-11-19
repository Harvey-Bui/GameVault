import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import GameImage from '../components/GameImage';
import Price from '../components/Price';
import OrderSummary from '../components/OrderSummary';
import { EmptyState, LoadingState } from '../components/StatusStates';
import { formatDate } from '../utils';

export default function CartPage() {
  const { cart, loading, remove, clear } = useCart();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();

  const run = async (fn) => {
    try { toast.success(await fn()); } catch (err) { toast.error(err.message); }
  };

  const clearAll = async () => {
    if (await confirm({ title: 'Empty your cart?', message: `Remove all ${cart.items.length} games from your cart.`, confirmText: 'Empty cart', danger: true })) {
      run(clear);
    }
  };

  if (loading && !cart.items.length) return <LoadingState label="Loading your cart…" />;

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-3xl font-bold sm:text-4xl">Your Cart</h1>
      {cart.items.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="Your cart is empty" message="Find something great in the store and add it to your cart." action="Browse games" actionTo="/browse" />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-3">
            {cart.items.map((item) => (
              <div key={item.game_id} className="card flex gap-4 p-3 transition hover:border-vault-600">
                <Link to={`/games/${item.game_id}`} className="w-36 shrink-0 overflow-hidden rounded-xl sm:w-52">
                  <GameImage src={item.banner_image} alt={item.title} className="aspect-video h-full w-full" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <Link to={`/games/${item.game_id}`} className="line-clamp-1 font-display text-lg font-semibold text-white hover:text-electric-light">{item.title}</Link>
                    <p className="text-xs text-slate-500">{item.developer_name} · added {formatDate(item.added_at)}</p>
                    <div className="mt-1 flex flex-wrap gap-1">{(item.genres || []).map((g) => <span key={g} className="chip text-[11px]">{g}</span>)}</div>
                  </div>
                  <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                    <Price price={item.price} finalPrice={item.final_price} discount={item.discount_percentage} />
                    <button onClick={() => run(() => remove(item.game_id))} className="flex items-center gap-1 text-xs text-slate-400 hover:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <div className="flex justify-between pt-2">
              <Link to="/browse" className="btn-ghost">Continue shopping</Link>
              <button onClick={clearAll} className="btn-ghost text-rose-300 hover:text-rose-200"><Trash2 className="h-4 w-4" /> Empty cart</button>
            </div>
          </div>
          <aside className="h-fit lg:sticky lg:top-24">
            <OrderSummary summary={cart.summary}>
              <button onClick={() => navigate('/checkout')} className="btn-primary w-full py-3">Proceed to checkout <ArrowRight className="h-4 w-4" /></button>
            </OrderSummary>
          </aside>
        </div>
      )}
    </div>
  );
}
