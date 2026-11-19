// A titled, horizontally scrollable row of game cards (Popular, New releases…).
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import GameCard from './GameCard';
import { CardSkeletons, ErrorState } from './StatusStates';

export function SectionHeader({ icon: Icon, title, subtitle, to, linkLabel = 'See all', children }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="flex items-center gap-2.5 text-2xl font-bold">
          {Icon && <Icon className="h-6 w-6 text-electric-light" />} {title}
        </h2>
        {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        {children}
        {to && (
          <Link to={to} className="flex shrink-0 items-center gap-1 text-sm font-medium text-electric-light hover:text-cyan">
            {linkLabel} <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </div>
  );
}

export default function GameShelf({ title, subtitle, icon, to, games, loading, error, onRetry, showDate }) {
  const scroller = useRef(null);
  const scroll = (dir) => scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.8, behavior: 'smooth' });

  return (
    <section className="mt-14">
      <SectionHeader title={title} subtitle={subtitle} icon={icon} to={to}>
        <div className="hidden gap-1 sm:flex">
          <button onClick={() => scroll(-1)} className="grid h-8 w-8 place-items-center rounded-full border border-vault-700 text-slate-400 hover:border-electric hover:text-white" aria-label={`Scroll ${title} left`}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button onClick={() => scroll(1)} className="grid h-8 w-8 place-items-center rounded-full border border-vault-700 text-slate-400 hover:border-electric hover:text-white" aria-label={`Scroll ${title} right`}>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </SectionHeader>
      {error ? <ErrorState message={error} onRetry={onRetry} />
        : loading ? <CardSkeletons count={5} className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5" />
          : (
            <div ref={scroller} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
              {games.map((g) => (
                <GameCard key={g.game_id} game={g} showDate={showDate} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[calc(20%-13px)]" />
              ))}
            </div>
          )}
    </section>
  );
}
