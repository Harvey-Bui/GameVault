// Admin management tabs: Games, Genres, Users, Orders.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Search, Check, X, ShieldCheck, Shield, Star } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { adminApi, gamesApi, genresApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useAuth } from '../../context/AuthContext';
import GameImage from '../GameImage';
import GameFormModal from './GameFormModal';
import { DiscountBadge } from '../Price';
import { LoadingState, ErrorState, EmptyState, Spinner } from '../StatusStates';
import { formatDate, formatMoney, formatPrice } from '../../utils';

const Th = ({ children, className = '' }) => <th className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 ${className}`}>{children}</th>;
const Table = ({ children }) => (
  <div className="card overflow-x-auto">
    <table className="w-full min-w-[640px] text-left text-sm">{children}</table>
  </div>
);

/** Wrap an API call with toast feedback; returns true on success. */
function useRunner() {
  const toast = useToast();
  return async (promise) => {
    try {
      const { message } = await promise;
      toast.success(message);
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    }
  };
}

export function GamesTab({ genres }) {
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState({ open: false, gameId: null });
  const confirm = useConfirm();
  const run = useRunner();
  const { data, loading, error, reload } = useFetch(() => gamesApi.list({ search: search || undefined, sort: 'title', limit: 100 }), [search]);

  const remove = async (g) => {
    const ok = await confirm({ title: `Delete “${g.title}”?`, message: 'This removes the game, its genres, screenshots, reviews, cart and wishlist entries. Games that were already purchased cannot be deleted.', confirmText: 'Delete game', danger: true });
    if (ok && (await run(gamesApi.remove(g.game_id)))) reload({ silent: true });
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input className="input pl-9" placeholder="Search games…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search games" />
        </div>
        <button className="btn-primary" onClick={() => setModal({ open: true, gameId: null })}><Plus className="h-4 w-4" /> Add game</button>
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <LoadingState className="py-12" /> : !data.games.length ? (
        <EmptyState title="No games found" message="Try another search or add a new game." />
      ) : (
        <Table>
          <thead className="border-b border-vault-700"><tr><Th>Game</Th><Th>Developer / Publisher</Th><Th>Released</Th><Th>Price</Th><Th>Sales</Th><Th className="text-right">Actions</Th></tr></thead>
          <tbody className="divide-y divide-vault-700/60">
            {data.games.map((g) => (
              <tr key={g.game_id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <GameImage src={g.cover_image} alt={g.title} className="h-12 w-9 shrink-0 rounded" />
                    <div>
                      <Link to={`/games/${g.game_id}`} className="font-medium text-white hover:text-electric-light">{g.title}</Link>
                      <p className="text-xs text-slate-500">{g.genres.join(', ')} {g.is_featured && <span className="ml-1 text-cyan">· Featured</span>}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-300">{g.developer_name}<p className="text-xs text-slate-500">{g.publisher_name}</p></td>
                <td className="px-4 py-3 text-slate-400">{formatDate(g.release_date)}</td>
                <td className="px-4 py-3"><div className="flex items-center gap-2"><span className="text-white">{formatPrice(g.final_price)}</span><DiscountBadge percent={g.discount_percentage} /></div></td>
                <td className="px-4 py-3 text-slate-300">{g.sales_count}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => setModal({ open: true, gameId: g.game_id })} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white" aria-label={`Edit ${g.title}`}><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => remove(g)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400" aria-label={`Delete ${g.title}`}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <GameFormModal open={modal.open} gameId={modal.gameId} genres={genres}
                     onClose={() => setModal({ open: false, gameId: null })}
                     onSaved={() => { setModal({ open: false, gameId: null }); reload({ silent: true }); }} />
    </div>
  );
}

export function GenresTab({ genres, reload }) {
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null); // { id, name }
  const [busy, setBusy] = useState(false);
  const confirm = useConfirm();
  const run = useRunner();

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    if (await run(genresApi.create(name.trim()))) { setName(''); await reload({ silent: true }); }
    setBusy(false);
  };
  const saveEdit = async () => {
    if (await run(genresApi.update(editing.id, editing.name.trim()))) { setEditing(null); reload({ silent: true }); }
  };
  const remove = async (g) => {
    const msg = g.game_count ? `${g.game_count} game(s) will lose this genre tag (the games themselves are kept).` : 'No games use this genre.';
    if (await confirm({ title: `Delete genre “${g.genre_name}”?`, message: msg, confirmText: 'Delete', danger: true })) {
      if (await run(genresApi.remove(g.genre_id))) reload({ silent: true });
    }
  };

  return (
    <div className="max-w-2xl">
      <form onSubmit={create} className="mb-4 flex gap-2">
        <input className="input" placeholder="New genre name, e.g. Racing" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} aria-label="New genre name" />
        <button className="btn-primary shrink-0" disabled={busy || !name.trim()}>{busy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Add genre</button>
      </form>
      <div className="card divide-y divide-vault-700/60">
        {genres.map((g) => (
          <div key={g.genre_id} className="flex items-center gap-3 px-4 py-3">
            {editing?.id === g.genre_id ? (
              <>
                <input className="input py-1.5" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} autoFocus
                       onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditing(null); }} aria-label="Genre name" />
                <button onClick={saveEdit} className="rounded-lg p-2 text-emerald-400 hover:bg-emerald-500/10" aria-label="Save"><Check className="h-4 w-4" /></button>
                <button onClick={() => setEditing(null)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5" aria-label="Cancel"><X className="h-4 w-4" /></button>
              </>
            ) : (
              <>
                <span className="flex-1 font-medium text-white">{g.genre_name}</span>
                <Link to={`/browse?genre=${encodeURIComponent(g.genre_name)}`} className="text-xs text-slate-400 hover:text-electric-light">{g.game_count} games</Link>
                <button onClick={() => setEditing({ id: g.genre_id, name: g.genre_name })} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white" aria-label={`Rename ${g.genre_name}`}><Pencil className="h-4 w-4" /></button>
                <button onClick={() => remove(g)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400" aria-label={`Delete ${g.genre_name}`}><Trash2 className="h-4 w-4" /></button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function UsersTab() {
  const [search, setSearch] = useState('');
  const { user: me } = useAuth();
  const confirm = useConfirm();
  const run = useRunner();
  const { data, loading, error, reload } = useFetch(() => adminApi.users({ search: search || undefined }), [search]);

  const toggleRole = async (u) => {
    const role = u.role === 'admin' ? 'user' : 'admin';
    const ok = await confirm({ title: role === 'admin' ? `Make ${u.username} an admin?` : `Remove admin rights from ${u.username}?`, message: role === 'admin' ? 'Admins can manage games, genres and view all orders.' : undefined, confirmText: 'Change role', danger: role === 'user' });
    if (ok && (await run(adminApi.setRole(u.user_id, role)))) reload({ silent: true });
  };

  return (
    <div>
      <div className="relative mb-4 w-full sm:w-72">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input className="input pl-9" placeholder="Search username or email…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search users" />
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <LoadingState className="py-12" /> : (
        <Table>
          <thead className="border-b border-vault-700"><tr><Th>User</Th><Th>Role</Th><Th>Joined</Th><Th>Games</Th><Th>Orders</Th><Th>Reviews</Th><Th>Spent</Th><Th className="text-right">Actions</Th></tr></thead>
          <tbody className="divide-y divide-vault-700/60">
            {data.map((u) => (
              <tr key={u.user_id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3"><p className="font-medium text-white">{u.username}</p><p className="text-xs text-slate-500">{u.email}</p></td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${u.role === 'admin' ? 'bg-cyan/15 text-cyan' : 'bg-vault-800 text-slate-300'}`}>{u.role}</span>
                </td>
                <td className="px-4 py-3 text-slate-400">{formatDate(u.created_at)}</td>
                <td className="px-4 py-3 text-slate-300">{u.library_count}</td>
                <td className="px-4 py-3 text-slate-300">{u.order_count}</td>
                <td className="px-4 py-3 text-slate-300"><span className="inline-flex items-center gap-1">{u.review_count} <Star className="h-3 w-3 text-amber-400" /></span></td>
                <td className="px-4 py-3 text-white">{formatMoney(u.total_spent)}</td>
                <td className="px-4 py-3 text-right">
                  {u.user_id !== me.user_id && (
                    <button onClick={() => toggleRole(u)} className="btn-ghost px-2 py-1 text-xs">
                      {u.role === 'admin' ? <><Shield className="h-3.5 w-3.5" /> Make user</> : <><ShieldCheck className="h-3.5 w-3.5" /> Make admin</>}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

export function OrdersTab() {
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useFetch(() => adminApi.orders({ status: status || undefined }), [status]);
  const total = (data || []).reduce((s, o) => s + Number(o.total_amount), 0);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {['completed', 'pending', 'refunded', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {data && <p className="text-sm text-slate-400">{data.length} orders · {formatMoney(total)}</p>}
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <LoadingState className="py-12" /> : !data.length ? (
        <EmptyState title="No orders" message="No orders match this filter." />
      ) : (
        <Table>
          <thead className="border-b border-vault-700"><tr><Th>Order</Th><Th>Customer</Th><Th>Date</Th><Th>Games</Th><Th>Status</Th><Th className="text-right">Total</Th></tr></thead>
          <tbody className="divide-y divide-vault-700/60">
            {data.map((o) => (
              <tr key={o.order_id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3"><Link to={`/orders/${o.order_id}`} className="font-medium text-electric-light hover:underline">#{o.order_id}</Link></td>
                <td className="px-4 py-3"><p className="text-white">{o.username}</p><p className="text-xs text-slate-500">{o.email}</p></td>
                <td className="px-4 py-3 text-slate-400">{new Date(o.created_at).toLocaleString()}</td>
                <td className="max-w-xs px-4 py-3 text-slate-300"><span className="line-clamp-2">{o.game_titles}</span></td>
                <td className="px-4 py-3"><span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs capitalize text-emerald-300">{o.order_status}</span></td>
                <td className="px-4 py-3 text-right font-semibold text-white">{formatMoney(o.total_amount)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
