import { useEffect, useState } from 'react';
import { ErrorBox, Loader } from '../../components/Status';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import adminService from '../../services/adminService';
import { validators } from '../../utils/format';

export default function Settings() {
  const toast = useToast();
  const { data, loading, error } = useFetch(() => adminService.getMeta(), []);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (data) setForm({ ...data.settings }); }, [data]);
  if (loading) return <Loader />;
  if (error) return <ErrorBox message={error} />;
  if (!form) return <Loader />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!validators.email(form.contactEmail)) er.contactEmail = 'Email invalide.';
    if (!validators.phone(form.contactPhone)) er.contactPhone = 'Téléphone invalide.';
    if (!(Number(form.shippingFee) >= 0)) er.shippingFee = 'Montant invalide.';
    if (!(Number(form.freeShippingThreshold) >= 0)) er.freeShippingThreshold = 'Montant invalide.';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    try {
      await adminService.saveMeta({
        settings: {
          ...form,
          shippingFee: Number(form.shippingFee),
          freeShippingThreshold: Number(form.freeShippingThreshold),
        },
      });
      toast('Paramètres enregistrés');
    }
    catch (err) { toast(err.message, 'error'); } finally { setSaving(false); }
  };

  const F = ({ k, label, type = 'text' }) => (<div className="field"><label>{label}</label><input type={type} className={`input ${errors[k] ? 'err' : ''}`} value={form[k]} onChange={set(k)} />{errors[k] && <span className="field-error">{errors[k]}</span>}</div>);

  return (
    <>
      <h1 className="font-cond">Paramètres</h1>
      <form onSubmit={submit} className="card max-w-xl" noValidate>
        <F k="contactEmail" label="Email de contact" type="email" /><F k="contactPhone" label="Téléphone / WhatsApp" />
        <F k="shippingFee" label="Frais de livraison (DT)" type="number" /><F k="freeShippingThreshold" label="Seuil de livraison gratuite (DT)" type="number" />
        <button className="btn btn-light" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
      </form>
    </>
  );
}
