// Browse / search / filter the full catalog. All filters live in the URL
// (?search=&genre=&category=&minPrice=&maxPrice=&sort=&page=) and are sent to GET /api/games.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Search, X, ChevronLeft, ChevronRight, SearchX } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import { gamesApi, genresApi } from '../services/api';
import GameCard from '../components/GameCard';
import { CardSkeletons, EmptyState, ErrorState } from '../components/StatusStates';

const SORTS = [
  ['popular', 'Most popular'], ['newest', 'Newest'], ['rating', 'Top rated'],
  ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'], ['discount', 'Biggest discount'], ['title', 'Title A–Z'],
];
const CATEGORIES = [['', 'All games'], ['specials', 'Special offers'], ['featured', 'Featured'], ['new', 'New (last 4 years)'], ['free', 'Free to play']];
const PRICES = [['', '', 'Any price'], ['0', '0', 'Free'], ['', '10', 'Under $10'], ['', '20', 'Under $20'], ['', '40', 'Under $40'], ['40', '', '$40 and up']];
const PAGE_SIZE = 12;

export default function BrowsePage() {
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const get = (k) => params.get(k) || '';
  const filters = {
    search: get('search'), genre: get('genre'), category: get('category'),
    minPrice: get('minPrice'), maxPrice: get('maxPrice'), sort: get('sort') || 'popular', page: Number(get('page')) || 1,
  };
  const [searchInput, setSearchInput] = useState(filters.search);
  useEffect(() => { setSearchInput(filters.search); }, [filters.search]);

  /** Update URL params; any filter change resets to page 1. */
  const update = (changes, resetPage = true) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v === '' || v === undefined || v === null ? next.delete(k) : next.set(k, v)));
    if (resetPage) next.delete('page');
    setParams(next);
  };

  const query = params.toString();
  const { data, loading, error, reload } = useFetch(
    () => gamesApi.list({ ...Object.fromEntries(new URLSearchParams(query)), limit: PAGE_SIZE }),
    [query]
  );
  const genres = useFetch(() => genresApi.list(), []);

  const activeChips = [
    filters.search && ['search', `“${filters.search}”`],
    filters.genre && ['genre', filters.genre],
    filters.category && ['category', CATEGORIES.find(([c]) => c === filters.category)?.[1]],
    (filters.minPrice || filters.maxPrice) && ['price', PRICES.find(([a, b]) => a === filters.minPrice && b === filters.maxPrice)?.[2] || 'Custom price'],
  ].filter(Boolean);

  const clearChip = (key) => (key === 'price' ? update({ minPrice: '', maxPrice: '' }) : update({ [key]: '' }));
  const priceKey = `${filters.minPrice}|${filters.maxPrice}`;

  const FilterPanel = (
    <div className="space-y-6">
      <form onSubmit={(e) => { e.preventDefault(); update({ search: searchInput.trim() }); }}>
        <label className="label" htmlFor="browse-search">Search by title</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input id="browse-search" className="input pl-9" placeholder="e.g. Elden Ring" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
        </div>
      </form>

      <div>
        <p className="label">Category</p>
        <div className="flex flex-col gap-1">
          {CATEGORIES.map(([value, label]) => (
            <button key={label} onClick={() => update({ category: value })}
                    className={`rounded-lg px-3 py-2 text-left text-sm transition ${filters.category === value ? 'bg-electric/15 font-semibold text-electric-light' : 'text-slate-300 hover:bg-white/5'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="label">Genre</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => update({ genre: '' })} className={`chip cursor-pointer px-3 py-1 ${!filters.genre ? 'border-electric bg-electric/15 text-white' : 'hover:border-electric/50'}`}>All</button>
          {(genres.data || []).map((g) => (
            <button key={g.genre_id} onClick={() => update({ genre: g.genre_name })}
                    className={`chip cursor-pointer px-3 py-1 ${filters.genre.toLowerCase() === g.genre_name.toLowerCase() ? 'border-electric bg-electric/15 text-white' : 'hover:border-electric/50'}`}>
              {g.genre_name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="price">Price</label>
        <select id="price" className="input" value={PRICES.some(([a, b]) => `${a}|${b}` === priceKey) ? priceKey : ''}
                onChange={(e) => { const [minPrice, maxPrice] = e.target.value.split('|'); update({ minPrice, maxPrice }); }}>
          {PRICES.map(([a, b, label]) => <option key={label} value={`${a}|${b}`}>{label}</option>)}
        </select>
      </div>
    </div>
  );

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Browse Games</h1>
          <p className="mt-1 text-sm text-slate-400">
            {loading ? 'Searching the vault…' : `${data?.pagination.total ?? 0} game${data?.pagination.total === 1 ? '' : 's'} found`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowFilters((s) => !s)} className="btn-secondary lg:hidden" aria-expanded={showFilters}>
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>
          <label htmlFor="sort" className="sr-only">Sort by</label>
          <select id="sort" className="input w-auto" value={filters.sort} onChange={(e) => update({ sort: e.target.value })}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      </div>

      {activeChips.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {activeChips.map(([key, label]) => (
            <button key={key} onClick={() => clearChip(key)} className="chip gap-1.5 border-electric/40 bg-electric/10 px-3 py-1 text-electric-light hover:bg-electric/20">
              {label} <X className="h-3 w-3" />
            </button>
          ))}
          <button onClick={() => setParams({})} className="text-xs text-slate-400 underline-offset-2 hover:text-white hover:underline">Clear all</button>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside className={`${showFilters ? 'block' : 'hidden'} card h-fit p-5 lg:sticky lg:top-24 lg:block`}>{FilterPanel}</aside>

        <div>
          {error ? <ErrorState message={error} onRetry={reload} />
            : loading ? <CardSkeletons count={8} />
              : data.games.length === 0 ? (
                <EmptyState icon={SearchX} title="No games match your filters" message="Try a different search term, genre or price range." action="Clear filters" onAction={() => setParams({})} />
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                    {data.games.map((g) => <GameCard key={g.game_id} game={g} />)}
                  </div>
                  {data.pagination.totalPages > 1 && (
                    <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
                      <button className="btn-secondary px-3" disabled={filters.page <= 1} onClick={() => update({ page: filters.page - 1 }, false)} aria-label="Previous page">
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      {Array.from({ length: data.pagination.totalPages }, (_, i) => i + 1).map((p) => (
                        <button key={p} onClick={() => update({ page: p }, false)}
                                className={`h-10 w-10 rounded-xl text-sm font-semibold ${p === filters.page ? 'bg-gradient-to-r from-electric to-violet text-white' : 'bg-vault-800 text-slate-300 hover:bg-vault-700'}`}>
                          {p}
                        </button>
                      ))}
                      <button className="btn-secondary px-3" disabled={filters.page >= data.pagination.totalPages} onClick={() => update({ page: filters.page + 1 }, false)} aria-label="Next page">
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </nav>
                  )}
                </>
              )}
        </div>
      </div>
    </div>
  );
}
