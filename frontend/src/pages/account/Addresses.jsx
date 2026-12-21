import { useState } from 'react';
import { IconTrash } from '../../components/Icons';
import { ErrorBox, Loader } from '../../components/Status';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import authService from '../../services/authService';
import { validators } from '../../utils/format';

const EMPTY = { label: '', fullName: '', phone: '', address: '', city: '', zip: '' };

export default function Addresses() {
  const toast = useToast();
  const { data: addresses, setData, loading, error } = useFetch(() => authService.listAddresses(), []);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [adding, setAdding] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const add = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.label.trim()) er.label = 'Nom requis (ex : Domicile).';
    if (form.fullName.trim().length < 3) er.fullName = 'Nom complet requis.';
    if (!validators.phone(form.phone)) er.phone = 'Téléphone invalide.';
    if (form.address.trim().length < 5) er.address = 'Adresse requise.';
    if (!form.city.trim()) er.city = 'Ville requise.';
    if (!/^\d{4}$/.test(form.zip)) er.zip = '4 chiffres.';
    setErrors(er);
    if (Object.keys(er).length) return;
    try {
      const address = await authService.addAddress(form);
      setData((items) => [address, ...items]);
      setForm(EMPTY);
      setAdding(false);
      toast('Adresse ajoutée');
    }
    catch (err) { toast(err.message, 'error'); }
  };

  const remove = async (id) => {
    try {
      await authService.removeAddress(id);
      setData((items) => items.filter((address) => address._id !== id));
      toast('Adresse supprimée');
    }
    catch (err) { toast(err.message, 'error'); }
  };

  const Err = ({ k }) => (errors[k] ? <span className="field-error">{errors[k]}</span> : null);
  const F = ({ k, label, ph }) => (<div className="field"><label>{label}</label><input className={`input ${errors[k] ? 'err' : ''}`} value={form[k]} onChange={set(k)} placeholder={ph} /><Err k={k} /></div>);

  return (
    <>
      <div className="mb-5 flex items-center justify-between"><h1 className="font-cond text-[30px]">Mes adresses</h1>
        <button className="btn btn-light btn-sm" onClick={() => setAdding((a) => !a)}>{adding ? 'Annuler' : '+ Ajouter'}</button></div>

      {adding && (
        <form onSubmit={add} className="card mb-5 animate-fadeUp" noValidate>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <F k="label" label="Nom de l'adresse" ph="Domicile" /><F k="fullName" label="Nom complet" />
            <F k="phone" label="Téléphone" ph="+216 …" /><F k="address" label="Adresse" />
            <F k="city" label="Ville" /><F k="zip" label="Code postal" ph="2080" />
          </div>
          <button className="btn btn-light">Enregistrer l'adresse</button>
        </form>
      )}

      {loading && <Loader />}
      {error && <ErrorBox message={error} />}
      {!loading && !error && !addresses?.length ? <div className="card py-10 text-center text-muted">Aucune adresse enregistrée.</div> : null}
      {!loading && !error && addresses?.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <div key={a._id} className="card relative">
              <div className="mb-1 font-medium">{a.label}</div>
              <div className="text-[13px] text-soft">{a.fullName}<br />{a.address}<br />{a.city} {a.zip}<br />{a.phone}</div>
              <button className="absolute right-4 top-4 text-muted hover:text-danger" onClick={() => remove(a._id)} aria-label="Supprimer"><IconTrash size={16} /></button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
