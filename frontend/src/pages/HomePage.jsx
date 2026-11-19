// Storefront: featured carousel, special offers, popular, new releases, genres.
// Every section is loaded from the backend (which reads PostgreSQL).
import { Flame, Sparkles, Tag, Trophy, LayoutGrid, Gift } from 'lucide-react';
import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import { gamesApi, genresApi } from '../services/api';
import HeroCarousel from '../components/HeroCarousel';
import GameShelf, { SectionHeader } from '../components/GameShelf';
import GenreTiles from '../components/GenreTiles';
import GameImage from '../components/GameImage';
import Price from '../components/Price';
import { ErrorState } from '../components/StatusStates';

/** Loads one storefront section: e.g. useSection({ sort: 'popular', limit: 10 }) */
function useSection(params) {
  const key = JSON.stringify(params);
  return useFetch(() => gamesApi.list(params).then((r) => r.games), [key]);
}

function SpecialOffers() {
  const { data, loading, error, reload } = useSection({ category: 'specials', sort: 'discount', limit: 6 });
  return (
    <section className="mt-14">
      <SectionHeader icon={Tag} title="Special Offers" subtitle="Limited-time discounts on top titles" to="/browse?category=specials&sort=discount" />
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(loading ? Array.from({ length: 6 }, () => null) : data).map((g, i) => (
            g ? (
              <Link key={g.game_id} to={`/games/${g.game_id}`}
                    className="group relative flex h-36 overflow-hidden rounded-2xl border border-vault-700/60 bg-vault-900 transition hover:-translate-y-0.5 hover:border-cyan/50 hover:shadow-xl hover:shadow-cyan/10">
                <GameImage src={g.banner_image} alt={g.title} className="absolute inset-0 h-full w-full opacity-60 transition duration-500 group-hover:scale-105 group-hover:opacity-80" />
                <div className="absolute inset-0 bg-gradient-to-r from-vault-950 via-vault-950/70 to-transparent" />
                <div className="relative flex flex-col justify-between p-4">
                  <div>
                    <p className="font-display text-lg font-semibold text-white">{g.title}</p>
                    <p className="text-xs text-slate-400">{(g.genres || []).join(' · ')}</p>
                  </div>
                  <Price price={g.price} finalPrice={g.final_price} discount={g.discount_percentage} size="lg" />
                </div>
              </Link>
            ) : <div key={i} className="h-36 animate-pulse rounded-2xl bg-vault-900" />
          ))}
        </div>
      )}
    </section>
  );
}

export default function HomePage() {
  const featured = useSection({ category: 'featured', sort: 'rating', limit: 6 });
  const popular = useSection({ sort: 'popular', limit: 10 });
  const newest = useSection({ sort: 'newest', limit: 10 });
  const topRated = useSection({ sort: 'rating', limit: 10 });
  const free = useSection({ category: 'free', limit: 10 });
  const genres = useFetch(() => genresApi.list(), []);

  return (
    <div className="container-page pt-6">
      {/* Featured */}
      {featured.error ? <ErrorState message={featured.error} onRetry={featured.reload} />
        : featured.loading ? <div className="aspect-[16/10] animate-pulse rounded-3xl bg-vault-900 sm:aspect-[21/9]" />
          : <HeroCarousel games={featured.data} />}

      <SpecialOffers />

      <GameShelf title="Popular Right Now" subtitle="Best-selling games on GameVault" icon={Flame}
                 to="/browse?sort=popular" games={popular.data || []} loading={popular.loading} error={popular.error} onRetry={popular.reload} />

      <GameShelf title="New Releases" subtitle="The latest games to land in the vault" icon={Sparkles} showDate
                 to="/browse?sort=newest" games={newest.data || []} loading={newest.loading} error={newest.error} onRetry={newest.reload} />

      <section className="mt-14">
        <SectionHeader icon={LayoutGrid} title="Browse by Genre" subtitle="Find your next obsession" to="/browse" linkLabel="All games" />
        {genres.error ? <ErrorState message={genres.error} onRetry={genres.reload} />
          : genres.loading ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-vault-900" />)}</div>
            : <GenreTiles genres={genres.data} />}
      </section>

      <GameShelf title="Top Rated" subtitle="Highest average player ratings" icon={Trophy}
                 to="/browse?sort=rating" games={topRated.data || []} loading={topRated.loading} error={topRated.error} onRetry={topRated.reload} />

      {free.data?.length > 0 && (
        <GameShelf title="Free to Play" icon={Gift} to="/browse?category=free" games={free.data} loading={false} />
      )}
    </div>
  );
}
