import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ProductImage from '../../components/ProductImage';
import { ErrorBox, Loader, OrderBadge } from '../../components/Status';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import orderService from '../../services/orderService';
import { dateFr, money } from '../../utils/format';

const COLORS = { Noir: '#111113', Anthracite: '#3b3d42', Gris: '#8c8f95', Blanc: '#ececee' };

// Message de suivi basé sur le vrai statut de la commande (et non un texte fixe).
const TRACKING = {
  en_attente: 'Commande reçue : elle sera confirmée prochainement. Vous pouvez encore l’annuler.',
  confirmee: 'Commande confirmée : elle est en cours de préparation.',
  expediee: 'Votre colis a été expédié (livraison sous 2 à 4 jours).',
  livree: 'Votre colis a été livré.',
  annulee: 'Cette commande a été annulée.',
};

export default function OrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const { data: o, setData, loading, error } = useFetch(() => orderService.get(id), [id]);
  const [cancelling, setCancelling] = useState(false);

  if (loading) return <Loader />;
  if (error) return <ErrorBox message={error} />;

  const cancel = async () => {
    if (!window.confirm(`Annuler la commande #${o.number} ?`)) return;
    setCancelling(true);
    try {
      setData(await orderService.cancel(o._id));
      toast('Commande annulée');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <>
      <Link to="/compte/commandes" className="mb-3 inline-block text-xs text-muted hover:text-white">← Mes commandes</Link>
      <div className="card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg">Détails de la commande #{o.number}</h1>
          <OrderBadge status={o.status} />
        </div>
        <div className="mb-4 text-xs text-muted">Passée le {dateFr(o.createdAt)} · {o.paymentMethod === 'cod' ? 'Paiement à la livraison' : 'Paiement en ligne'}</div>

        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Produit</th><th>Quantité</th><th className="text-right">Prix</th></tr></thead>
            <tbody>
              {o.items.map((it, i) => (
                <tr key={i}>
                  <td>
                    <div className="flex items-center gap-3.5">
                      <div className="h-14 w-12 shrink-0 overflow-hidden rounded-sm"><ProductImage type={it.type || 'tshirt'} design={it.design} color={COLORS[it.color] || '#111113'} bg="dark" image={it.image} alt={it.name} className="h-full w-full" /></div>
                      <div><div>{it.name}</div><div className="text-[11px] text-muted">{it.color} · {it.size}</div></div>
                    </div>
                  </td>
                  <td>{it.qty}</td><td className="text-right">{money(it.price * it.qty)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 space-y-1 border-t border-line pt-4 text-[13px]">
          <div className="flex justify-between text-soft"><span>Sous-total</span><span>{money(o.subtotal)}</span></div>
          {o.discount > 0 && <div className="flex justify-between text-soft"><span>Remise{o.coupon ? ` (${o.coupon})` : ''}</span><span>− {money(o.discount)}</span></div>}
          <div className="flex justify-between text-soft"><span>Livraison</span><span>{o.shipping ? money(o.shipping) : 'Offerte'}</span></div>
          <div className="flex justify-between font-semibold"><span>Total</span><span>{money(o.total)}</span></div>
        </div>
        {o.address && <p className="mt-4 text-xs text-muted">Livraison : {o.address.fullName}, {o.address.address}, {o.address.city} {o.address.zip}</p>}
        <p className="mt-4 text-[13px] text-soft">{TRACKING[o.statusCode] || ''}</p>
        {o.statusCode === 'en_attente' && (
          <button className="btn btn-danger mt-5 w-full" onClick={cancel} disabled={cancelling}>
            {cancelling ? 'Annulation…' : 'Annuler la commande'}
          </button>
        )}
      </div>
    </>
  );
}
