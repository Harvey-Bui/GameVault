// User profile: account stats, editable profile, password change, purchase history, my reviews.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { User, Receipt, Star, Save, KeyRound, Library, Heart, ShoppingCart, Wallet, ChevronDown, MessageSquare } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import { authApi, ordersApi, reviewsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import GameImage from '../components/GameImage';
import { RatingStars } from '../components/Rating';
import { EmptyState, ErrorState, LoadingState, Spinner } from '../components/StatusStates';
import { formatDate, formatMoney, formatPrice } from '../utils';

function StatTile({ icon: Icon, label, value, to }) {
  const inner = (
    <>
      <Icon className="h-5 w-5 text-electric-light" />
      <p className="mt-2 text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-slate-400">{label}</p>
    </>
  );
  return to
    ? <Link to={to} className="card p-4 transition hover:border-electric/50">{inner}</Link>
    : <div className="card p-4">{inner}</div>;
}

function ProfileForm() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ display_name: '', bio: '', avatar_url: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setForm({ display_name: user.display_name || '', bio: user.bio || '', avatar_url: user.avatar_url || '' });
  }, [user]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { message } = await authApi.updateMe(form);
      await refreshUser();
      toast.success(message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="card space-y-4 p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><User className="h-5 w-5 text-electric-light" /> Profile information</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label">Username</label><input className="input opacity-60" value={user.username} disabled /></div>
        <div><label className="label">Email</label><input className="input opacity-60" value={user.email} disabled /></div>
        <div><label className="label" htmlFor="display_name">Display name</label><input id="display_name" maxLength={60} className="input" value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} /></div>
        <div><label className="label" htmlFor="avatar_url">Avatar image URL</label><input id="avatar_url" className="input" placeholder="https://…" value={form.avatar_url} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} /></div>
      </div>
      <div>
        <label className="label" htmlFor="bio">Bio</label>
        <textarea id="bio" rows={3} maxLength={500} className="input" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Tell other players about yourself" />
      </div>
      <div className="flex justify-end">
        <button className="btn-primary" disabled={saving}>{saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />} Save profile</button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const toast = useToast();
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    if (form.new_password.length < 8) return toast.error('New password must be at least 8 characters');
    if (form.new_password !== form.confirm) return toast.error('New passwords do not match');
    setSaving(true);
    try {
      await authApi.updateMe({ current_password: form.current_password, new_password: form.new_password });
      toast.success('Password changed');
      setForm({ current_password: '', new_password: '', confirm: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
    return undefined;
  };
  return (
    <form onSubmit={save} className="card space-y-4 p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><KeyRound className="h-5 w-5 text-electric-light" /> Change password</h2>
      {[['current_password', 'Current password', 'current-password'], ['new_password', 'New password', 'new-password'], ['confirm', 'Confirm new password', 'new-password']].map(([k, label, ac]) => (
        <div key={k}>
          <label className="label" htmlFor={k}>{label}</label>
          <input id={k} type="password" autoComplete={ac} className="input" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} required />
        </div>
      ))}
      <div className="flex justify-end"><button className="btn-secondary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />} Update password</button></div>
    </form>
  );
}

