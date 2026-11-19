// Game details: banner, purchase box, gallery, description, system requirements, reviews.
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ShoppingCart, Heart, Zap, Check, Library, Calendar, Code2, Building2, Tag, Monitor, ChevronLeft, ChevronRight, ImageOff,
} from 'lucide-react';
import useFetch from '../hooks/useFetch';
import useGameActions from '../hooks/useGameActions';
import { gamesApi } from '../services/api';
import { useCart } from '../context/CartContext';
import GameImage from '../components/GameImage';
import Price from '../components/Price';
import { RatingStars } from '../components/Rating';
import ReviewSection from '../components/ReviewSection';
import Modal from '../components/Modal';
import { LoadingState, ErrorState, EmptyState, Spinner } from '../components/StatusStates';
import { formatDate } from '../utils';

function Gallery({ images, title }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  if (!images.length) {
    return <div className="card grid aspect-video place-items-center text-slate-500"><ImageOff className="h-8 w-8" /></div>;
  }
  const go = (d) => setActive((i) => (i + d + images.length) % images.length);
  return (
    <div>
      <button onClick={() => setZoom(true)} className="group relative block aspect-video w-full overflow-hidden rounded-2xl border border-vault-700/60" aria-label="Open screenshot full size">
        <GameImage src={images[active]} alt={`${title} screenshot ${active + 1}`} className="h-full w-full transition duration-500 group-hover:scale-[1.02]" />
      </button>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
        {images.map((src, i) => (
          <button key={src} onClick={() => setActive(i)} aria-label={`Show screenshot ${i + 1}`}
                  className={`aspect-video w-28 shrink-0 overflow-hidden rounded-lg border-2 transition ${i === active ? 'border-electric' : 'border-transparent opacity-60 hover:opacity-100'}`}>
            <GameImage src={src} alt="" className="h-full w-full" />
          </button>
        ))}
      </div>
      <Modal open={zoom} onClose={() => setZoom(false)} size="xl">
        <div className="relative">
          <GameImage src={images[active]} alt={`${title} screenshot ${active + 1}`} className="w-full" eager />
          <button onClick={() => go(-1)} className="absolute left-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-electric" aria-label="Previous screenshot"><ChevronLeft className="h-5 w-5" /></button>
          <button onClick={() => go(1)} className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-electric" aria-label="Next screenshot"><ChevronRight className="h-5 w-5" /></button>
        </div>
      </Modal>
    </div>
  );
}

