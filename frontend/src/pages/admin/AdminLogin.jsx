import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import PasswordInput from '../../components/PasswordInput';
import { Loader } from '../../components/Status';
import { useAuth } from '../../context/AuthContext';
import { USE_MOCK } from '../../services/api';
import { validators } from '../../utils/format';

export default function AdminLogin() {
  const { isAdmin, adminLogin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (authLoading) return <Loader />;
  if (isAdmin) return <Navigate to="/admin" replace />;

  const submit = async (event) => {
    event.preventDefault();
    if (!validators.email(form.email) || !form.password) {
      setError('Saisissez une adresse e-mail et un mot de passe valides.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await adminLogin(form);
      navigate(state?.from || '/admin', { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-12 text-ink">
      <form onSubmit={submit} className="w-full max-w-[380px]" noValidate>
        <Link to="/" className="mb-8 block text-center text-sm tracking-[.18em] text-soft">FARKOUCHA</Link>
        <h1 className="mb-2 text-center text-2xl font-light">Connexion administrateur</h1>
        <p className="mb-7 text-center text-xs text-muted">Accès réservé à l’équipe d’administration.</p>
        {!USE_MOCK && <p className="mb-5 text-center text-[11px] text-muted">Mode API : utilisez les identifiants du compte administrateur existant. Les identifiants de démo ne fonctionnent qu’en mode simulé.</p>}
        <div className="field">
          <label htmlFor="admin-login-email">Adresse e-mail</label>
          <input
            id="admin-login-email"
            className="input"
            type="email"
            autoComplete="username"
            autoFocus
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="admin-login-password">Mot de passe</label>
          <PasswordInput
            id="admin-login-password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            autoComplete="current-password"
          />
        </div>
        {error && <p className="mb-3 text-[13px] text-danger" role="alert">{error}</p>}
        <button className="btn btn-light w-full" disabled={loading}>
          {loading ? 'Connexion…' : 'Se connecter à l’administration'}
        </button>
        {USE_MOCK && <p className="mt-5 text-center text-[11px] text-muted">Démo : admin@farkoucha.com / admin123</p>}
        <p className="mt-5 text-center text-xs text-muted">
          <Link to="/connexion" className="underline hover:text-white">Connexion client</Link>
        </p>
      </form>
    </main>
  );
}
