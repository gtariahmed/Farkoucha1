import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { IconCard, IconCheck, IconTruck } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import useFetch from '../hooks/useFetch';
import orderService from '../services/orderService';
import storeService from '../services/storeService';
import { money, validators } from '../utils/format';
import { SHIPPING } from './Cart';

// Les 24 gouvernorats de Tunisie (la liste précédente en oubliait 14 : impossible d'y être livré).
const GOVERNORATES = [
  'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba', 'Kairouan', 'Kasserine', 'Kébili',
  'Le Kef', 'Mahdia', 'La Manouba', 'Médenine', 'Monastir', 'Nabeul', 'Sfax', 'Sidi Bouzid', 'Siliana',
  'Sousse', 'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan',
];

const Step = ({ n, label, on }) => (
  <div className={`flex items-center gap-2.5 text-xs ${on ? 'font-medium text-ink' : 'text-muted'}`}>
    <i className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] not-italic ${on ? 'bg-ink text-white' : 'bg-zinc-300 text-zinc-600'}`}>{n}</i>{label}
  </div>
);

export default function Checkout() {
  const { items, subtotal, clear } = useCart();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: storeMeta, loading: settingsLoading, error: settingsError } = useFetch(() => storeService.meta(), []);
  const shipping = storeMeta
    ? (subtotal >= storeMeta.freeShippingThreshold ? 0 : storeMeta.shippingFee)
    : SHIPPING;
  const [form, setForm] = useState({
    fullName: user?.name || '', phone: user?.phone || '', address: '', governorate: 'Ariana', city: '', zip: '',
  });
  const [payment, setPayment] = useState('cod');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(null);

  if (!items.length && !done) return <Navigate to="/panier" replace />;

  const blockedItems = items.filter((i) => i.problem);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e = {};
    if (form.fullName.trim().length < 3) e.fullName = 'Nom complet requis.';
    if (!validators.phone(form.phone)) e.phone = 'Numéro de téléphone invalide.';
    if (form.address.trim().length < 5) e.address = 'Adresse requise.';
    if (form.city.trim().length < 2) e.city = 'Ville requise.';
    if (!/^\d{4}$/.test(form.zip)) e.zip = 'Code postal à 4 chiffres.';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async () => {
    if (!storeMeta || settingsError) return toast('Les frais de livraison ne sont pas disponibles.', 'error');
    if (blockedItems.length) return toast('Certains articles ne sont plus disponibles : modifiez votre panier.', 'error');
    if (!validate()) return toast('Veuillez corriger le formulaire.', 'error');
    setLoading(true);
    try {
      const order = await orderService.create({
        items: items.map((i) => ({ product: i.productId, name: i.name, size: i.size, color: i.color, qty: i.qty, price: i.price, type: i.type, design: i.design })),
        subtotal, shipping, total: subtotal + shipping, paymentMethod: payment, address: form,
      });
      clear();
      setDone(order);
    } catch (err) {
      toast(err.message, 'error');
    } finally { setLoading(false); }
  };

  const Err = ({ k }) => (errors[k] ? <span className="field-error">{errors[k]}</span> : null);

  return (
    <div className="light bg-paper text-ink">
      <div className="page !pt-8">
        <div className="mb-9 flex justify-center gap-8 sm:gap-14">
          <Step n={1} label="Adresse" on={!done} />
          <Step n={2} label="Paiement" on={!done} />
          <Step n={3} label="Confirmation" on={!!done} />
        </div>

        {done ? (
          <div className="mx-auto my-10 max-w-[480px] text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-ink text-white"><IconCheck size={28} /></div>
            <h2 className="mb-2.5 font-cond text-[26px]">Merci pour votre commande !</h2>
            <p className="mb-1 text-zinc-600">Commande n° <strong>{done.number}</strong></p>
            <p className="mb-6 text-zinc-600">Total : {money(done.total)} · {done.paymentMethod === 'cod' ? 'Paiement à la livraison' : 'Paiement en ligne'}</p>
            <div className="flex justify-center gap-3">
              {user && <Link to="/compte/commandes" className="btn btn-dark">Mes commandes</Link>}
              <Link to="/boutique" className="btn btn-outline-dark">Continuer mes achats</Link>
            </div>
          </div>
        ) : (
          <div className="mx-auto grid max-w-[920px] gap-10 md:grid-cols-2">
            <div>
              <h3 className="mb-4 text-sm font-medium">Informations de livraison</h3>
              <div className="field"><label>Nom complet *</label><input className={`input ${errors.fullName ? 'err' : ''}`} value={form.fullName} onChange={set('fullName')} placeholder="Ahmed Gtari" /><Err k="fullName" /></div>
              <div className="field"><label>Téléphone *</label><input className={`input ${errors.phone ? 'err' : ''}`} value={form.phone} onChange={set('phone')} placeholder="+216 25 311 384" /><Err k="phone" /></div>
              <div className="field"><label>Adresse *</label><input className={`input ${errors.address ? 'err' : ''}`} value={form.address} onChange={set('address')} placeholder="Rue, numéro, immeuble" /><Err k="address" /></div>
              <div className="field"><label>Gouvernorat *</label>
                <select className="input" value={form.governorate} onChange={set('governorate')}>{GOVERNORATES.map((g) => <option key={g}>{g}</option>)}</select>
              </div>
              <div className="field"><label>Ville *</label><input className={`input ${errors.city ? 'err' : ''}`} value={form.city} onChange={set('city')} placeholder="La Soukra" /><Err k="city" /></div>
              <div className="field"><label>Code postal *</label><input className={`input ${errors.zip ? 'err' : ''}`} value={form.zip} onChange={set('zip')} placeholder="2080" maxLength={4} inputMode="numeric" /><Err k="zip" /></div>
              <Link to="/panier" className="text-xs text-zinc-600 hover:text-ink">← Retour</Link>
            </div>

            <div>
              <h3 className="mb-4 text-sm font-medium">Mode de paiement</h3>
              {[
                { v: 'cod', t: 'Paiement à la livraison', d: 'Payez en espèces à la réception de votre commande.', icon: IconTruck },
                { v: 'online', t: 'Paiement en ligne', d: 'Carte bancaire, e-DINAR et autres moyens de paiement sécurisés.', icon: IconCard },
              ].map((o) => (
                <label key={o.v} className={`mb-3 flex cursor-pointer items-start gap-3 rounded-md border bg-white p-4 transition ${payment === o.v ? 'border-ink' : 'border-edge'}`}>
                  <input type="radio" name="pay" checked={payment === o.v} onChange={() => setPayment(o.v)} className="mt-1 accent-black" />
                  <div className="flex-1">
                    <strong className="block text-[13px] font-medium">{o.t}</strong>
                    <small className="text-[11.5px] text-zinc-500">{o.d}</small>
                    {o.v === 'online' && <div className="mt-2.5 flex gap-2 text-[10px] font-bold text-blue-900"><span className="rounded bg-blue-50 px-1.5 py-0.5">VISA</span><span className="rounded bg-orange-50 px-1.5 py-0.5 text-orange-700">MASTERCARD</span><span className="rounded bg-blue-50 px-1.5 py-0.5">e-DINAR</span></div>}
                  </div>
                  <o.icon size={18} className="text-zinc-500" />
                </label>
              ))}

              <div className="mb-4 rounded-md border border-edge bg-white px-4 py-3.5 text-[12.5px]">
                <div className="flex justify-between py-1"><span>Sous-total</span><span>{money(subtotal)}</span></div>
                <div className="flex justify-between py-1"><span>Livraison</span><span>{storeMeta ? money(shipping) : settingsError ? 'Indisponible' : 'Chargement…'}</span></div>
                <div className="flex justify-between py-1 font-semibold"><span>Total</span><span>{storeMeta ? money(subtotal + shipping) : '—'}</span></div>
              </div>
              {settingsError && <p className="mb-3 text-xs text-danger">Les frais de livraison ne sont pas disponibles. Réessayez plus tard.</p>}
              {blockedItems.length > 0 && <p className="mb-3 text-xs text-danger">Indisponible : {blockedItems.map((i) => `${i.name} (${i.size}/${i.color}) — ${i.problem}`).join(' · ')}. Modifiez votre panier.</p>}
              <button className="btn btn-dark w-full" onClick={submit} disabled={loading || settingsLoading || !!settingsError || blockedItems.length > 0}>{loading ? 'Envoi…' : 'Continuer →'}</button>
              <button className="mt-2.5 w-full text-xs text-zinc-600 hover:text-ink" onClick={() => navigate('/panier')}>Modifier mon panier</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
