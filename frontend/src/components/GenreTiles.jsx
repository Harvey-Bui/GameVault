// "Browse by genre" tiles – genres (and their game counts) come from GET /api/genres.
import { Link } from 'react-router-dom';
import { Swords, Compass, Sparkles, Crown, Tractor, Trophy, Skull, Palette, Gamepad2 } from 'lucide-react';

const STYLE = {
  Action: [Swords, 'from-rose-500/30 to-orange-500/10'],
  Adventure: [Compass, 'from-emerald-500/30 to-teal-500/10'],
  RPG: [Sparkles, 'from-violet/40 to-fuchsia-500/10'],
  Strategy: [Crown, 'from-amber-500/30 to-yellow-500/10'],
  Simulation: [Tractor, 'from-lime-500/30 to-green-500/10'],
  Sports: [Trophy, 'from-sky-500/30 to-electric/10'],
  Horror: [Skull, 'from-red-700/40 to-vault-800/10'],
  Indie: [Palette, 'from-cyan/30 to-electric/10'],
};

export default function GenreTiles({ genres }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {genres.map((g) => {
        const [Icon, gradient] = STYLE[g.genre_name] || [Gamepad2, 'from-electric/30 to-violet/10'];
        return (
          <Link key={g.genre_id} to={`/browse?genre=${encodeURIComponent(g.genre_name)}`}
                className={`group relative overflow-hidden rounded-2xl border border-vault-700/60 bg-gradient-to-br ${gradient} p-5 transition-all hover:-translate-y-0.5 hover:border-electric/50`}>
            <Icon className="absolute -bottom-3 -right-3 h-20 w-20 text-white/10 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110" />
            <Icon className="h-6 w-6 text-white" />
            <p className="mt-3 font-display text-lg font-semibold text-white">{g.genre_name}</p>
            <p className="text-xs text-slate-300">{g.game_count} game{g.game_count === 1 ? '' : 's'}</p>
          </Link>
        );
      })}
    </div>
  );
}
