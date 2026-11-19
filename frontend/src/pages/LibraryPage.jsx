// The user's owned games (GET /api/library) with server-side search, genre filter and sort.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Library, Search, Star, Play, PenLine } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import { libraryApi, genresApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import GameImage from '../components/GameImage';
import { CardSkeletons, EmptyState, ErrorState } from '../components/StatusStates';
import { formatDate } from '../utils';

export default function LibraryPage() {
  const toast = useToast();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('');
  const [sort, setSort] = useState('recent');

  // Debounce typing so we don't query on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, loading, error, reload } = useFetch(
    () => libraryApi.list({ search: search || undefined, genre: genre || undefined, sort }),
    [search, genre, sort]
  );
  const genres = useFetch(() => genresApi.list(), []);
  const filtered = search || genre;

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-bold sm:text-4xl"><Library className="h-8 w-8 text-electric-light" /> My Library</h1>
          <p className="mt-1 text-sm text-slate-400">{loading ? 'Loading…' : `${data?.length ?? 0} game${data?.length === 1 ? '' : 's'}${filtered ? ' match your filters' : ' in your collection'}`}</p>
        </div>
      </div>

      <div className="card mb-6 grid gap-3 p-4 sm:grid-cols-[1fr_200px_180px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input className="input pl-9" placeholder="Search your library…" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} aria-label="Search your library" />
        </div>
        <select className="input" value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Filter by genre">
          <option value="">All genres</option>
          {(genres.data || []).map((g) => <option key={g.genre_id} value={g.genre_name}>{g.genre_name}</option>)}
        </select>
        <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort library">
          <option value="recent">Recently purchased</option>
          <option value="title">Title A–Z</option>
        </select>
      </div>

      {error ? <ErrorState message={error} onRetry={reload} />
        : loading ? <CardSkeletons count={8} />
          : data.length === 0 ? (
            filtered
              ? <EmptyState icon={Search} title="No games match" message="Try a different search or genre." action="Clear filters" onAction={() => { setSearchInput(''); setGenre(''); }} />
              : <EmptyState icon={Library} title="Your library is empty" message="Games you purchase will appear here." action="Visit the store" actionTo="/" />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {data.map((g) => (
                <article key={g.library_id} className="group overflow-hidden rounded-2xl border border-vault-700/60 bg-vault-900/80 transition hover:-translate-y-1 hover:border-electric/50">
                  <Link to={`/games/${g.game_id}`} className="relative block aspect-[3/4] overflow-hidden">
                    <GameImage src={g.cover_image} alt={g.title} className="h-full w-full transition duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-vault-950 to-transparent opacity-70" />
                  </Link>
                  <div className="space-y-1.5 p-3">
                    <Link to={`/games/${g.game_id}`} className="line-clamp-1 font-display font-semibold text-white hover:text-electric-light">{g.title}</Link>
                    <p className="line-clamp-1 text-xs text-slate-400">{g.developer_name}</p>
                    <p className="line-clamp-1 text-xs text-slate-500">{(g.genres || []).join(' · ')}</p>
                    <p className="text-xs text-slate-500">Purchased {formatDate(g.purchase_date)}</p>
                    <div className="flex gap-2 pt-1">
                      <button onClick={() => toast.info(`Launching ${g.title}… (demo – games are not downloadable)`)} className="btn-primary flex-1 px-2 py-1.5 text-xs">
                        <Play className="h-3.5 w-3.5 fill-white" /> Play
                      </button>
                      <Link to={`/games/${g.game_id}#reviews`} className="btn-secondary px-2 py-1.5 text-xs" title={g.my_rating ? 'Your rating' : 'Write a review'}>
                        {g.my_rating ? <><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {g.my_rating}</> : <PenLine className="h-3.5 w-3.5" />}
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
    </div>
  );
}
