// GameVault wordmark: hexagon "vault dial" icon + gradient text.
import { Link } from 'react-router-dom';

export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="gv-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2f7bff" />
          <stop offset="0.55" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path d="M32 6 54 18.5v27L32 58 10 45.5v-27z" fill="#0b1124" stroke="url(#gv-grad)" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="32" cy="32" r="9" fill="none" stroke="url(#gv-grad)" strokeWidth="4" />
      <path d="M32 23v-7M32 48v-7M23 32h-7M48 32h-7" stroke="url(#gv-grad)" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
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
