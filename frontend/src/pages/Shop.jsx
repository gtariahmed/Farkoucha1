import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { Empty, ErrorBox, Loader } from '../components/Status';
import storeService, { DEFAULT_COLORS } from '../services/storeService';
import productService from '../services/productService';
import useFetch from '../hooks/useFetch';

const CATEGORIES = [
  { slug: 'all', label: 'Tous' },
  { slug: 'tshirts', label: 'T-shirts' },
  { slug: 'hoodies', label: 'Hoodies' },
  { slug: 'sweatshirts', label: 'Sweatshirts' },
  { slug: 'casquettes', label: 'Casquettes' },
];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const SORTS = [
  { v: 'new', l: 'Nouveautés' },
  { v: 'price-asc', l: 'Prix croissant' },
  { v: 'price-desc', l: 'Prix décroissant' },
  { v: 'rating', l: 'Mieux notés' },
];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const category = params.get('category') || 'all';
  const size = params.get('size') || '';
  const color = params.get('color') || '';
  const maxPrice = params.get('maxPrice') || '200';
  const sort = params.get('sort') || 'new';
  const search = params.get('search') || '';
  const page = Number(params.get('page') || 1);

  const set = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: 1, ...patch }).forEach(([k, v]) => {
      if (v === '' || v == null || v === 'all' || (k === 'maxPrice' && v === '200') || (k === 'page' && v === 1)) next.delete(k);
      else next.set(k, v);
    });
    setParams(next, { replace: true });
  };

  const query = useMemo(() => ({ category, size, color, maxPrice, sort, search, page }), [category, size, color, maxPrice, sort, search, page]);
  const { data, loading, error } = useFetch(() => productService.list(query), [query]);
  const { data: filters } = useFetch(() => storeService.filters(), []);
  const categories = [
    { slug: 'all', label: 'Tous' },
    ...(filters?.categories || CATEGORIES.slice(1)).map((item) => ({
      slug: item.slug,
      label: item.name,
    })),
  ];
  const sizes = filters?.sizes?.length ? filters.sizes : SIZES;
  const colors = (filters?.colors?.length ? filters.colors : DEFAULT_COLORS).map((item) => (
    typeof item === 'string'
      ? DEFAULT_COLORS.find((colorOption) => colorOption.name.toLowerCase() === item.toLowerCase()) || { name: item, hex: '#444444' }
      : item
  ));
  const hasFilter = category !== 'all' || size || color || maxPrice !== '200' || search;

  return (
    <div className="page">
      <div className="mb-5 flex gap-2.5 text-[11px] text-muted"><Link to="/" className="hover:text-white">Accueil</Link> › <span>Boutique</span></div>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-cond text-[32px] uppercase tracking-wide">Boutique</h1>
          <p className="mt-1.5 text-xs text-muted">{search ? `Résultats pour « ${search} »` : 'Explorez notre collection et trouvez votre style.'}</p>
        </div>
        <div className="flex items-center gap-2.5 text-xs text-muted">
          <button className="btn btn-outline btn-sm md:hidden" onClick={() => setFiltersOpen((o) => !o)}>Filtres</button>
          <label htmlFor="sort">Trier par :</label>
          <select id="sort" className="input !h-9 !w-44 text-xs" value={sort} onChange={(e) => set({ sort: e.target.value })}>
            {SORTS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
          </select>
        </div>
      </div>

      <div className="grid gap-9 md:grid-cols-[200px_1fr]">
        <aside className={`${filtersOpen ? 'block' : 'hidden'} md:block`}>
          <section className="mb-7">
            <h4 className="mb-3 text-[12.5px] font-medium">Catégories</h4>
            <ul>
              {categories.map((c) => (
                <li key={c.slug}>
                  <button onClick={() => set({ category: c.slug })}
                    className={`flex items-center gap-2.5 py-1.5 text-xs ${category === c.slug ? 'text-white' : 'text-zinc-400 hover:text-white'}`}>
                    <span className={`h-[5px] w-[5px] rounded-full border ${category === c.slug ? 'border-white bg-white' : 'border-zinc-500'}`} />{c.label}
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="mb-7">
            <h4 className="mb-3 text-[12.5px] font-medium">Taille</h4>
            <div className="grid grid-cols-3 gap-1.5">
              {sizes.map((s) => (
                <button key={s} onClick={() => set({ size: size === s ? '' : s })}
                  className={`h-[30px] rounded-sm border text-[11px] transition ${size === s ? 'border-white bg-white text-black' : 'border-line text-soft hover:border-zinc-500'}`}>{s}</button>
              ))}
            </div>
          </section>

          <section className="mb-7">
            <h4 className="mb-3 text-[12.5px] font-medium">Couleur</h4>
            <div className="flex flex-wrap gap-2.5">
              {colors.map((c) => (
                <button key={c.name} title={c.name} aria-label={c.name} style={{ background: c.hex }}
                  onClick={() => set({ color: color === c.name ? '' : c.name })}
                  className={`h-[22px] w-[22px] rounded-full border border-zinc-600 transition hover:scale-110 ${color === c.name ? 'outline outline-2 outline-offset-2 outline-white' : ''}`} />
              ))}
            </div>
          </section>

          <section className="mb-7">
            <h4 className="mb-3 text-[12.5px] font-medium">Prix</h4>
            <input type="range" min="50" max="200" step="10" value={maxPrice} onChange={(e) => set({ maxPrice: e.target.value })} className="w-full accent-white" />
            <div className="flex justify-between text-[10.5px] text-muted"><span>50 DT</span><span>{maxPrice} DT{maxPrice === '200' ? '+' : ''}</span></div>
          </section>

          {hasFilter && <button className="btn btn-outline btn-sm" onClick={() => setParams({}, { replace: true })}>Réinitialiser</button>}
        </aside>

        <div>
          {loading && <Loader />}
          {error && <ErrorBox message={error} />}
          {data && (
            <>
              <div className="mb-3.5 text-right text-[11.5px] text-muted">{data.total} produit{data.total > 1 ? 's' : ''}</div>
              {data.items.length === 0 ? (
                <Empty>Aucun produit ne correspond à vos filtres.</Empty>
              ) : (
                <div className="grid grid-cols-2 gap-x-2.5 gap-y-3.5 sm:gap-x-4 sm:gap-y-5 md:grid-cols-3">
                  {data.items.map((p) => <ProductCard key={p._id} product={p} />)}
                </div>
              )}
              {data.pages > 1 && (
                <div className="mt-11 flex justify-center gap-2.5">
                  {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
                    <button key={n} onClick={() => set({ page: n })}
                      className={`h-[34px] w-[34px] rounded-sm border text-xs ${n === page ? 'border-white bg-white text-black' : 'border-line text-soft'}`}>{n}</button>
                  ))}
                  <button disabled={page >= data.pages} onClick={() => set({ page: page + 1 })} aria-label="Suivant"
                    className="h-[34px] w-[34px] rounded-sm border border-line text-xs text-soft disabled:opacity-35">→</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