function OrderHistory() {
  const { data, loading, error, reload } = useFetch(() => ordersApi.list(), []);
  const [open, setOpen] = useState(null);
  if (loading) return <LoadingState className="py-10" label="Loading orders…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.length) return <EmptyState icon={Receipt} title="No purchases yet" message="Your completed orders will be listed here." action="Visit the store" actionTo="/" />;
  return (
    <div className="space-y-2">
      {data.map((o) => (
        <div key={o.order_id} className="card overflow-hidden">
          <button onClick={() => setOpen(open === o.order_id ? null : o.order_id)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 p-4 text-left text-sm hover:bg-white/[0.02]" aria-expanded={open === o.order_id}>
            <span className="font-semibold text-white">Order #{o.order_id}</span>
            <span className="text-slate-400">{formatDate(o.created_at)}</span>
            <span className="text-slate-400">{o.item_count} game{o.item_count === 1 ? '' : 's'}</span>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs capitalize text-emerald-300">{o.order_status}</span>
            <span className="ml-auto font-semibold text-white">{formatMoney(o.total_amount)}</span>
            <ChevronDown className={`h-4 w-4 text-slate-400 transition ${open === o.order_id ? 'rotate-180' : ''}`} />
          </button>
          {open === o.order_id && (
            <div className="animate-fade-in border-t border-vault-700 p-4">
              <ul className="space-y-2">
                {o.items.map((i) => (
                  <li key={i.game_id} className="flex items-center gap-3 text-sm">
                    <GameImage src={i.cover_image} alt={i.title} className="h-12 w-9 rounded" />
                    <Link to={`/games/${i.game_id}`} className="flex-1 text-slate-200 hover:text-electric-light">{i.title}</Link>
                    <span className="text-slate-300">{formatPrice(i.purchase_price)}</span>
                  </li>
                ))}
              </ul>
              <Link to={`/orders/${o.order_id}`} className="mt-3 inline-block text-xs text-electric-light hover:underline">View receipt →</Link>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function MyReviews() {
  const { data, loading, error, reload } = useFetch(() => reviewsApi.mine(), []);
  if (loading) return <LoadingState className="py-10" label="Loading reviews…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.length) return <EmptyState icon={MessageSquare} title="No reviews yet" message="Review games from your library to help other players." action="Open library" actionTo="/library" />;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {data.map((r) => (
        <Link key={r.review_id} to={`/games/${r.game_id}#reviews`} className="card flex gap-3 p-4 transition hover:border-electric/50">
          <GameImage src={r.cover_image} alt={r.title} className="h-20 w-15 shrink-0 rounded-lg" />
          <div className="min-w-0">
            <p className="font-semibold text-white">{r.title}</p>
            <RatingStars value={r.rating} size="h-3.5 w-3.5" />
            <p className="mt-1 line-clamp-2 text-sm text-slate-400">{r.review_text}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [tab, setTab] = useState('orders');
  useEffect(() => { refreshUser(); }, [refreshUser]); // fresh stats on every visit
  const tabs = [['orders', 'Purchase history', Receipt], ['reviews', 'My reviews', Star], ['settings', 'Account settings', User]];

  return (
    <div className="container-page py-8">
      <div className="card relative overflow-hidden p-6">
        <div className="absolute inset-0 bg-gradient-to-r from-electric/15 via-violet/10 to-cyan/10" />
        <div className="relative flex flex-wrap items-center gap-5">
          <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-electric to-violet text-3xl font-bold text-white shadow-lg shadow-electric/30">
            {user.avatar_url ? <img src={user.avatar_url} alt="" className="h-full w-full object-cover" /> : user.username[0].toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-bold">{user.display_name || user.username}</h1>
            <p className="text-sm text-slate-400">@{user.username} · Member since {formatDate(user.created_at, { year: 'numeric', month: 'long' })}
              {user.role === 'admin' && <span className="ml-2 rounded-full bg-cyan/15 px-2 py-0.5 text-xs font-semibold text-cyan">Admin</span>}</p>
            {user.bio && <p className="mt-2 text-sm text-slate-300">{user.bio}</p>}
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <StatTile icon={Library} label="Games owned" value={user.library_count} to="/library" />
        <StatTile icon={Heart} label="Wishlisted" value={user.wishlist_count} to="/wishlist" />
        <StatTile icon={ShoppingCart} label="In cart" value={user.cart_count} to="/cart" />
        <StatTile icon={Star} label="Reviews" value={user.review_count} />
        <StatTile icon={Wallet} label="Total spent" value={formatMoney(user.total_spent)} />
      </div>

      <div className="no-scrollbar mt-8 flex gap-1 overflow-x-auto border-b border-vault-700">
        {tabs.map(([key, label, Icon]) => (
          <button key={key} onClick={() => setTab(key)}
                  className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${tab === key ? 'border-electric text-white' : 'border-transparent text-slate-400 hover:text-white'}`}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      <div className="mt-6">
        {tab === 'orders' && <OrderHistory />}
        {tab === 'reviews' && <MyReviews />}
        {tab === 'settings' && <div className="grid gap-6 lg:grid-cols-2"><ProfileForm /><PasswordForm /></div>}
      </div>
    </div>
  );
}
