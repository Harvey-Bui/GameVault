// GameVault wordmark: hexagon "vault dial" icon + gradient text.
import { Link } from 'react-router-dom';
// Static brand artwork lives in src/assets; Vite bundles it and returns a hashed URL.
import logoMarkUrl from '../assets/logo-mark.svg';

export function LogoMark({ className = 'h-9 w-9' }) {
  return <img src={logoMarkUrl} alt="" aria-hidden="true" className={className} draggable="false" />;
}

export default function Logo({ showTagline = false }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="GameVault home">
      <LogoMark className="h-9 w-9 transition-transform duration-500 group-hover:rotate-[60deg]" />
      <div className="leading-none">
        <span className="font-display text-xl font-bold tracking-tight text-white">
          Game<span className="text-gradient">Vault</span>
        </span>
        {showTagline && <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">Discover. Play. Collect.</p>}
      </div>
    </Link>
  );
}
