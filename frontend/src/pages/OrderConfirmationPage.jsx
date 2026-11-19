// Order confirmation / order detail page (GET /api/orders/:id).
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Library, Receipt, Store } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import { ordersApi } from '../services/api';
import GameImage from '../components/GameImage';
import { LoadingState, ErrorState } from '../components/StatusStates';
import { formatMoney, formatPrice } from '../utils';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const { data: order, loading, error, reload } = useFetch(() => ordersApi.get(id), [id]);

  if (loading) return <LoadingState label="Loading order…" />;
  if (error) return <div className="container-page py-16"><ErrorState message={error} onRetry={reload} /></div>;

  const placed = new Date(order.created_at);
  const isRecent = Date.now() - placed.getTime() < 10 * 60 * 1000;

  return (
    <div className="container-page max-w-3xl py-10">
      <div className="text-center">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-emerald-400/30 to-cyan/20 text-emerald-300 shadow-lg shadow-emerald-500/20">
          <CheckCircle2 className="h-10 w-10" />
        </div>
        <h1 className="mt-5 text-3xl font-bold sm:text-4xl">{isRecent ? 'Thank you for your purchase!' : `Order #${order.order_id}`}</h1>
        <p className="mt-2 text-slate-400">
          {isRecent ? 'Your games have been added to your library and are ready to play.' : 'Here are the details of this order.'}
        </p>
      </div>

      <div className="card mt-8 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-vault-700 bg-vault-850/60 p-5 text-sm">
          <div className="flex items-center gap-2 font-semibold text-white"><Receipt className="h-4 w-4 text-electric-light" /> Order #{order.order_id}</div>
          <div className="text-slate-400">{placed.toLocaleString()}</div>
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold capitalize text-emerald-300">{order.order_status}</span>
        </div>
        <ul className="divide-y divide-vault-700/60">
          {order.items.map((item) => (
            <li key={item.order_item_id} className="flex items-center gap-4 p-4">
              <GameImage src={item.cover_image} alt={item.title} className="h-20 w-15 shrink-0 rounded-lg" />
              <Link to={`/games/${item.game_id}`} className="flex-1 font-display font-semibold text-white hover:text-electric-light">{item.title}</Link>
              <span className="text-slate-200">{formatPrice(item.purchase_price)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between border-t border-vault-700 p-5 text-lg">
          <span className="font-semibold text-white">Total paid</span>
          <span className="font-bold text-white">{formatMoney(order.total_amount)}</span>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/library" className="btn-primary"><Library className="h-4 w-4" /> Go to Library</Link>
        <Link to="/" className="btn-secondary"><Store className="h-4 w-4" /> Keep shopping</Link>
        <Link to="/profile" className="btn-ghost">View all orders</Link>
      </div>
    </div>
  );
}
