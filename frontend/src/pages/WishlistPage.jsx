// Wishlist (GET/POST/DELETE /api/wishlist) with "Add to cart" for each game.
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2, Check } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import useGameActions from '../hooks/useGameActions';
import { wishlistApi } from '../services/api';
import { useCart } from '../context/CartContext';
import { useConfirm } from '../context/ConfirmContext';
import GameImage from '../components/GameImage';
import Price from '../components/Price';
import { RatingStars } from '../components/Rating';
import { EmptyState, ErrorState, LoadingState, Spinner } from '../components/StatusStates';
import { formatDate, formatMoney } from '../utils';

export default function WishlistPage() {
  const { data, loading, error, reload, setData } = useFetch(() => wishlistApi.list(), []);
  const actions = useGameActions();
  const cart = useCart();
  const confirm = useConfirm();

  const remove = async (game) => {
    const ok = await confirm({ title: 'Remove from wishlist?', message: `${game.title} will be removed from your wishlist.`, confirmText: 'Remove', danger: true });
    if (ok && (await actions.removeFromWishlist(game.game_id))) {
      setData(data.filter((w) => w.game_id !== game.game_id));
    }
  };

  if (loading) return <LoadingState label="Loading your wishlist…" />;
  if (error) return <div className="container-page py-16"><ErrorState message={error} onRetry={reload} /></div>;

  const total = data.reduce((s, g) => s + Number(g.final_price), 0);

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-bold sm:text-4xl"><Heart className="h-8 w-8 text-rose-400" /> Wishlist</h1>
          <p className="mt-1 text-sm text-slate-400">{data.length} game{data.length === 1 ? '' : 's'} · {formatMoney(total)} at current prices</p>
        </div>
      </div>

      {data.length === 0 ? (
        <EmptyState icon={Heart} title="Your wishlist is empty" message="Tap “Add to Wishlist” on any game to save it for later." action="Discover games" actionTo="/browse" />
      ) : (
        <div className="space-y-3">
          {data.map((g) => {
            const inCart = cart.has(g.game_id);
            return (
              <div key={g.wishlist_id} className="card flex flex-col gap-4 p-3 transition hover:border-vault-600 sm:flex-row sm:items-center">
                <Link to={`/games/${g.game_id}`} className="overflow-hidden rounded-xl sm:w-56 sm:shrink-0">
                  <GameImage src={g.banner_image} alt={g.title} className="aspect-video w-full" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/games/${g.game_id}`} className="font-display text-lg font-semibold text-white hover:text-electric-light">{g.title}</Link>
                  <p className="text-xs text-slate-500">{g.developer_name} · Released {formatDate(g.release_date)} · Added {formatDate(g.added_at)}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {(g.genres || []).map((x) => <span key={x} className="chip text-[11px]">{x}</span>)}
                    {Number(g.review_count) > 0 && <RatingStars value={g.avg_rating} size="h-3.5 w-3.5" showValue />}
                  </div>
                </div>
                <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                  <Price price={g.price} finalPrice={g.final_price} discount={g.discount_percentage} />
                  <div className="flex gap-2">
                    {inCart ? (
                      <Link to="/cart" className="btn-secondary px-3 py-2 text-xs text-emerald-300"><Check className="h-4 w-4" /> In cart</Link>
                    ) : (
                      <button onClick={() => actions.addToCart(g.game_id)} disabled={actions.busy === `cart-${g.game_id}`} className="btn-primary px-3 py-2 text-xs">
                        {actions.busy === `cart-${g.game_id}` ? <Spinner className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />} Add to cart
                      </button>
                    )}
                    <button onClick={() => remove(g)} className="btn-ghost px-3 py-2 text-xs hover:text-rose-400" aria-label={`Remove ${g.title} from wishlist`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
