import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validators } from '../utils/format';

const registrationPhonePattern = /^\+?[0-9 ]{8,15}$/;
const apiFieldMap = {
  firstName: 'name',
  lastName: 'name',
  email: 'email',
  phone: 'phone',
  password: 'password',
  confirmPassword: 'confirm',
};

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '', marketing: false, terms: false });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    const [firstName = '', ...lastNameParts] = form.name.trim().split(/\s+/);
    const lastName = lastNameParts.join(' ');
    if (firstName.length < 2 || firstName.length > 50 || lastName.length < 2 || lastName.length > 50) {
      er.name = 'Le prénom et le nom doivent contenir entre 2 et 50 caractères chacun.';
    }
    if (!validators.email(form.email)) er.email = 'Email invalide.';
    if (!registrationPhonePattern.test(form.phone.trim())) er.phone = 'Téléphone invalide (8 à 15 caractères).';
    if (form.password.length < 8 || form.password.length > 72 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      er.password = '8 à 72 caractères, avec au moins une lettre et un chiffre.';
    }
    if (form.confirm !== form.password) er.confirm = 'Les mots de passe ne correspondent pas.';
    if (!form.terms) er.terms = "Vous devez accepter les conditions d'utilisation.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password, confirmPassword: form.confirm });
      toast('Compte créé avec succès !');
      navigate('/compte', { replace: true });
    } catch (err) {
      const details = err.response?.data?.details;
      if (Array.isArray(details) && details.length) {
        const fieldErrors = {};
        const formMessages = [];
        details.forEach(({ champ, message }) => {
          const field = apiFieldMap[champ];
          if (!field) {
            formMessages.push(message);
            return;
          }
          fieldErrors[field] = fieldErrors[field] ? `${fieldErrors[field]} ${message}` : message;
        });
        setErrors({
          ...fieldErrors,
          ...(formMessages.length ? { form: formMessages.join(' ') } : {}),
          ...(!Object.keys(fieldErrors).length && !formMessages.length ? { form: err.message } : {}),
        });
      } else {
        setErrors({ form: err.message });
      }
    } finally { setLoading(false); }
  };

  const Err = ({ k }) => (errors[k] ? <span className="field-error">{errors[k]}</span> : null);

  return (
    <div className="page flex justify-center !pt-14">
      <form onSubmit={submit} className="w-full max-w-[400px]" noValidate>
        <h1 className="mb-7 text-center text-[26px] font-light">Créer votre compte</h1>
        <div className="field"><label>Nom complet</label><input className={`input ${errors.name ? 'err' : ''}`} value={form.name} onChange={set('name')} placeholder="Ahmed Gtari" autoComplete="name" /><Err k="name" /></div>
        <div className="field"><label>Adresse e-mail</label><input type="email" className={`input ${errors.email ? 'err' : ''}`} value={form.email} onChange={set('email')} autoComplete="email" /><Err k="email" /></div>
        <div className="field"><label>Téléphone</label><input className={`input ${errors.phone ? 'err' : ''}`} value={form.phone} onChange={set('phone')} placeholder="+216 …" autoComplete="tel" /><Err k="phone" /></div>
        <div className="field"><label>Mot de passe</label><PasswordInput value={form.password} onChange={set('password')} className={errors.password ? 'err' : ''} autoComplete="new-password" /><Err k="password" /></div>
        <div className="field"><label>Confirmer le mot de passe</label><PasswordInput value={form.confirm} onChange={set('confirm')} className={errors.confirm ? 'err' : ''} autoComplete="new-password" /><Err k="confirm" /></div>

        <label className="check"><input type="checkbox" checked={form.marketing} onChange={set('marketing')} /> Autoriser FARKOUCHA à utiliser mes préférences pour des offres personnalisées</label>
        <label className="check"><input type="checkbox" checked={form.terms} onChange={set('terms')} /> <span>J'accepte les <Link to="/cgv" className="underline">Conditions d'Utilisation</Link></span></label>
        {errors.terms && <div className="field-error mb-3">{errors.terms}</div>}
        {errors.form && <div className="mb-3 text-[13px] text-danger">{errors.form}</div>}

        <button className="btn btn-light w-full" disabled={loading}>{loading ? 'Création…' : 'Créer mon compte'}</button>
        <p className="mt-6 flex items-center justify-center gap-3 text-[13px]">Vous avez déjà un compte ? <Link to="/connexion" className="btn btn-outline btn-sm">Se connecter</Link></p>
      </form>
    </div>
  );
}
