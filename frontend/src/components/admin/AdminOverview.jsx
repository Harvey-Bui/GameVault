// Admin "Overview" tab – sales statistics from GET /api/admin/dashboard.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DollarSign, Users, Gamepad2, Receipt, Package, Star, TrendingUp } from 'lucide-react';
import GameImage from '../GameImage';
import { formatMoney, formatDate } from '../../utils';

function StatCard({ icon: Icon, label, value, hint, accent = 'from-electric to-violet' }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        <div className={`grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br ${accent} text-white`}><Icon className="h-4 w-4" /></div>
      </div>
      <p className="mt-3 text-2xl font-bold text-white">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

/** Simple dependency-free SVG bar chart of revenue per day. */
function RevenueChart({ days }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(...days.map((d) => d.revenue), 1);
  const W = 600; const H = 180; const gap = 4;
  const bw = (W - gap * (days.length - 1)) / days.length;
  const shown = hover ?? days.length - 1;
  return (
    <div className="card p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold"><TrendingUp className="h-4 w-4 text-cyan" /> Revenue – last 30 days</h3>
        <p className="text-sm text-slate-400">
          {formatDate(days[shown].day)}: <span className="font-semibold text-white">{formatMoney(days[shown].revenue)}</span> · {days[shown].orders} order{days[shown].orders === 1 ? '' : 's'}
        </p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-48 w-full" preserveAspectRatio="none" role="img" aria-label="Daily revenue bar chart" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#22d3ee" /><stop offset="1" stopColor="#2f7bff" /></linearGradient>
        </defs>
        {days.map((d, i) => {
          const h = Math.max((d.revenue / max) * (H - 10), d.revenue > 0 ? 4 : 2);
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)}>
              <rect x={i * (bw + gap)} y={0} width={bw} height={H} fill="transparent" />
              <rect x={i * (bw + gap)} y={H - h} width={bw} height={h} rx={3}
                    fill={d.revenue > 0 ? 'url(#bar)' : '#1f2a4d'} opacity={hover === null || hover === i ? 1 : 0.45} />
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex justify-between text-xs text-slate-500"><span>{formatDate(days[0].day)}</span><span>Today</span></div>
    </div>
  );
}

export default function AdminOverview({ data }) {
  const t = data.totals;
  const maxGenre = Math.max(...data.genre_sales.map((g) => g.revenue), 1);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={DollarSign} label="Total revenue" value={formatMoney(t.revenue)} hint={`${formatMoney(t.revenue_30d)} in the last 30 days`} accent="from-emerald-500 to-cyan" />
        <StatCard icon={Receipt} label="Orders" value={t.order_count} hint={`Avg. order ${formatMoney(t.avg_order_value)}`} />
        <StatCard icon={Users} label="Registered users" value={t.user_count} hint={`${t.admin_count} admin${t.admin_count === 1 ? '' : 's'}`} accent="from-violet to-fuchsia-500" />
        <StatCard icon={Gamepad2} label="Games in store" value={t.game_count} hint={`${t.genre_count} genres · ${t.review_count} reviews`} accent="from-amber-500 to-rose-500" />
      </div>

      <RevenueChart days={data.daily_revenue} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 flex items-center gap-2 font-semibold"><Package className="h-4 w-4 text-electric-light" /> Best sellers</h3>
          <ol className="space-y-3">
            {data.top_games.map((g, i) => (
              <li key={g.game_id} className="flex items-center gap-3">
                <span className="w-5 text-sm font-bold text-slate-500">{i + 1}</span>
                <GameImage src={g.cover_image} alt={g.title} className="h-12 w-9 rounded" />
                <Link to={`/games/${g.game_id}`} className="flex-1 text-sm font-medium text-white hover:text-electric-light">{g.title}</Link>
                <span className="text-xs text-slate-400">{g.units} sold</span>
                <span className="w-20 text-right text-sm font-semibold text-white">{formatMoney(g.revenue)}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="card p-5">
          <h3 className="mb-4 flex items-center gap-2 font-semibold"><Star className="h-4 w-4 text-electric-light" /> Revenue by genre</h3>
          <p className="mb-3 text-xs text-slate-500">A game with several genres counts toward each of them.</p>
          <div className="space-y-2.5">
            {data.genre_sales.map((g) => (
              <div key={g.genre_name} className="grid grid-cols-[90px_1fr_80px] items-center gap-3 text-sm">
                <span className="text-slate-300">{g.genre_name}</span>
                <div className="h-2.5 overflow-hidden rounded-full bg-vault-800">
                  <div className="h-full rounded-full bg-gradient-to-r from-electric to-violet" style={{ width: `${(g.revenue / maxGenre) * 100}%` }} />
                </div>
                <span className="text-right text-slate-200">{formatMoney(g.revenue)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="mb-3 font-semibold">Recent orders</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-vault-700/60">
              {data.recent_orders.map((o) => (
                <tr key={o.order_id}>
                  <td className="py-2.5"><Link to={`/orders/${o.order_id}`} className="font-medium text-electric-light hover:underline">#{o.order_id}</Link></td>
                  <td className="text-slate-300">{o.username}</td>
                  <td className="text-slate-400">{new Date(o.created_at).toLocaleString()}</td>
                  <td className="text-right font-semibold text-white">{formatMoney(o.total_amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
