import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { validators } from '../utils/format';
import { IconArrow, IconInstagram, IconTiktok, IconYoutube } from './Icons';

export default function Footer() {
  const toast = useToast();
  const [email, setEmail] = useState('');

  const subscribe = (e) => {
    e.preventDefault();
    if (!validators.email(email)) return toast('Veuillez saisir un email valide.', 'error');
    toast('Merci ! Vous êtes inscrit à la newsletter.');
    setEmail('');
  };

  return (
    <footer className="border-t border-[#17181b] bg-bg pb-5 pt-11">
      <div className="container-site">
        <div className="flex flex-wrap items-start justify-between gap-8 pb-9">
          <div>
            <div className="text-[19px] font-light tracking-[.14em]">FARKOUCHA</div>
            <div className="mt-4 flex gap-3.5 text-soft">
              <a className="hover:text-white" href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram"><IconInstagram size={16} /></a>
              <a className="hover:text-white" href="https://tiktok.com" target="_blank" rel="noreferrer" aria-label="TikTok"><IconTiktok size={16} /></a>
              <a className="hover:text-white" href="https://youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube"><IconYoutube size={16} /></a>
            </div>
          </div>
          <form onSubmit={subscribe} className="w-full max-w-[300px]">
            <label className="mb-2 block text-xs text-soft">Restez connecté</label>
            <div className="flex border-b border-zinc-600">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Votre email"
                className="h-[34px] flex-1 border-0 bg-transparent text-[12.5px] text-white outline-none" />
              <button aria-label="S'inscrire"><IconArrow size={16} /></button>
            </div>
          </form>
        </div>
        <div className="flex flex-wrap justify-between gap-3.5 border-t border-[#17181b] pt-4 text-[11.5px] text-muted">
          <span>© 2025 FARKOUCHA. Tous droits réservés.</span>
          <nav className="flex gap-6">
            {[['/livraison', 'Livraison'], ['/retours', 'Retours'], ['/cgv', 'CGV'], ['/confidentialite', 'Confidentialité']].map(([to, l]) => (
              <Link key={to} to={to} className="hover:text-white">{l}</Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
