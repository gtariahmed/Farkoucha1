import { useState } from 'react';
import { Link } from 'react-router-dom';
import { OrderBadge, Loader } from '../../components/Status';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import authService from '../../services/authService';
import orderService from '../../services/orderService';
import { dateFr, money, validators } from '../../utils/format';

export default function AccountHome() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name, email: user.email, phone: user.phone || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const { data: orders, loading } = useFetch(() => orderService.mine(), []);

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.name.trim().split(/\s+/).length < 2) er.name = 'Indiquez votre prénom et votre nom.';
    if (form.phone && !validators.phone(form.phone)) er.phone = 'Téléphone invalide.';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    try { setUser(await authService.updateProfile(form)); toast('Profil mis à jour'); }
    catch (err) { toast(err.message, 'error'); }
    finally { setSaving(false); }
  };

  const Err = ({ k }) => (errors[k] ? <span className="field-error">{errors[k]}</span> : null);

  return (
    <>
      <h1 className="mb-5 font-cond text-[30px]">Mon Compte</h1>

      <form onSubmit={submit} className="card mb-5" noValidate>
        <h2 className="mb-4 text-lg">Informations personnelles</h2>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <div className="field"><label>Nom complet <span className="text-danger">*</span></label><input className={`input ${errors.name ? 'err' : ''}`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /><Err k="name" /></div>
          <div className="field"><label>Téléphone</label><input className={`input ${errors.phone ? 'err' : ''}`} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+216 …" /><Err k="phone" /></div>
        </div>
        <div className="field"><label>Email</label><input className="input" value={form.email} readOnly /></div>
        <button className="btn btn-light w-full" disabled={saving}>{saving ? 'Enregistrement…' : 'Mettre à jour'}</button>
      </form>

      <div className="card">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg">Dernières commandes</h2><Link to="/compte/commandes" className="text-xs text-muted hover:text-white">Tout voir →</Link></div>
        {loading ? <Loader /> : !orders?.length ? <p className="py-6 text-center text-muted">Aucune commande pour le moment.</p> : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Commande ID</th><th>Date</th><th>Total</th><th>Statut</th></tr></thead>
              <tbody>
                {orders.slice(0, 5).map((o) => (
                  <tr key={o._id}>
                    <td><Link to={`/compte/commandes/${o._id}`} className="hover:underline">{o.number}</Link></td>
                    <td>{dateFr(o.createdAt)}</td><td>{money(o.total)}</td><td><OrderBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
