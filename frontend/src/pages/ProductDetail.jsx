import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { IconCard, IconHeart, IconMinus, IconPlus, IconTruck } from '../components/Icons';
import ProductCard from '../components/ProductCard';
import ProductImage from '../components/ProductImage';
import Stars from '../components/Stars';
import { ErrorBox, Loader } from '../components/Status';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import useFetch from '../hooks/useFetch';
import productService from '../services/productService';
import { money } from '../utils/format';

const TABS = ['Description', 'Détails', 'Avis'];

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { addItem, wishlist, toggleWish } = useCart();
  const { data: product, loading, error } = useFetch(() => productService.get(id), [id]);
  const { data: related } = useFetch(() => productService.list({ limit: 5 }), [id]);

  const [color, setColor] = useState(null);
  const [size, setSize] = useState('');
  const [sizeErr, setSizeErr] = useState(false);
  const [qty, setQty] = useState(1);
  const [view, setView] = useState(0);
  const [tab, setTab] = useState('Description');

  useEffect(() => {
    if (product) { setColor(product.colors[0]); setSize(product.sizes.length === 1 ? product.sizes[0] : ''); setQty(1); setView(0); }
  }, [product]);

  if (loading) return <Loader />;
  if (error) return <div className="page"><ErrorBox message={error} /><div className="text-center"><Link to="/boutique" className="btn btn-outline">Retour à la boutique</Link></div></div>;
  if (!product || !color) return null;

  const liked = wishlist.includes(product._id);
  const views = [product.design, product.design, 'plain'];

  // Le stock est géré par variante (taille × couleur) : le total produit ne suffit pas.
  // Sans variantes (mode démo), on retombe sur le stock global.
  const hasVariants = product.variants.length > 0;
  const stockOf = (s, c = color.name) => (hasVariants
    ? product.variants.find((v) => v.size === s && v.color === c)?.stock ?? 0
    : product.stock);
  const colorInStock = (c) => !hasVariants || product.variants.some((v) => v.color === c && v.stock > 0);
  const available = size ? stockOf(size) : product.stock;
  const maxQty = Math.max(1, Math.min(10, available));
  const soldOut = size ? available === 0 : product.stock === 0;

  const pickColor = (c) => {
    setColor(c);
    if (size && stockOf(size, c.name) === 0) setSize(product.sizes.length === 1 ? product.sizes[0] : '');
    setQty(1);
  };

  const add = async (go) => {
    if (!size) { setSizeErr(true); toast('Veuillez choisir une taille.', 'error'); return; }
    if (available < qty) { toast(available ? `Plus que ${available} pièce(s) disponible(s).` : 'Cette variante est en rupture de stock.', 'error'); return; }
    try {
      await addItem({ productId: product._id, name: product.name, type: product.type, design: product.design, price: product.price, size, color: color.name, hex: color.hex, qty });
      toast('Ajouté au panier');
      if (go) navigate('/panier');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const toggleFavorite = async () => {
    try {
      await toggleWish(product._id);
      toast(liked ? 'Retiré des favoris' : 'Ajouté aux favoris');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  return (
    <div className="page">
      <div className="mb-5 flex gap-2.5 text-[11px] text-muted"><Link to="/" className="hover:text-white">Accueil</Link> › <Link to="/boutique" className="hover:text-white">Boutique</Link> › <span>{product.name}</span></div>

      <div className="grid gap-5 lg:grid-cols-[70px_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="order-2 flex gap-2.5 lg:order-none lg:flex-col">
          {views.map((d, i) => (
            <button key={i} onClick={() => setView(i)} aria-label={`Vue ${i + 1}`}
              className={`aspect-[1/1.1] w-16 overflow-hidden rounded-sm border lg:w-full ${view === i ? 'border-white' : 'border-line'}`}>
              <ProductImage type={product.type} design={d} color={color.hex} bg="dark" image={product.images?.[0]?.url} alt={product.name} className="h-full w-full" />
            </button>
          ))}
        </div>
        <div className="aspect-[1/1.08] overflow-hidden bg-zinc-400">
          <ProductImage type={product.type} design={views[view]} color={color.hex} bg="light" image={product.images?.[0]?.url} alt={product.name} className="h-full w-full" />
        </div>

        <div className="order-3 lg:order-none">
          <h1 className="mb-1.5 text-[22px] font-medium">{product.name}</h1>
          <div className="mb-2 text-base">{money(product.price)}</div>
          <div className="mb-4 flex items-center gap-2 text-[11.5px] text-muted"><Stars value={product.rating} /> {product.rating} ({product.reviewsCount} avis)</div>
          <p className="mb-5 max-w-[460px] text-[12.5px] text-zinc-400">{product.description}</p>

          <div className="mb-2.5 text-[12.5px]">Couleur : <span className="text-muted">{color.name}</span></div>
          <div className="mb-5 flex gap-3">
            {product.colors.map((c) => (
              <button key={c.name} onClick={() => pickColor(c)} aria-label={colorInStock(c.name) ? c.name : `${c.name} (épuisé)`} title={colorInStock(c.name) ? c.name : `${c.name} — épuisé`} style={{ background: c.hex }}
                className={`h-[26px] w-[26px] rounded-full border border-zinc-600 ${colorInStock(c.name) ? '' : 'opacity-30'} ${c.name === color.name ? 'outline outline-[1.5px] outline-offset-[3px] outline-white' : ''}`} />
            ))}
          </div>

          <div className="mb-2.5 text-[12.5px]">Taille :</div>
          <div className="mb-5 flex flex-wrap gap-2">
            {product.sizes.map((s) => {
              const out = stockOf(s) === 0;
              return (
                <button key={s} disabled={out} title={out ? 'Épuisé dans cette couleur' : undefined}
                  onClick={() => { setSize(s); setSizeErr(false); setQty((q) => Math.min(q, Math.max(1, stockOf(s)))); }}
                  className={`h-8 min-w-11 rounded-sm border px-2.5 text-[11.5px] transition disabled:cursor-not-allowed disabled:line-through disabled:opacity-35 ${size === s ? 'border-white bg-[#1c1d21] text-white' : sizeErr ? 'border-danger text-soft' : 'border-zinc-700 text-soft hover:border-zinc-500'}`}>{s}</button>
              );
            })}
          </div>
          {size && available > 0 && available <= 5 && <div className="-mt-3 mb-4 text-[11.5px] text-amber-400">Plus que {available} en stock</div>}

          <div className="mb-3 flex items-center gap-3">
            <div className="inline-flex h-[42px] items-center rounded-sm border border-zinc-700">
              <button className="flex h-full w-[34px] items-center justify-center text-soft hover:text-white" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Moins"><IconMinus size={14} /></button>
              <span className="min-w-[30px] text-center text-[13px]">{qty}</span>
              <button className="flex h-full w-[34px] items-center justify-center text-soft hover:text-white" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="Plus"><IconPlus size={14} /></button>
            </div>
            <button className="btn btn-light max-w-[220px] flex-1" onClick={() => add(false)} disabled={soldOut}>
              {soldOut ? 'Rupture de stock' : 'Ajouter au panier'}
            </button>
            <button aria-label="Favori" onClick={toggleFavorite}
              className={`flex h-[42px] w-[42px] items-center justify-center rounded-sm border border-zinc-700 ${liked ? 'text-[#ff5a6a]' : ''}`}>
              <IconHeart size={16} filled={liked} />
            </button>
          </div>
          <button className="btn btn-outline w-full max-w-[340px]" onClick={() => add(true)} disabled={soldOut}>Acheter maintenant</button>
        </div>
      </div>

      <div className="my-9 grid gap-5 border-y border-line py-5 text-[11.5px] md:grid-cols-3">
        <div className="flex items-center gap-3.5"><IconTruck size={22} /><div>Livraison rapide<small className="block text-[10.5px] text-muted">(2-4 jours)</small></div></div>
        <div className="flex items-center gap-3.5"><IconCard size={22} /><div>Paiement sécurisé<small className="block text-[10.5px] text-muted">(à la livraison ou en ligne)</small></div></div>
        <div className="flex items-center gap-3.5"><IconHeart size={22} /><div>Retours sous 14 jours</div></div>
      </div>

      <div className="mb-5 flex gap-7 border-b border-line">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`-mb-px border-b pb-3 text-[13px] ${tab === t ? 'border-white text-white' : 'border-transparent text-muted'}`}>{t}{t === 'Avis' ? ` (${product.reviewsCount})` : ''}</button>
        ))}
      </div>
      <div className="mb-12 grid gap-8 text-[12.5px] leading-[1.9] text-zinc-400 md:grid-cols-2">
        {tab === 'Description' && (<>
          <div>Composition : 100% coton premium<br />Coupe : Oversize<br />Col : Rond<br />Logo : Brodé sur la poitrine<br /><br />Conseil taille : Prenez votre taille habituelle pour un effet oversize.</div>
          <div className="flex aspect-[16/6] items-center justify-center rounded-sm bg-[radial-gradient(ellipse_at_40%_40%,#2c2d31,#0c0c0d)] text-6xl font-light italic text-zinc-400">F</div>
        </>)}
        {tab === 'Détails' && (<>
          <div>Poids : 240 g/m²<br />Entretien : lavage à 30°C, pas de sèche-linge<br />Fabrication : Tunisie<br />Référence : {product.reference || `FK-${product._id.slice(-6).toUpperCase()}`}</div>
          <div>Stock disponible : {product.stock} pièces</div>
        </>)}
        {tab === 'Avis' && (
          <div>{product.reviewsCount} clients ont noté ce produit {product.rating}/5.<br /><Link to="/avis" className="btn btn-outline btn-sm mt-3.5">Lire / écrire un avis</Link></div>
        )}
      </div>

      <h2 className="mb-4 text-[15px] font-medium">Complétez votre look</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {related?.items.filter((p) => p._id !== product._id).slice(0, 4).map((p) => <ProductCard key={p._id} product={p} />)}
      </div>
    </div>
  );
}
