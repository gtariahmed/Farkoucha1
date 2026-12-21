import { useState } from 'react';
import { Link } from 'react-router-dom';
import authService from '../services/authService';
import { validators } from '../utils/format';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!validators.email(email)) return setError('Veuillez saisir un email valide.');
    setError(''); setLoading(true);
    try { setSent((await authService.forgotPassword({ email })).message); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="page flex justify-center !pt-24">
      <form onSubmit={submit} className="w-full max-w-[360px]" noValidate>
        <h1 className="mb-8 text-center text-[26px] font-light">Mot de passe oublié</h1>
        {sent ? (
          <div className="text-center">
            <p className="mb-6 text-soft">{sent}</p>
            <Link to="/connexion" className="btn btn-light w-full">Retour à la connexion</Link>
          </div>
        ) : (
          <>
            <div className="field">
              <label>Votre adresse e-mail</label>
              <input type="email" className={`input ${error ? 'err' : ''}`} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Votre adresse e-mail" />
              {error && <span className="field-error">{error}</span>}
            </div>
            <button className="btn btn-light w-full" disabled={loading}>{loading ? 'Envoi…' : 'Envoyer le lien de réinitialisation'}</button>
            <p className="mt-5 text-center"><Link to="/connexion" className="text-xs text-muted hover:text-white">← Retour à la connexion</Link></p>
          </>
        )}
      </form>
    </div>
  );
}
