import { useState } from 'react';
import { IconClock, IconFacebook, IconInstagram, IconMail, IconPhone, IconTiktok } from '../components/Icons';
import { useToast } from '../context/ToastContext';
import contactService from '../services/contactService';
import { validators } from '../utils/format';

const SUBJECTS = ['Suivi de commande', 'Question sur un produit', 'Retour / échange', 'Paiement', 'Autre'];

export default function Contact() {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: SUBJECTS[0], orderNumber: '', message: '' });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.name.trim().length < 3) er.name = 'Nom complet requis.';
    if (!validators.email(form.email)) er.email = 'Email invalide.';
    if (form.message.trim().length < 10) er.message = '10 caractères minimum.';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSending(true);
    try {
      const r = await contactService.send(form);
      toast(r.message);
      setForm({ name: '', email: '', subject: SUBJECTS[0], orderNumber: '', message: '' });
    } catch (err) { toast(err.message, 'error'); }
    finally { setSending(false); }
  };

  const Err = ({ k }) => (errors[k] ? <span className="field-error">{errors[k]}</span> : null);
  const Row = ({ icon: I, title, children }) => (
    <div className="flex gap-3.5 border-b border-line py-3.5 last:border-0"><I size={20} className="mt-0.5 shrink-0 text-soft" /><div><div className="text-[13px] font-medium">{title}</div><div className="text-[13px] text-soft">{children}</div></div></div>
  );

  return (
    <div className="page">
      <div className="mb-8 text-center">
        <h1 className="font-cond text-[32px] uppercase tracking-wide sm:text-4xl">Contactez-nous</h1>
        <p className="mt-1 text-[13px] text-soft">Une question sur votre commande ou un produit ? Écrivez-nous.</p>
      </div>

      <div className="mx-auto grid max-w-[900px] gap-4 md:grid-cols-[1.4fr_1fr]">
        <form onSubmit={submit} className="card" noValidate>
          <h2 className="mb-4 font-cond text-lg uppercase">Formulaire de contact</h2>
          <div className="field"><label>Nom complet <span className="text-danger">*</span></label><input className={`input ${errors.name ? 'err' : ''}`} value={form.name} onChange={set('name')} /><Err k="name" /></div>
          <div className="field"><label>Adresse E-mail <span className="text-danger">*</span></label><input type="email" className={`input ${errors.email ? 'err' : ''}`} value={form.email} onChange={set('email')} /><Err k="email" /></div>
          <div className="field"><label>Sujet de la demande <span className="text-danger">*</span></label><select className="input" value={form.subject} onChange={set('subject')}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div className="field"><label>Numéro de commande (optionnel)</label><input className="input" value={form.orderNumber} onChange={set('orderNumber')} placeholder="#1234" /></div>
          <div className="field"><label>Message <span className="text-danger">*</span></label><textarea className={`input ${errors.message ? 'err' : ''}`} value={form.message} onChange={set('message')} placeholder="Message" /><Err k="message" /></div>
          <button className="btn btn-light w-full uppercase" disabled={sending}>{sending ? 'Envoi…' : 'Envoyer le message'}</button>
        </form>

        <aside className="card self-start">
          <h2 className="mb-2 font-cond text-lg uppercase">Nos coordonnées</h2>
          <Row icon={IconMail} title="E-mail"><a href="mailto:support@farkoucha.com" className="hover:text-white">support@farkoucha.com</a></Row>
          <Row icon={IconPhone} title="Numéro E-mail / WhatsApp"><a href="https://wa.me/21625311384" target="_blank" rel="noreferrer" className="hover:text-white">+216 25 311 384</a></Row>
          <Row icon={IconClock} title="Horaires">Lun - Sam : 09h00 - 19h00</Row>
          <div className="border-b border-line py-3.5"><div className="mb-2 text-[13px] font-medium">Instagram</div>
            <div className="flex gap-3.5 text-soft">
              <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram" className="hover:text-white"><IconInstagram /></a>
              <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook" className="hover:text-white"><IconFacebook /></a>
              <a href="https://tiktok.com" target="_blank" rel="noreferrer" aria-label="TikTok" className="hover:text-white"><IconTiktok /></a>
            </div></div>
          <a href="/livraison" className="block pt-3.5 text-[15px] hover:underline">Informations Livraison</a>
        </aside>
      </div>
    </div>
  );
}
