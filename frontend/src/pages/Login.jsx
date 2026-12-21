import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { USE_MOCK } from '../services/api';
import { validators } from '../utils/format';

const SOCIAL = [
  { name: 'Google', color: '#ea4335', letter: 'G' },
  { name: 'Apple', color: '#ffffff', letter: '' },
  { name: 'Facebook', color: '#1877f2', letter: 'f' },
];

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!validators.email(form.email)) er.email = 'Email invalide.';
    if (!form.password) er.password = 'Mot de passe requis.';
    setErrors(er);
    if (Object.keys(er).length) return;
    setLoading(true);
    try {
      const u = await login(form);
      toast(`Bienvenue ${u.name.split(' ')[0]} !`);
      navigate(state?.from || '/compte', { replace: true });
    } catch (err) {
      setErrors({ form: err.message });
    } finally { setLoading(false); }
  };

  return (
    <div className="page flex justify-center !pt-16">
      <form onSubmit={submit} className="w-full max-w-[360px]" noValidate>
        <h1 className="mb-8 text-center text-2xl font-light sm:text-[26px]">Identifiez-vous à votre compte</h1>

        <div className="field">
          <label>Adresse e-mail</label>
          <input className={`input ${errors.email ? 'err' : ''}`} type="email" value={form.email} autoFocus
            onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>
        <div className="field">
          <div className="flex justify-between"><label>Mot de passe</label><Link to="/mot-de-passe-oublie" className="text-xs text-soft hover:text-white">Mot de passe oublié ?</Link></div>
          <PasswordInput value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={errors.password ? 'err' : ''} autoComplete="current-password" />
          {errors.password && <span className="field-error">{errors.password}</span>}
        </div>
        {errors.form && <div className="mb-3 text-[13px] text-danger">{errors.form}</div>}

        <button className="btn btn-light w-full" disabled={loading}>{loading ? 'Connexion…' : 'Se connecter →'}</button>

        <p className="mb-3 mt-6 text-center text-[13px]">Nouveau sur FARKOUCHA ?</p>
        <Link to="/inscription" className="btn btn-outline w-full">Créer un compte</Link>

        <div className="my-6 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
        <div className="grid grid-cols-3 gap-3">
          {SOCIAL.map((s) => (
            <button key={s.name} type="button" onClick={() => toast(`Connexion ${s.name} bientôt disponible.`, 'error')}
              className="flex flex-col items-center gap-1.5 rounded-md border border-line bg-card px-1 py-3 text-[11px] text-soft transition hover:border-zinc-500">
              <span className="text-lg font-bold leading-none" style={{ color: s.color }}>{s.letter || '●'}</span>
              Continuer avec {s.name}
            </button>
          ))}
        </div>
        {USE_MOCK && <p className="mt-6 text-center text-[11px] text-muted">Démo client : ahmed@farkoucha.com / user1234</p>}
      </form>
    </div>
  );
}
