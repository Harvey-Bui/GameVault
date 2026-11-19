// Admin dashboard (admin role only – enforced by ProtectedRoute AND by the API).
import { useSearchParams } from 'react-router-dom';
import { LayoutDashboard, Gamepad2, Tags, Users, Receipt, ShieldCheck } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import { adminApi, genresApi } from '../services/api';
import AdminOverview from '../components/admin/AdminOverview';
import { GamesTab, GenresTab, UsersTab, OrdersTab } from '../components/admin/AdminTables';
import { LoadingState, ErrorState } from '../components/StatusStates';

const TABS = [
  ['overview', 'Overview', LayoutDashboard],
  ['games', 'Games', Gamepad2],
  ['genres', 'Genres', Tags],
  ['users', 'Users', Users],
  ['orders', 'Orders', Receipt],
];

export default function AdminDashboardPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'overview';
  const dashboard = useFetch(() => (tab === 'overview' ? adminApi.dashboard() : Promise.resolve(null)), [tab]);
  const genres = useFetch(() => genresApi.list(), []);

  return (
    <div className="container-page py-8">
      <div className="mb-6">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-cyan"><ShieldCheck className="h-4 w-4" /> Administrator</p>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Admin Dashboard</h1>
      </div>

      <div className="no-scrollbar mb-6 flex gap-1 overflow-x-auto rounded-2xl border border-vault-700 bg-vault-900/70 p-1">
        {TABS.map(([key, label, Icon]) => (
          <button key={key} onClick={() => setParams({ tab: key })}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${tab === key ? 'bg-gradient-to-r from-electric to-violet text-white shadow-lg shadow-electric/20' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (dashboard.error ? <ErrorState message={dashboard.error} onRetry={dashboard.reload} />
        : dashboard.loading || !dashboard.data ? <LoadingState /> : <AdminOverview data={dashboard.data} />)}
      {tab === 'games' && <GamesTab genres={genres.data || []} />}
      {tab === 'genres' && (genres.error ? <ErrorState message={genres.error} onRetry={genres.reload} />
        : genres.loading ? <LoadingState /> : <GenresTab genres={genres.data} reload={genres.reload} />)}
      {tab === 'users' && <UsersTab />}
      {tab === 'orders' && <OrdersTab />}
    </div>
  );
}
