import { Link } from 'react-router-dom';
import Logo from './Logo';

export default function Footer() {
  const cols = [
    ['Store', [['/', 'Home'], ['/browse', 'Browse all'], ['/browse?category=specials', 'Special offers'], ['/browse?category=free', 'Free to play']]],
    ['Account', [['/library', 'Library'], ['/wishlist', 'Wishlist'], ['/cart', 'Cart'], ['/profile', 'Profile & orders']]],
    ['Genres', [['/browse?genre=Action', 'Action'], ['/browse?genre=RPG', 'RPG'], ['/browse?genre=Indie', 'Indie'], ['/browse?genre=Horror', 'Horror']]],
  ];
  return (
    <footer className="mt-24 border-t border-vault-700/60 bg-vault-950">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo showTagline />
          <p className="mt-4 max-w-xs text-sm text-slate-500">
            A university database systems project: a full-stack digital game marketplace built with React, Express and PostgreSQL.
          </p>
        </div>
        {cols.map(([title, links]) => (
          <div key={title}>
            <h4 className="mb-3 text-sm font-semibold text-white">{title}</h4>
            <ul className="space-y-2">
              {links.map(([to, label]) => (
                <li key={label}><Link to={to} className="text-sm text-slate-400 hover:text-electric-light">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-vault-700/60 py-5 text-center text-xs text-slate-600">
        © {new Date().getFullYear()} GameVault · Educational project · Game artwork and trademarks belong to their respective owners.
      </div>
    </footer>
  );
}
