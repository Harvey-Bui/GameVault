// Top navigation: logo, main links, categories dropdown, search, cart, account menu.
// Collapses into a slide-down menu on small screens.
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Search, ShoppingCart, Heart, Library, Store, LayoutGrid, ChevronDown, User, LogOut,
  ShieldCheck, Menu, X,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { genresApi } from '../services/api';

/** Closes a dropdown when clicking outside of it. */
function useClickOutside(onOutside) {
  const ref = useRef(null);
  useEffect(() => {
    const handler = (e) => ref.current && !ref.current.contains(e.target) && onOutside();
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onOutside]);
  return ref;
}

const linkClass = ({ isActive }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-white/5 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`;

function SearchBar({ className = '', onDone }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [term, setTerm] = useState('');

  // Keep the box in sync with ?search= when on the browse page.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setTerm(location.pathname === '/browse' ? params.get('search') || '' : '');
  }, [location]);

  const submit = (e) => {
    e.preventDefault();
    const q = term.trim();
    navigate(q ? `/browse?search=${encodeURIComponent(q)}` : '/browse');
    onDone?.();
  };
  return (
    <form onSubmit={submit} className={`relative ${className}`} role="search">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
      <input
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder="Search games…"
        className="input rounded-full py-2 pl-9"
        aria-label="Search games by title"
      />
    </form>
  );
}

function CategoriesMenu() {
  const [open, setOpen] = useState(false);
  const [genres, setGenres] = useState([]);
  const ref = useClickOutside(() => setOpen(false));
  useEffect(() => { genresApi.list().then(setGenres).catch(() => {}); }, []);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className={linkClass({ isActive: open })} aria-expanded={open}>
        <LayoutGrid className="h-4 w-4" /> Categories <ChevronDown className={`h-3.5 w-3.5 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-64 animate-slide-up rounded-xl border border-vault-700 bg-vault-900/95 p-2 shadow-2xl backdrop-blur">
          <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Browse by genre</p>
          <div className="grid grid-cols-2 gap-1">
            {genres.map((g) => (
              <Link key={g.genre_id} to={`/browse?genre=${encodeURIComponent(g.genre_name)}`} onClick={() => setOpen(false)}
                    className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
                {g.genre_name} <span className="text-xs text-slate-500">{g.game_count}</span>
              </Link>
            ))}
          </div>
          <div className="mt-1 border-t border-vault-700 pt-1">
            {[['specials', 'Special offers'], ['free', 'Free to play'], ['featured', 'Featured']].map(([c, label]) => (
              <Link key={c} to={`/browse?category=${c}`} onClick={() => setOpen(false)}
                    className="block rounded-lg px-2 py-1.5 text-sm text-slate-300 hover:bg-white/5 hover:text-white">{label}</Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { user, isAdmin, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => setOpen(false));

  const doLogout = () => {
    logout();
    setOpen(false);
    toast.success('You have been logged out');
    navigate('/');
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-full border border-vault-700 bg-vault-800/70 py-1 pl-1 pr-3 hover:border-electric/50" aria-expanded={open}>
        <span className="grid h-7 w-7 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-electric to-violet text-xs font-bold text-white">
          {user.avatar_url ? <img src={user.avatar_url} alt="" className="h-full w-full object-cover" /> : user.username[0].toUpperCase()}
        </span>
        <span className="hidden max-w-28 truncate text-sm font-medium text-white xl:block">{user.display_name || user.username}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-56 animate-slide-up rounded-xl border border-vault-700 bg-vault-900/95 p-1.5 shadow-2xl backdrop-blur">
          <div className="border-b border-vault-700 px-3 py-2">
            <p className="truncate text-sm font-semibold text-white">{user.username}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          {[['/profile', User, 'Profile & orders'], ['/library', Library, 'Library'], ['/wishlist', Heart, 'Wishlist']].map(([to, Icon, label]) => (
            <Link key={to} to={to} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
          {isAdmin && (
            <Link to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-cyan hover:bg-white/5">
              <ShieldCheck className="h-4 w-4" /> Admin dashboard
            </Link>
          )}
          <button onClick={doLogout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10">
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

function CartButton() {
  const { count } = useCart();
  return (
    <Link to="/cart" className="relative grid h-10 w-10 place-items-center rounded-full text-slate-300 hover:bg-white/5 hover:text-white" aria-label={`Cart (${count} items)`}>
      <ShoppingCart className="h-5 w-5" />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-gradient-to-r from-electric to-violet px-1 text-[11px] font-bold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  return (
    <header className="sticky top-0 z-50 border-b border-vault-700/60 bg-vault-950/80 backdrop-blur-xl">
      <div className="container-page flex h-16 items-center gap-3">
        <Logo />
        <nav className="ml-4 hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={linkClass}><Store className="h-4 w-4" /> Store</NavLink>
          <CategoriesMenu />
          <NavLink to="/wishlist" className={linkClass}><Heart className="h-4 w-4" /> Wishlist</NavLink>
          <NavLink to="/library" className={linkClass}><Library className="h-4 w-4" /> Library</NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <SearchBar className="hidden w-64 xl:block" />
          {user && <CartButton />}
          {user ? (
            <div className="hidden md:block"><UserMenu /></div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link to="/login" className="btn-ghost">Log in</Link>
              <Link to="/register" className="btn-primary">Sign up</Link>
            </div>
          )}
          <button className="grid h-10 w-10 place-items-center rounded-lg text-slate-300 hover:bg-white/5 md:hidden"
                  onClick={() => setMobileOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={mobileOpen}>
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* On medium/large screens the search sits under the bar */}
      <div className="container-page hidden pb-3 md:block xl:hidden"><SearchBar /></div>

      {mobileOpen && (
        <div className="animate-slide-up border-t border-vault-700 bg-vault-950/95 md:hidden">
          <div className="container-page space-y-1 py-4">
            <SearchBar className="mb-3" onDone={() => setMobileOpen(false)} />
            <NavLink to="/" end className={linkClass}><Store className="h-4 w-4" /> Store</NavLink>
            <NavLink to="/browse" className={linkClass}><LayoutGrid className="h-4 w-4" /> Categories</NavLink>
            <NavLink to="/wishlist" className={linkClass}><Heart className="h-4 w-4" /> Wishlist</NavLink>
            <NavLink to="/library" className={linkClass}><Library className="h-4 w-4" /> Library</NavLink>
            {user ? (
              <>
                <NavLink to="/profile" className={linkClass}><User className="h-4 w-4" /> Profile & orders</NavLink>
                {isAdmin && <NavLink to="/admin" className={linkClass}><ShieldCheck className="h-4 w-4" /> Admin dashboard</NavLink>}
                <button onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10">
                  <LogOut className="h-4 w-4" /> Log out ({user.username})
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link to="/login" className="btn-secondary">Log in</Link>
                <Link to="/register" className="btn-primary">Sign up</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
