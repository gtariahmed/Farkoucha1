import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconCamera, IconCheck, IconStar } from '../components/Icons';
import Stars from '../components/Stars';
import { Loader } from '../components/Status';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useFetch from '../hooks/useFetch';
import { USE_MOCK } from '../services/api';
import productService from '../services/productService';
import reviewService from '../services/reviewService';
import { dateFr, validators } from '../utils/format';

export default function Reviews() {
  const { user } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);
  const { data, loading, reload } = useFetch(() => reviewService.list({ sort, page }), [sort, page]);
  const { data: products } = useFetch(() => productService.list({ limit: 50 }), []);

  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', product: '', comment: '', rating: 0 });
  const [photos, setPhotos] = useState([]);
  const [hoverStar, setHoverStar] = useState(0);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  // Les photos restent des fichiers jusqu'à la publication ; l'aperçu utilise une URL locale temporaire.
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);
  const dropPhoto = (index) => {
    URL.revokeObjectURL(photos[index].preview);
    setPhotos(photos.filter((_, j) => j !== index));
  };

  const addPhoto = (e) => {
    const selected = [...e.target.files];
    e.target.value = '';
    const valid = selected.filter((f) => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) && f.size <= 5 * 1024 * 1024);
    if (valid.length < selected.length) toast('Formats acceptés : JPG, PNG ou WEBP (5 Mo maximum).', 'error');
    const added = valid.slice(0, 3 - photos.length).map((file) => ({ file, preview: URL.createObjectURL(file) }));
    if (added.length) setPhotos((p) => [...p, ...added]);
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.rating) er.rating = 'Choisissez une note.';
    if (USE_MOCK && form.name.trim().length < 2) er.name = 'Nom requis.';
    if (USE_MOCK && !validators.email(form.email)) er.email = 'Email invalide.';
    if (!form.product) er.product = 'Choisissez un produit.';
    if (form.comment.trim().length < 10) er.comment = '10 caractères minimum.';
    setErrors(er);
    if (Object.keys(er).length) return;
    if (!USE_MOCK && !user) return toast('Connectez-vous pour publier un avis.', 'error');
    setSending(true);
    try {
      const productName = products?.items.find((product) => product._id === form.product)?.name;
      const photoUrls = await reviewService.uploadPhotos(photos.map((p) => p.file));
      await reviewService.create({ ...form, productId: form.product, productName, photos: photoUrls });
      toast('Merci, votre avis a été publié !');
      setForm((f) => ({ ...f, product: '', comment: '', rating: 0 }));
      photos.forEach((p) => URL.revokeObjectURL(p.preview)); setPhotos([]);
      setPage(1); setSort('recent'); reload();
    } catch (err) { toast(err.message, 'error'); }
    finally { setSending(false); }
  };

  const Err = ({ k }) => (errors[k] ? <span className="field-error">{errors[k]}</span> : null);
  const pct = (n) => (data?.total ? Math.round((data.count[n] / data.total) * 100) : 0);

  return (
    <div className="page">
      <div className="mb-8 text-center">
        <h1 className="font-cond text-[32px] uppercase tracking-wide sm:text-4xl">Avis de la communauté</h1>
        <p className="mt-1 text-[13px] text-soft">Découvrez les retours de nos clients vérifiés.</p>
      </div>

      <div className="mb-10 grid gap-4 md:grid-cols-[1fr_1.1fr]">
        <div className="card">
          <h2 className="mb-5 font-cond text-lg uppercase">Avis global</h2>
          {data && (
            <>
              <div className="mb-5 text-center">
                <div className="flex items-center justify-center gap-2"><IconStar size={30} className="text-gold" /><span className="text-4xl font-medium">{data.average.toFixed(1)}</span><span className="text-xl text-muted">/ 5</span></div>
                <div className="text-xs text-muted">{data.total} avis</div>
              </div>
              {[5, 4, 3, 2, 1].map((n) => (
                <div key={n} className="mb-2.5 flex items-center gap-3 text-xs">
                  <span className="w-14 shrink-0">{n} étoile{n > 1 ? 's' : ''}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-white transition-all duration-700" style={{ width: `${pct(n)}%` }} /></div>
                  <span className="w-9 text-right text-soft">{pct(n)}%</span>
                </div>
              ))}
            </>
          )}
        </div>

        <form onSubmit={submit} className="card" noValidate>
          <h2 className="mb-4 font-cond text-lg uppercase">Écrire un avis</h2>
          <div className="mb-1 flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} aria-label={`${n} étoiles`} onMouseEnter={() => setHoverStar(n)} onMouseLeave={() => setHoverStar(0)} onClick={() => setForm({ ...form, rating: n })}
                className={`flex h-9 w-9 items-center justify-center rounded bg-zinc-800 transition ${n <= (hoverStar || form.rating) ? 'text-gold' : 'text-zinc-400'}`}><IconStar size={18} /></button>
            ))}
          </div>
          <div className="mb-3"><Err k="rating" /></div>
          {USE_MOCK ? <>
            <div className="field"><label>Nom / Pseudo</label><input className={`input ${errors.name ? 'err' : ''}`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /><Err k="name" /></div>
            <div className="field"><label>Adresse E-mail</label><input className={`input ${errors.email ? 'err' : ''}`} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /><Err k="email" /></div>
          </> : !user ? <p className="mb-3 text-xs text-soft"><Link className="underline" to="/connexion">Connectez-vous</Link> et choisissez un produit déjà livré pour publier un avis.</p> : <p className="mb-3 text-xs text-soft">Les avis sont réservés aux produits qui vous ont été livrés.</p>}
          <div className="field"><label>Produit concerné</label>
            <select className={`input ${errors.product ? 'err' : ''}`} value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })}>
              <option value="">Choisir un produit</option>
              {products?.items.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select><Err k="product" /></div>
          <div className="field"><textarea className={`input ${errors.comment ? 'err' : ''}`} placeholder="Votre commentaire" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} /><Err k="comment" /></div>
          {photos.length > 0 && <div className="mb-3 flex gap-2">{photos.map((p, i) => (
            <button type="button" key={i} onClick={() => dropPhoto(i)} title="Retirer"><img src={p.preview} alt="" className="h-14 w-14 rounded object-cover" /></button>))}</div>}
          <button className="btn btn-light w-full uppercase" disabled={sending || (!USE_MOCK && !user)}>{sending ? 'Publication…' : 'Publier mon avis'}</button>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={addPhoto} />
          <button type="button" disabled={photos.length >= 3} onClick={() => fileRef.current.click()} className="mx-auto mt-3 flex items-center gap-2 text-[13px] text-soft hover:text-white disabled:opacity-40"><IconCamera size={16} /> Ajouter une photo</button>
        </form>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-cond text-lg uppercase">Liste des avis</h2>
        <div className="flex items-center gap-2 text-[13px] text-muted">Sort par :
          {[['recent', 'Plus récents'], ['top', 'Mieux notés']].map(([v, l]) => (
            <button key={v} onClick={() => { setSort(v); setPage(1); }} className={`rounded border px-3.5 py-1.5 text-xs ${sort === v ? 'border-white bg-card2 text-white' : 'border-line text-soft'}`}>{l}</button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {loading && !data ? <Loader /> : data?.items.map((r) => (
          <article key={r._id} className="card animate-fadeUp">
            <div className="flex items-start gap-3.5">
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-700 font-medium">
                {r.name[0]}
                {r.verified && <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-ok"><IconCheck size={10} /></span>}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[13px]"><strong className="font-medium">{r.name}</strong> <span className="text-muted">- {r.verified ? 'Acheteur Vérifié' : 'Client'}</span></div>
                  <span className="text-xs text-muted">{dateFr(r.createdAt)}</span>
                </div>
                <div className="my-1"><Stars value={r.rating} size={15} /></div>
                <div className="text-[13px] font-medium">{r.product}</div>
                <p className="mt-1 text-[13px] text-soft">{r.comment}</p>
                {r.photos?.length > 0 && <div className="mt-3 flex gap-2">{r.photos.map((p, i) => <img key={i} src={p} alt="" className="h-16 w-16 rounded object-cover" />)}</div>}
              </div>
            </div>
          </article>
        ))}
      </div>
      {data?.hasMore && <div className="mt-6 text-center"><button className="btn btn-outline" onClick={() => setPage((p) => p + 1)}>Charger plus d'avis</button></div>}
    </div>
  );
}
