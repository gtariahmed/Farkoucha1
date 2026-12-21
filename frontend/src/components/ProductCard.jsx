import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { moneyShort } from '../utils/format';
import { IconHeart } from './Icons';
import ProductImage from './ProductImage';

export default function ProductCard({ product, bg = 'gray' }) {
  const { wishlist, toggleWish } = useCart();
  const toast = useToast();
  const [hover, setHover] = useState(null);
  const liked = wishlist.includes(product._id);
  const shown = hover ?? product.colors[0];

  const like = async (e) => {
    e.preventDefault();
    try {
      await toggleWish(product._id);
      toast(liked ? 'Retiré des favoris' : 'Ajouté aux favoris');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  return (
    <Link to={`/produit/${product._id}`} className="group block animate-fadeUp">
      <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-zinc-800">
        <ProductImage type={product.type} design={product.design} color={shown.hex} bg={bg} image={product.images?.[0]?.url} alt={product.name}
          className="h-full w-full transition duration-500 group-hover:scale-105" />
        <button onClick={like} aria-label="Favori"
          className={`absolute right-2.5 top-2.5 flex h-[30px] w-[30px] items-center justify-center rounded-full bg-black/35 transition hover:bg-black/60 ${liked ? 'text-[#ff5a6a]' : 'text-white'}`}>
          <IconHeart size={15} filled={liked} />
        </button>
      </div>
      <div className="mt-2.5 text-[12.5px]">{product.name}</div>
      <div className="mt-0.5 text-[11.5px] text-muted">{moneyShort(product.price)}</div>
      <div className="mt-2 flex gap-1.5">
        {product.colors.map((c) => (
          <span key={c.name} title={c.name} style={{ background: c.hex }}
            className="inline-block h-[9px] w-[9px] rounded-full border border-zinc-600"
            onMouseEnter={() => setHover(c)} onMouseLeave={() => setHover(null)} />
        ))}
      </div>
    </Link>
  );
}
