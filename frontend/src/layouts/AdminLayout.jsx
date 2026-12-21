import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { IconBox, IconClose, IconGrid, IconLogout, IconMenu, IconSettings, IconTag, IconUsers } from '../components/Icons';

const ITEMS = [
  { to: '/admin', label: 'Tableau de bord', icon: IconGrid, end: true },
  { to: '/admin/produits', label: 'Produits', icon: IconBox },
  { to: '/admin/commandes', label: 'Commandes', icon: IconBox },
  { to: '/admin/clients', label: 'Sign ups', icon: IconUsers },
  { to: '/admin/categories', label: 'Catégories', icon: IconTag },
  { to: '/admin/tailles-couleurs', label: 'Taille & Couleurs', icon: IconTag },
  { to: '/admin/stock', label: 'Stock', icon: IconBox },
  { to: '/admin/parametres', label: 'Paramètres', icon: IconSettings },
];

const item = 'flex items-center gap-3 rounded-md px-3.5 py-[11px] text-left text-[13px] text-soft transition hover:bg-[#16171a] hover:text-white';
const link = ({ isActive }) => `${item} ${isActive ? 'bg-[#1c1d21] text-white' : ''}`;

export default function AdminLayout() {
  const { adminLogout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const logout = async () => {
    try { await adminLogout(); }
    catch (error) { toast(error.message, 'error'); }
    finally { navigate('/admin/login', { replace: true }); }
  };

  return (
    <div className="min-h-screen">
      <header className="flex h-[60px] items-center justify-between gap-6 border-b border-line px-4 md:px-6">
        <button className="text-white md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">{open ? <IconClose /> : <IconMenu />}</button>
        <Link to="/" className="mr-auto text-[19px] font-light tracking-[.14em]">FARKOUCHA</Link>
      </header>
      <div className="md:grid md:grid-cols-[230px_1fr]">
        <aside onClick={() => setOpen(false)}
          className={`${open ? 'flex' : 'hidden'} fixed left-0 top-[60px] z-40 h-[calc(100vh-60px)] w-60 flex-col gap-0.5 border-r border-line bg-bg px-3 py-4 md:sticky md:top-0 md:flex md:w-auto md:self-start`}>
          {ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={link}><Icon size={16} /> {label}</NavLink>
          ))}
          <hr className="my-2.5 border-line" />
          <button className={item} onClick={logout}><IconLogout size={16} /> Déconnexion</button>
        </aside>
        <section className="min-w-0 animate-fadeUp p-4 md:p-7 [&_h1]:mb-5 [&_h1]:text-[28px]"><Outlet /></section>
      </div>
    </div>
  );
}
