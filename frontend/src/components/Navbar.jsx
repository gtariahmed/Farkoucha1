import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { IconBag, IconClose, IconMenu, IconSearch, IconUser } from './Icons';

const LINKS = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/boutique', label: 'Boutique' },
  { to: '/a-propos', label: 'À propos' },
  { to: '/contact', label: 'Contact' },
];

const iconBtn = 'relative inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-200 transition hover:bg-[#1c1d21]';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [q, setQ] = useState('');
  const inputRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => { setOpen(false); setSearchOpen(false); setMenuOpen(false); }, [pathname]);
  useEffect(() => { if (searchOpen) inputRef.current?.focus(); }, [searchOpen]);
  useEffect(() => {
    const h = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    navigate(`/boutique${q.trim() ? `?search=${encodeURIComponent(q.trim())}` : ''}`);
    setQ('');
  };

  const linkCls = ({ isActive }) =>
    `relative py-3 text-sm md:py-1 md:text-[12.5px] border-b border-[#17181b] md:border-0 transition-colors hover:text-white ${isActive ? 'text-white md:after:absolute md:after:inset-x-0 md:after:-bottom-0.5 md:after:h-px md:after:bg-white' : 'text-soft'}`;

  return (
    <header className="sticky top-0 z-50 border-b border-[#17181b] bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-site items-center gap-3 px-4 md:gap-10 md:px-7">
        <button className="text-white md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
          {open ? <IconClose /> : <IconMenu />}
        </button>
        <Link to="/" className="mr-auto text-[19px] font-light tracking-[.14em] md:mr-0">FARKOUCHA</Link>

        <nav className={`${open ? 'flex' : 'hidden'} absolute left-0 right-0 top-16 flex-col border-b border-line bg-bg px-4 pb-4 pt-2 md:static md:ml-5 md:mr-auto md:flex md:flex-row md:gap-8 md:border-0 md:bg-transparent md:p-0`}>
          {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}>{l.label}</NavLink>)}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          {searchOpen ? (
            <form onSubmit={submit} className="animate-fadeIn">
              <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher…"
                onBlur={() => !q && setSearchOpen(false)}
                className="h-[34px] w-32 rounded-full border border-line bg-card px-3 text-[13px] text-white outline-none md:w-52" />
            </form>
          ) : (
            <button className={iconBtn} aria-label="Rechercher" onClick={() => setSearchOpen(true)}><IconSearch /></button>
          )}

          <div className="relative" ref={menuRef}>
            {user ? (
              <>
                <button className={iconBtn} aria-label="Mon compte" onClick={() => setMenuOpen((o) => !o)}><IconUser /></button>
                {menuOpen && (
                  <div className="absolute right-0 top-11 z-10 min-w-[200px] animate-fadeUp rounded-md border border-line bg-card p-1.5 shadow-2xl">
                    <div className="mb-1 border-b border-line px-3 py-2 text-xs text-muted">{user.name}</div>
                    {[['/compte', 'Mon compte'], ['/compte/commandes', 'Mes commandes'], ...(isAdmin ? [['/admin', 'Administration']] : [])].map(([to, l]) => (
                      <Link key={to} to={to} className="block rounded px-3 py-2 text-[13px] text-zinc-200 hover:bg-[#202226]">{l}</Link>
                    ))}
                    <button onClick={() => { logout(); navigate('/'); }} className="block w-full rounded px-3 py-2 text-left text-[13px] text-zinc-200 hover:bg-[#202226]">Se déconnecter</button>
                  </div>
                )}
              </>
            ) : (
              <Link to="/connexion" className={iconBtn} aria-label="Se connecter"><IconUser /></Link>
            )}
          </div>

          <Link to="/panier" className={iconBtn} aria-label="Panier">
            <IconBag />
            {count > 0 && <span className="absolute right-0 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-semibold text-black">{count}</span>}
          </Link>
        </div>
      </div>
    </header>
  );
}
