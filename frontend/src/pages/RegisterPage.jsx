import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Spinner } from '../components/StatusStates';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

/** Client-side checks mirror the backend rules (the backend re-validates everything). */
function validate(f) {
  const errors = {};
  if (!/^[a-zA-Z0-9_]{3,30}$/.test(f.username)) errors.username = '3–30 characters: letters, numbers and underscores';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) errors.email = 'Enter a valid email address';
  if (f.password.length < 8) errors.password = 'At least 8 characters';
  if (f.confirm !== f.password) errors.confirm = 'Passwords do not match';
  return errors;
}

export default function RegisterPage() {
  const { register, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user && !submitting) return <Navigate to={from} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    setServerError('');
    try {
      await register({ username: form.username, email: form.email, password: form.password });
      toast.success(`Welcome to GameVault, ${form.username}!`);
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(err.message);
      setSubmitting(false);
    }
  };

  const field = (key, label, type = 'text', autoComplete) => (
    <div>
      <label className="label" htmlFor={key}>{label}</label>
      <input id={key} type={type} autoComplete={autoComplete} className={`input ${errors[key] ? 'border-rose-500/60' : ''}`} value={form[key]} onChange={set(key)} aria-invalid={!!errors[key]} />
      {errors[key] && <p className="mt-1 text-xs text-rose-400">{errors[key]}</p>}
    </div>
  );

  return (
    <AuthLayout title="Create your account" subtitle="Join GameVault and start building your collection.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {field('username', 'Username', 'text', 'username')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password', 'password', 'new-password')}
        {field('confirm', 'Confirm password', 'password', 'new-password')}
        {serverError && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300" role="alert">{serverError}</p>}
        <button type="submit" className="btn-primary w-full py-3" disabled={submitting}>
          {submitting ? <Spinner className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />} Create account
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">
        Already have an account? <Link to="/login" state={{ from }} className="font-semibold text-electric-light hover:underline">Log in</Link>
      </p>
    </AuthLayout>
  );
}
