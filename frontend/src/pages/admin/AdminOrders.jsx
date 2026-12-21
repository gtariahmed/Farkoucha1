import { useState } from 'react';
import { Empty, ErrorBox, Loader } from '../../components/Status';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import adminService from '../../services/adminService';
import { dateFr, money } from '../../utils/format';

const STATUSES = [
  ['en_attente', 'En attente'],
  ['confirmee', 'Confirmée'],
  ['expediee', 'Expédiée'],
  ['livree', 'Livrée'],
  ['annulee', 'Annulée'],
];
const NEXT_STATUSES = {
  en_attente: ['en_attente', 'confirmee', 'annulee'],
  confirmee: ['confirmee', 'expediee', 'livree', 'annulee'],
  expediee: ['expediee', 'livree'],
  livree: ['livree'],
  annulee: ['annulee'],
};

export default function AdminOrders() {
  const toast = useToast();
  const { data, setData, loading, error } = useFetch(() => adminService.orders(), []);
  const [filter, setFilter] = useState('');

  const change = async (o, status) => {
    try {
      const updated = await adminService.updateOrderStatus(o._id, status);
      setData((orders) => orders.map((item) => (item._id === o._id ? updated : item)));
      toast(`Commande ${o.number} : ${updated.status}`);
    } catch (err) { toast(err.message, 'error'); }
  };

  const rows = data?.filter((order) => !filter || order.statusCode === filter);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="!mb-0 font-cond">Commandes</h1>
        <select className="input !w-44" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">Tous les statuts</option>{STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
      <div className="card">
        {loading && <Loader />}{error && <ErrorBox message={error} />}
        {rows && !rows.length && <Empty>Aucune commande.</Empty>}
        {rows?.length > 0 && <div className="overflow-x-auto"><table className="tbl">
          <thead><tr><th>N°</th><th>Date</th><th>Client</th><th>Paiement</th><th>Total</th><th>Statut</th></tr></thead>
          <tbody>{rows.map((o) => (
            <tr key={o._id}>
              <td>{o.number}</td><td>{dateFr(o.createdAt)}</td><td>{o.customerName}</td>
              <td>{o.paymentMethod === 'cod' ? 'À la livraison' : 'En ligne'}</td><td>{money(o.total)}</td>
              <td><select className="input !h-8 !w-32 !text-xs" value={o.statusCode} disabled={(NEXT_STATUSES[o.statusCode] || []).length < 2} onChange={(e) => change(o, e.target.value)}>{STATUSES.filter(([value]) => (NEXT_STATUSES[o.statusCode] || []).includes(value)).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></td>
            </tr>))}</tbody>
        </table></div>}
      </div>
    </>
  );
}