function Requirements({ requirements }) {
  if (!requirements.length) return <p className="text-sm text-slate-500">No system requirements listed.</p>;
  const rows = [['os', 'OS'], ['processor', 'Processor'], ['memory', 'Memory'], ['graphics', 'Graphics'], ['storage', 'Storage']];
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {requirements.map((r) => (
        <div key={r.tier} className="card p-5">
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-electric-light">{r.tier}</h4>
          <dl className="space-y-2 text-sm">
            {rows.filter(([k]) => r[k]).map(([k, label]) => (
              <div key={k} className="grid grid-cols-[90px_1fr] gap-2">
                <dt className="text-slate-500">{label}</dt>
                <dd className="text-slate-200">{r[k]}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}

export default function GameDetailsPage() {
  const { id } = useParams();
  const cart = useCart();
  const { data: game, loading, error, reload, setData } = useFetch(() => gamesApi.get(id), [id]);
  const actions = useGameActions();
  const { hash } = useLocation();
  const loaded = !!game;

  // Links like /games/5#reviews jump to the reviews once the page has rendered.
  useEffect(() => {
    if (loaded && hash) setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 150);
  }, [loaded, hash]);

  if (loading) return <LoadingState label="Loading game…" />;
  if (error) {
    return (
      <div className="container-page py-16">
        {/not found/i.test(error)
          ? <EmptyState icon={ImageOff} title="Game not found" message="This game does not exist or was removed from the store." action="Browse games" actionTo="/browse" />
          : <ErrorState message={error} onRetry={reload} />}
      </div>
    );
  }

  const state = game.user_state || {};
  const inCart = cart.has(game.game_id);
  const toggleWishlist = async () => {
    const ok = state.in_wishlist ? await actions.removeFromWishlist(game.game_id) : await actions.addToWishlist(game.game_id);
    if (ok) setData({ ...game, user_state: { ...state, in_wishlist: !state.in_wishlist } });
  };

  const facts = [
    [Code2, 'Developer', game.developer_name],
    [Building2, 'Publisher', game.publisher_name],
    [Calendar, 'Release date', formatDate(game.release_date, { year: 'numeric', month: 'long', day: 'numeric' })],
  ];

  return (
    <div>
      {/* Banner */}
      <div className="relative h-[280px] overflow-hidden sm:h-[420px]">
        <GameImage src={game.banner_image} alt={game.title} className="h-full w-full" eager />
        <div className="absolute inset-0 bg-gradient-to-t from-vault-950 via-vault-950/50 to-vault-950/10" />
      </div>

      <div className="container-page relative -mt-40 sm:-mt-56">
        <div className="flex flex-col gap-6 md:flex-row md:items-end">
          <div className="w-36 shrink-0 overflow-hidden rounded-2xl border border-vault-700 shadow-2xl shadow-black/60 sm:w-52">
            <GameImage src={game.cover_image} alt={`${game.title} cover`} className="aspect-[3/4] w-full" eager />
          </div>
          <div className="flex-1">
            <div className="mb-3 flex flex-wrap gap-2">
              {game.genre_list.map((g) => (
                <Link key={g.genre_id} to={`/browse?genre=${encodeURIComponent(g.genre_name)}`} className="chip hover:border-electric/60 hover:text-white">{g.genre_name}</Link>
              ))}
            </div>
            <h1 className="text-3xl font-extrabold sm:text-5xl">{game.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-400">
              <RatingStars value={game.avg_rating} showValue count={game.review_count} />
              <span>{game.developer_name}</span>
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="min-w-0 space-y-10">
            <Gallery images={game.screenshots} title={game.title} />
            <section>
              <h2 className="mb-3 text-xl font-bold">About this game</h2>
              <p className="leading-relaxed text-slate-300">{game.description}</p>
            </section>
            <section>
              <h2 className="mb-4 flex items-center gap-2 text-xl font-bold"><Monitor className="h-5 w-5 text-electric-light" /> System requirements</h2>
              <Requirements requirements={game.requirements} />
            </section>
          </div>

          {/* Purchase box */}
          <aside className="h-fit space-y-4 lg:sticky lg:top-24">
            <div className="card overflow-hidden">
              <div className="bg-gradient-to-r from-electric/10 via-violet/10 to-cyan/10 p-5">
                <p className="text-sm text-slate-400">Buy {game.title}</p>
                <Price price={game.price} finalPrice={game.final_price} discount={game.discount_percentage} size="lg" className="mt-2" />
              </div>
              <div className="space-y-2.5 p-5">
                {state.owned ? (
                  <>
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
                      <Check className="h-4 w-4" /> You own this game
                    </div>
                    <Link to="/library" className="btn-primary w-full"><Library className="h-4 w-4" /> Go to Library</Link>
                  </>
                ) : (
                  <>
                    <button onClick={() => actions.buyNow(game.game_id)} className="btn-primary w-full py-3" disabled={actions.busy === `buy-${game.game_id}`}>
                      {actions.busy === `buy-${game.game_id}` ? <Spinner className="h-4 w-4" /> : <Zap className="h-4 w-4" />} Buy Now
                    </button>
                    {inCart ? (
                      <Link to="/cart" className="btn-secondary w-full border-emerald-500/40 text-emerald-300"><Check className="h-4 w-4" /> In cart – view cart</Link>
                    ) : (
                      <button onClick={() => actions.addToCart(game.game_id)} className="btn-secondary w-full" disabled={actions.busy === `cart-${game.game_id}`}>
                        {actions.busy === `cart-${game.game_id}` ? <Spinner className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />} Add to Cart
                      </button>
                    )}
                    <button onClick={toggleWishlist} className={`btn-ghost w-full ${state.in_wishlist ? 'text-rose-300' : ''}`} disabled={actions.busy === `wish-${game.game_id}`}>
                      <Heart className={`h-4 w-4 ${state.in_wishlist ? 'fill-rose-400 text-rose-400' : ''}`} />
                      {state.in_wishlist ? 'On your wishlist – remove' : 'Add to Wishlist'}
                    </button>
                  </>
                )}
              </div>
            </div>
            <div className="card divide-y divide-vault-700/60">
              {facts.map(([Icon, label, value]) => (
                <div key={label} className="flex items-center gap-3 p-4 text-sm">
                  <Icon className="h-4 w-4 text-slate-500" />
                  <span className="text-slate-500">{label}</span>
                  <span className="ml-auto text-right font-medium text-slate-200">{value}</span>
                </div>
              ))}
              <div className="flex items-center gap-3 p-4 text-sm">
                <Tag className="h-4 w-4 text-slate-500" />
                <span className="text-slate-500">Discount</span>
                <span className="ml-auto font-medium text-slate-200">{game.discount_percentage ? `${game.discount_percentage}% off` : 'None'}</span>
              </div>
            </div>
          </aside>
        </div>

        <section id="reviews" className="mt-14 scroll-mt-24">
          <h2 className="mb-5 text-2xl font-bold">Player reviews</h2>
          <ReviewSection gameId={game.game_id} owned={state.owned} onChanged={() => reload({ silent: true })} />
        </section>
      </div>
    </div>
  );
}
