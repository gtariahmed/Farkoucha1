import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IconBox, IconGrid, IconLogout, IconPin, IconShield } from '../components/Icons';

const item = 'flex items-center gap-3 whitespace-nowrap rounded-md px-3.5 py-[11px] text-[13px] text-soft transition hover:bg-[#16171a] hover:text-white';
const link = ({ isActive }) => `${item} ${isActive ? 'bg-[#1c1d21] text-white' : ''}`;

export default function AccountLayout() {
  const { logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="page">
      <div className="grid gap-7 md:grid-cols-[220px_1fr]">
        <aside className="flex gap-0.5 overflow-x-auto pb-1.5 md:flex-col md:overflow-visible md:pb-0">
          <NavLink to="/compte" end className={link}><IconGrid size={16} /> Tableau de bord</NavLink>
          <NavLink to="/compte/commandes" className={link}><IconBox size={16} /> Commandes</NavLink>
          <NavLink to="/compte/adresses" className={link}><IconPin size={16} /> Adresses</NavLink>
          {isAdmin && <NavLink to="/admin" className={link}><IconShield size={16} /> Administration</NavLink>}
          <hr className="my-2.5 hidden w-full border-line md:block" />
          <button className={item} onClick={() => { logout(); navigate('/'); }}><IconLogout size={16} /> Se déconnecter</button>
        </aside>
        <section className="min-w-0"><Outlet /></section>
      </div>
    </div>
  );
}
