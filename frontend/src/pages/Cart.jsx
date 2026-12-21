import { Link, useNavigate } from 'react-router-dom';
import { IconLock, IconMinus, IconPlus, IconTrash } from '../components/Icons';
import ProductImage from '../components/ProductImage';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import useFetch from '../hooks/useFetch';
import storeService from '../services/storeService';
import { money } from '../utils/format';

export const SHIPPING = 10;

export default function Cart() {
  const { items, count, subtotal, updateQty, removeItem, lineKey } = useCart();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: storeMeta, loading: settingsLoading, error: settingsError } = useFetch(() => storeService.meta(), []);
  const shipping = storeMeta
    ? (subtotal >= storeMeta.freeShippingThreshold ? 0 : storeMeta.shippingFee)
    : SHIPPING;
  const total = items.length && storeMeta ? subtotal + shipping : null;
  // Signalé par le serveur (rupture, stock insuffisant, produit retiré) : la commande serait refusée.
  const hasProblems = items.some((it) => it.problem);

  const changeQuantity = async (key, quantity) => {
    try {
      await updateQty(key, quantity);
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const remove = async (key) => {
    try {
      await removeItem(key);
      toast('Article retiré du panier');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  if (!items.length) {
    return (
      <div className="page text-center">
        <h1 className="mb-3 font-cond text-3xl">Votre panier est vide</h1>
        <p className="mb-6 text-muted">Découvrez notre collection et trouvez votre style.</p>
        <Link to="/boutique" className="btn btn-light">Continuer mes achats</Link>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="mb-6 flex items-end justify-between">
        <h1 className="text-[30px]">Votre panier ({count})</h1>
        <Link to="/boutique" className="text-[11px] text-muted hover:text-white">Continuer vos achats →</Link>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <div className="rounded-lg bg-white px-4 py-1.5 text-ink sm:px-6">
          {items.map((it) => {
            const key = lineKey(it);
            return (
              <div key={key} className="grid grid-cols-[64px_1fr] items-center gap-4 border-b border-edge py-[18px] last:border-0 sm:grid-cols-[84px_1fr_auto] sm:gap-[18px]">
                <Link to={`/produit/${it.productId}`} className="h-[76px] w-16 overflow-hidden rounded-sm sm:h-24 sm:w-[84px]">
                  <ProductImage type={it.type} design={it.design} color={it.hex} bg="light" image={it.image} alt={it.name} className="h-full w-full" />
                </Link>
                <div>
                  <h3 className="text-[13.5px] font-medium">{it.name}</h3>
                  <small className="block text-[11.5px] text-zinc-500">{it.color} - {it.size}</small>
                  <small className="block text-[11.5px] text-zinc-500">{money(it.price)}</small>
                  {it.problem && <small className="mt-1 block text-[11.5px] font-medium text-danger">{it.problem}</small>}
                </div>
                <div className="col-span-2 flex items-center justify-between sm:col-span-1 sm:flex-col sm:items-end sm:gap-2.5">
                  <div className="font-medium">{money(it.price * it.qty)}</div>
                  <div className="flex items-center gap-2.5">
                    <div className="inline-flex h-8 items-center rounded-sm border border-zinc-300">
                      <button className="flex h-full w-7 items-center justify-center hover:bg-zinc-100" onClick={() => changeQuantity(key, it.qty - 1)} aria-label="Moins"><IconMinus size={12} /></button>
                      <span className="min-w-6 text-center text-[13px]">{it.qty}</span>
                      <button className="flex h-full w-7 items-center justify-center hover:bg-zinc-100" onClick={() => changeQuantity(key, it.qty + 1)} aria-label="Plus"><IconPlus size={12} /></button>
                    </div>
                    <button className="text-zinc-500 hover:text-danger" onClick={() => remove(key)} aria-label="Supprimer"><IconTrash size={16} /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="rounded-lg border border-line bg-card p-6">
          <h3 className="mb-4 text-[15px] font-medium">Récapitulatif</h3>
          <div className="flex justify-between border-b border-[#202226] py-2.5 text-[13px] text-soft"><span>Sous-total</span><span>{money(subtotal)}</span></div>
          <div className="flex justify-between border-b border-[#202226] py-2.5 text-[13px] text-soft"><span>Livraison</span><span>{storeMeta ? money(shipping) : settingsError ? 'Indisponible' : 'Chargement…'}</span></div>
          <div className="mb-3.5 flex justify-between py-2.5 text-sm font-semibold"><span>Total</span><span>{total === null ? '—' : money(total)}</span></div>
          {settingsError && <p className="mb-3 text-xs text-danger">Les frais de livraison ne sont pas disponibles. Réessayez plus tard.</p>}
          {hasProblems && <p className="mb-3 text-xs text-danger">Retirez ou ajustez les articles indisponibles pour continuer.</p>}
          <button className="btn btn-light w-full" onClick={() => navigate('/commande')} disabled={settingsLoading || !!settingsError || hasProblems}>Passer commande →</button>
          <div className="mt-[18px] text-center text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5 text-soft"><IconLock size={13} /> Paiement sécurisé</span><br />
            Paiement à la livraison ou en ligne
          </div>
        </aside>
      </div>
    </div>
  );
}
