import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PasswordInput from '../components/PasswordInput';
import authService from '../services/authService';

// Page ouverte depuis le lien reçu par e-mail : /reinitialiser-mot-de-passe?token=...
export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const { password, confirm } = form;
    if (password.length < 8 || password.length > 72 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return setError('8 à 72 caractères, avec au moins une lettre et un chiffre.');
    }
    if (password !== confirm) return setError('Les mots de passe ne correspondent pas.');
    setError(''); setLoading(true);
    try { setDone((await authService.resetPassword({ token, password, confirmPassword: confirm })).message); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="page flex justify-center !pt-24">
      <form onSubmit={submit} className="w-full max-w-[360px]" noValidate>
        <h1 className="mb-8 text-center text-[26px] font-light">Nouveau mot de passe</h1>
        {!token ? (
          <div className="text-center">
            <p className="mb-6 text-danger">Lien invalide ou incomplet.</p>
            <Link to="/mot-de-passe-oublie" className="btn btn-light w-full">Demander un nouveau lien</Link>
          </div>
        ) : done ? (
          <div className="text-center">
            <p className="mb-6 text-soft">{done}</p>
            <Link to="/connexion" className="btn btn-light w-full">Se connecter</Link>
          </div>
        ) : (
          <>
            <div className="field"><label>Nouveau mot de passe</label>
              <PasswordInput value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={error ? 'err' : ''} autoComplete="new-password" />
            </div>
            <div className="field"><label>Confirmer le mot de passe</label>
              <PasswordInput value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} className={error ? 'err' : ''} autoComplete="new-password" />
              {error && <span className="field-error">{error}</span>}
            </div>
            <button className="btn btn-light w-full" disabled={loading}>{loading ? 'Enregistrement…' : 'Enregistrer le mot de passe'}</button>
            <p className="mt-5 text-center"><Link to="/mot-de-passe-oublie" className="text-xs text-muted hover:text-white">Lien expiré ? Demander un nouveau lien</Link></p>
          </>
        )}
      </form>
    </div>
  );
}
