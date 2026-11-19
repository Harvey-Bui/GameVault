// Large rotating banner of featured games (data comes from GET /api/games?category=featured).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight, Star } from 'lucide-react';
import GameImage from './GameImage';
import Price from './Price';

export default function HeroCarousel({ games }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = games.length;

  useEffect(() => {
    if (paused || count < 2) return undefined;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
    return () => clearInterval(t);
  }, [paused, count]);

  if (!count) return null;
  const go = (d) => setIndex((i) => (i + d + count) % count);

  return (
    <section className="relative overflow-hidden rounded-3xl border border-vault-700/60 shadow-2xl shadow-black/40"
             onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} aria-roledescription="carousel">
      <div className="relative aspect-[16/10] sm:aspect-[21/9]">
        {games.map((g, i) => (
          <div key={g.game_id} className={`absolute inset-0 transition-opacity duration-700 ${i === index ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
               aria-hidden={i !== index}>
            <GameImage src={g.banner_image} alt={g.title} className="h-full w-full" eager={i === 0} />
            <div className="absolute inset-0 bg-gradient-to-r from-vault-950 via-vault-950/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-vault-950/90 via-transparent to-transparent" />
            <div className="absolute inset-0 flex items-end p-5 sm:items-center sm:p-10 lg:p-14">
              <div className="max-w-xl">
                <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-cyan/30 bg-cyan/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-cyan">
                  <Star className="h-3 w-3 fill-cyan" /> Featured
                </span>
                <h2 className="text-3xl font-extrabold leading-tight sm:text-5xl">{g.title}</h2>
                <p className="mt-2 text-sm text-slate-300">{g.developer_name} · {(g.genres || []).join(', ')}</p>
                {g.description && <p className="mt-3 line-clamp-2 hidden text-slate-300 sm:block">{g.description}</p>}
                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <Link to={`/games/${g.game_id}`} className="btn-primary px-6 py-3 text-base" tabIndex={i === index ? 0 : -1}>
                    View Game <ArrowRight className="h-4 w-4" />
                  </Link>
                  <div className="rounded-xl bg-vault-950/60 px-3 py-2 backdrop-blur">
                    <Price price={g.price} finalPrice={g.final_price} discount={g.discount_percentage} size="lg" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <button onClick={() => go(-1)} aria-label="Previous featured game"
                  className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-vault-950/60 text-white backdrop-blur transition hover:bg-electric sm:grid">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button onClick={() => go(1)} aria-label="Next featured game"
                  className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-vault-950/60 text-white backdrop-blur transition hover:bg-electric sm:grid">
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="absolute right-4 top-4 flex gap-1.5 sm:bottom-4 sm:right-5 sm:top-auto">
            {games.map((g, i) => (
              <button key={g.game_id} onClick={() => setIndex(i)} aria-label={`Show ${g.title}`}
                      className={`h-1.5 rounded-full transition-all ${i === index ? 'w-8 bg-gradient-to-r from-electric to-cyan' : 'w-3 bg-white/30 hover:bg-white/60'}`} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
