// Portrait game card used in grids and shelves.
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Check } from 'lucide-react';
import GameImage from './GameImage';
import Price, { DiscountBadge } from './Price';
import { RatingStars } from './Rating';
import { useCart } from '../context/CartContext';
import useGameActions from '../hooks/useGameActions';
import { Spinner } from './StatusStates';
import { formatDate } from '../utils';

export default function GameCard({ game, showDate = false, className = '' }) {
  const cart = useCart();
  const { addToCart, busy } = useGameActions();
  const navigate = useNavigate();
  const inCart = cart.has(game.game_id);

  return (
    <article className={`group relative flex flex-col overflow-hidden rounded-2xl border border-vault-700/60 bg-vault-900/80 transition-all duration-300 hover:-translate-y-1 hover:border-electric/50 hover:shadow-xl hover:shadow-electric/10 ${className}`}>
      <Link to={`/games/${game.game_id}`} className="relative block aspect-[3/4] overflow-hidden" aria-label={game.title}>
        <GameImage src={game.cover_image} alt={game.title} className="h-full w-full transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-vault-950 via-transparent to-transparent opacity-80" />
        {game.discount_percentage > 0 && (
          <DiscountBadge percent={game.discount_percentage} className="absolute left-2.5 top-2.5 shadow-lg" />
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <Link to={`/games/${game.game_id}`} className="line-clamp-1 font-display font-semibold text-white hover:text-electric-light">
          {game.title}
        </Link>
        <div className="flex flex-wrap items-center gap-1 text-xs text-slate-400">
          {showDate
            ? <span>{formatDate(game.release_date)}</span>
            : (game.genres || []).slice(0, 2).map((g) => <span key={g} className="chip px-2 py-0 text-[11px]">{g}</span>)}
        </div>
        {Number(game.review_count) > 0 && <RatingStars value={game.avg_rating} size="h-3.5 w-3.5" />}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <Price price={game.price} finalPrice={game.final_price} discount={game.discount_percentage} showBadge={false} />
          <button
            onClick={() => (inCart ? navigate('/cart') : addToCart(game.game_id))}
            disabled={busy === `cart-${game.game_id}`}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg transition ${inCart ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25' : 'bg-vault-800 text-slate-300 hover:bg-electric hover:text-white'}`}
            aria-label={inCart ? `${game.title} is in your cart – view cart` : `Add ${game.title} to cart`}
            title={inCart ? 'In cart – view cart' : 'Add to cart'}
          >
            {busy === `cart-${game.game_id}` ? <Spinner className="h-4 w-4" /> : inCart ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </article>
  );
}
