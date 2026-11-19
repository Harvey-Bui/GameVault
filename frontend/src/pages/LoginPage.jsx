import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, Eye, EyeOff } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Spinner } from '../components/StatusStates';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [form, setForm] = useState({ login: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user && !submitting) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.login.trim() || !form.password) return setError('Enter your username/email and password');
    setSubmitting(true);
    setError('');
    try {
      toast.success(await login(form.login.trim(), form.password));
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to access your library, cart and wishlist.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="login">Username or email</label>
          <input id="login" className="input" autoComplete="username" value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} autoFocus />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <div className="relative">
            <input id="password" type={showPw ? 'text' : 'password'} className="input pr-10" autoComplete="current-password"
                   value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white" aria-label={showPw ? 'Hide password' : 'Show password'}>
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        {error && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300" role="alert">{error}</p>}
        <button type="submit" className="btn-primary w-full py-3" disabled={submitting}>
          {submitting ? <Spinner className="h-4 w-4" /> : <LogIn className="h-4 w-4" />} Log in
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">
        New to GameVault? <Link to="/register" state={{ from }} className="font-semibold text-electric-light hover:underline">Create an account</Link>
      </p>
      <div className="mt-8 rounded-xl border border-vault-700 bg-vault-900/60 p-4 text-xs text-slate-400">
        <p className="mb-1 font-semibold text-slate-300">Demo accounts</p>
        <p>Admin: <code className="text-cyan">admin</code> / <code className="text-cyan">Admin@123</code></p>
        <p>Player: <code className="text-cyan">alex_gamer</code> / <code className="text-cyan">Password@123</code></p>
      </div>
    </AuthLayout>
  );
}
