import { Link } from 'react-router-dom';
import { IconBox, IconUsers, IconTag } from '../../components/Icons';
import { Empty, ErrorBox, Loader } from '../../components/Status';
import useFetch from '../../hooks/useFetch';
import adminService from '../../services/adminService';
import { moneyShort } from '../../utils/format';

function LineChart({ data }) {
  const W = 700, H = 220, P = { l: 40, r: 16, t: 14, b: 28 };
  const max = Math.max(1000, ...data.map((d) => d.total));
  const top = Math.ceil(max / 1000) * 1000;
  const x = (i) => P.l + (i * (W - P.l - P.r)) / (data.length - 1);
  const y = (v) => P.t + (1 - v / top) * (H - P.t - P.b);
  const pts = data.map((d, i) => `${x(i)},${y(d.total)}`).join(' ');
  const ticks = [0, 1, 2, 3].map((i) => (top / 3) * i);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Ventes des 7 derniers jours">
      {ticks.map((t) => (<g key={t}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="#26282c" /><text x={P.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#8b8e94">{Math.round(t / 100) / 10}K</text></g>))}
      <polyline points={pts} fill="none" stroke="#5b8def" strokeWidth="2" strokeLinejoin="round" />
      {data.map((d, i) => (<g key={d.key}><circle cx={x(i)} cy={y(d.total)} r="3.5" fill="#5b8def"><title>{`${d.label} : ${moneyShort(d.total)}`}</title></circle>
        <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#8b8e94">{d.label}</text></g>))}
    </svg>
  );
}

export default function Dashboard() {
  const { data, loading, error } = useFetch(() => adminService.stats(), []);
  if (loading) return <Loader />;
  if (error) return <ErrorBox message={error} />;

  const stats = data.stats ?? data;
  const last7Days = stats.salesByDay
    ? stats.salesByDay.slice(-7).map(({ date, revenue }) => ({
      key: date,
      label: new Date(`${date}T00:00:00Z`).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' }),
      total: revenue,
    }))
    : stats.last7Days;
  const lowStock = stats.lowStock ?? stats.recentProducts ?? [];
  const cards = [
    { label: 'Total des ventes', value: moneyShort(stats.revenue ?? stats.totalSales), icon: IconTag, hint: 'Hors commandes annulées' },
    { label: 'Commandes', value: stats.ordersCount ?? stats.orders, icon: IconBox, hint: 'Toutes les commandes' },
    { label: 'Clients', value: stats.customers, icon: IconUsers, hint: 'Comptes clients' },
  ];

  return (
    <>
      <h1 className="font-cond">Tableau de bord</h1>
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="card flex items-start justify-between">
            <div><div className="text-xs text-soft">{c.label}</div><div className="my-1.5 text-2xl font-medium">{c.value}</div><div className="text-[11px] text-ok">{c.hint}</div></div>
            <c.icon size={20} className="text-muted" />
          </div>
        ))}
      </div>

      <div className="card mb-5"><h2 className="mb-3 text-[13px]">Ventes des 7 derniers jours</h2><LineChart data={last7Days} /></div>

      <div className="card">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-[13px]">{stats.lowStock ? 'Alertes de stock' : 'Produits récents'}</h2><Link to="/admin/produits" className="text-xs text-muted hover:text-white">Gérer →</Link></div>
        <div className="overflow-x-auto"><table className="tbl">
          <thead><tr><th>Produit</th><th>Stock</th></tr></thead>
          <tbody>{lowStock.length ? lowStock.map((p) => (
            <tr key={p._id}><td>{p.name}</td><td>{p.stock}</td></tr>
          )) : <tr><td colSpan="2"><Empty>Aucun produit à afficher.</Empty></td></tr>}</tbody>
        </table></div>
      </div>
    </>
  );
}
