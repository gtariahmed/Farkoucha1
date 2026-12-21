import { Link } from 'react-router-dom';
import { Empty, ErrorBox, Loader, OrderBadge } from '../../components/Status';
import useFetch from '../../hooks/useFetch';
import orderService from '../../services/orderService';
import { dateFr, money } from '../../utils/format';

export default function Orders() {
  const { data, loading, error } = useFetch(() => orderService.mine(), []);
  return (
    <>
      <h1 className="mb-5 font-cond text-[30px]">Mes commandes</h1>
      <div className="card">
        {loading && <Loader />}
        {error && <ErrorBox message={error} />}
        {data && !data.length && <Empty>Vous n'avez pas encore de commande. <Link to="/boutique" className="underline">Découvrir la boutique</Link></Empty>}
        {data?.length > 0 && (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Commande ID</th><th>Date</th><th>Articles</th><th>Total</th><th>Statut</th><th /></tr></thead>
              <tbody>
                {data.map((o) => (
                  <tr key={o._id}>
                    <td>{o.number}</td><td>{dateFr(o.createdAt)}</td>
                    <td>{o.items.reduce((s, i) => s + i.qty, 0)}</td><td>{money(o.total)}</td>
                    <td><OrderBadge status={o.status} /></td>
                    <td className="text-right"><Link to={`/compte/commandes/${o._id}`} className="btn btn-outline btn-sm">Détails</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
