import { useEffect, useState } from 'react';
import { IconEdit, IconTrash } from '../../components/Icons';
import Modal from '../../components/Modal';
import ProductImage from '../../components/ProductImage';
import { ErrorBox, Loader } from '../../components/Status';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import adminService from '../../services/adminService';
import productService from '../../services/productService';
import { COLORS } from '../../services/mockDb';
import { moneyShort } from '../../utils/format';

const DESIGNS = [['logo', 'Logo brodé'], ['graphic', 'Graphique'], ['graffiti', 'Graffiti'], ['plain', 'Uni']];
const CLOTHES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const typeFromCategory = (category) => ({
  hoodies: 'hoodie',
  sweatshirts: 'sweat',
  casquettes: 'cap',
}[String(category || '').replace(/[^a-z]/gi, '').toLowerCase()] || 'tshirt');

export default function Products() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => adminService.products(), []);
  const { data: meta, loading: metaLoading, error: metaError } = useFetch(() => adminService.getMeta(), []);
  const [edit, setEdit] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [photoImportEnabled, setPhotoImportEnabled] = useState(false);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);

  const palette = meta?.colors?.length ? meta.colors : COLORS;
  useEffect(() => {
    const urls = imageFiles.map((file) => URL.createObjectURL(file));
    setImagePreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [imageFiles]);

  const open = (p) => {
    setErrors({});
    setImageFiles([]);
    setPhotoImportEnabled(Boolean(p?.images?.length));
    const category = p?.category || meta?.categories?.[0]?.slug || '';
    const categoryId = p?.categoryId || meta?.categories?.find((item) => item.slug === category)?._id || '';
    setEdit(p
      ? { ...p, images: p.images || [], category, categoryId, colors: p.colors.map((c) => c.name), price: String(p.price), stock: String(p.stock) }
      : { name: '', category, categoryId, type: typeFromCategory(category), design: 'logo', price: '', stock: '', description: '', images: [], colors: [palette[0]?.name || COLORS[0].name], sizes: meta?.sizes?.length ? meta.sizes.filter((size) => size !== 'Unique') : CLOTHES, variants: [] });
  };
  const close = () => {
    setEdit(null);
    setImageFiles([]);
    setPhotoImportEnabled(false);
  };
  const toggle = (k, v) => setEdit((e) => ({ ...e, [k]: e[k].includes(v) ? e[k].filter((x) => x !== v) : [...e[k], v] }));

  const selectImages = (ev) => {
    const selected = [...ev.target.files];
    ev.target.value = '';
    const remaining = Math.max(0, 6 - (edit.images?.length || 0) - imageFiles.length);
    const accepted = [];
    let invalid = 0;
    let overLimit = 0;
    selected.forEach((file) => {
      const validFormat = /\.(jpe?g|png|webp)$/i.test(file.name)
        && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
      if (!validFormat || file.size > 5 * 1024 * 1024) {
        invalid += 1;
      } else if (accepted.length >= remaining) {
        overLimit += 1;
      } else {
        accepted.push(file);
      }
    });
    if (accepted.length) setImageFiles((current) => [...current, ...accepted]);
    if (invalid) toast('Formats acceptés : JPG, PNG ou WEBP (5 Mo maximum par image).', 'error');
    if (overLimit) toast('Un produit peut contenir jusqu’à 6 images.', 'error');
  };

  const save = async (ev) => {
    ev.preventDefault();
    const er = {};
    if (edit.name.trim().length < 3) er.name = 'Nom requis.';
    if (!edit.categoryId) er.category = 'Choisissez une catégorie.';
    if (!(Number(edit.price) > 0)) er.price = 'Prix invalide.';
    if (!(Number(edit.stock) >= 0) || edit.stock === '') er.stock = 'Stock invalide.';
    if (!edit.colors.length) er.colors = 'Au moins une couleur.';
    if (typeFromCategory(edit.category) !== 'cap' && !edit.sizes.length) er.sizes = 'Au moins une taille.';
    if ((edit.images?.length || 0) + (photoImportEnabled ? imageFiles.length : 0) > 6) er.images = 'Un produit peut contenir jusqu’à 6 images.';
    setErrors(er);
    if (Object.keys(er).length) return;
    const payload = {
      name: edit.name.trim(), type: typeFromCategory(edit.category), design: edit.design, category: edit.category, categoryId: edit.categoryId, description: edit.description,
      price: Number(edit.price), stock: Number(edit.stock),
      colors: palette.filter((c) => edit.colors.includes(c.name)),
      sizes: typeFromCategory(edit.category) === 'cap' ? ['Unique'] : edit.sizes,
      variants: edit.variants,
    };
    setSaving(true);
    try {
      const uploadedImages = photoImportEnabled && imageFiles.length
        ? await adminService.uploadImages(imageFiles)
        : [];
      payload.images = [...(edit.images || []), ...uploadedImages];
      if (edit._id) await productService.update(edit._id, payload); else await productService.create(payload);
      toast(edit._id ? 'Produit modifié' : 'Produit créé');
      setEdit(null); reload();
      setImageFiles([]);
    } catch (err) { toast(err.message, 'error'); }
    finally { setSaving(false); }
  };

  const remove = async (p) => {
    if (!window.confirm(`Supprimer « ${p.name} » ?`)) return;
    try { await productService.remove(p._id); toast('Produit supprimé'); reload(); } catch (err) { toast(err.message, 'error'); }
  };

  const Err = ({ k }) => (errors[k] ? <span className="field-error">{errors[k]}</span> : null);

  return (
    <>
      <div className="mb-5 flex items-center justify-between"><h1 className="!mb-0 font-cond">Produits</h1><button className="btn btn-light btn-sm" disabled={metaLoading || !meta?.categories?.length} onClick={() => open(null)}>+ Nouveau produit</button></div>
      <div className="card">
        {loading && <Loader />}{error && <ErrorBox message={error} />}{metaError && <ErrorBox message={metaError} />}
        {data && <div className="overflow-x-auto"><table className="tbl">
          <thead><tr><th>Produit</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>Statut</th><th className="text-right">Actions</th></tr></thead>
          <tbody>{data.items.map((p) => (
            <tr key={p._id}>
              <td><div className="flex items-center gap-3"><div className="h-10 w-9 overflow-hidden rounded-sm"><ProductImage type={p.type} design={p.design} color={p.colors[0]?.hex || '#444444'} bg="dark" image={p.images?.[0]?.url} alt={p.name} className="h-full w-full" /></div>{p.name}</div></td>
              <td className="capitalize">{p.categoryName || p.category}</td><td>{moneyShort(p.price)}</td><td>{p.stock}</td>
              <td><span className={`badge ${p.stock > 0 ? 'badge-green' : 'badge-red'}`}>{p.stock > 0 ? 'En stock' : 'Rupture'}</span></td>
              <td className="text-right"><div className="inline-flex gap-2">
                <button className="btn btn-outline btn-sm !px-2" onClick={() => open(p)} aria-label="Modifier"><IconEdit size={14} /></button>
                <button className="btn btn-danger btn-sm !px-2" onClick={() => remove(p)} aria-label="Supprimer"><IconTrash size={14} /></button></div></td>
            </tr>))}</tbody>
        </table></div>}
      </div>

      {edit && (
        <Modal title={edit._id ? 'Modifier le produit' : 'Nouveau produit'} onClose={close}>
          <form onSubmit={save} noValidate>
            <div className="field"><label>Nom</label><input className={`input ${errors.name ? 'err' : ''}`} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /><Err k="name" /></div>
            <div className="grid grid-cols-2 gap-x-4">
              <div className="field col-span-2"><label>Catégorie</label><select className={`input ${errors.category ? 'err' : ''}`} value={edit.categoryId} onChange={(e) => {
                const category = meta?.categories.find((item) => item._id === e.target.value);
                setEdit({ ...edit, categoryId: e.target.value, category: category?.slug || '', type: typeFromCategory(category?.slug || '') });
              }}><option value="">Choisir une catégorie</option>{meta?.categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select><Err k="category" /></div>
              <div className="field"><label>Visuel</label><select className="input" value={edit.design} onChange={(e) => setEdit({ ...edit, design: e.target.value })}>{DESIGNS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
              <div className="field"><label>Prix (DT)</label><input type="number" min="0" className={`input ${errors.price ? 'err' : ''}`} value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} /><Err k="price" /></div>
              <div className="field"><label>{edit._id ? 'Stock total' : 'Stock initial'}</label><input type="number" min="0" className={`input ${errors.stock ? 'err' : ''}`} value={edit.stock} disabled={!!edit._id} onChange={(e) => setEdit({ ...edit, stock: e.target.value })} />
                <small className="mt-1 block text-[11px] text-muted">{edit._id ? 'Modifiable par taille et couleur dans la page Stock.' : 'Réparti entre les tailles et couleurs ; ajustable ensuite dans Stock.'}</small><Err k="stock" /></div>
            </div>
            <div className="field">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={photoImportEnabled} onChange={(ev) => {
                  setPhotoImportEnabled(ev.target.checked);
                  if (!ev.target.checked) setImageFiles([]);
                }} />
                Importer des photos réelles
              </label>
              <small className="mb-2 block text-[11px] text-muted">JPG, PNG ou WEBP · 5 Mo maximum · 6 images par produit</small>
              {photoImportEnabled && (
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  multiple
                  className="input"
                  onChange={selectImages}
                />
              )}
              {!!edit.images?.length || (photoImportEnabled && !!imagePreviews.length) ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {(edit.images || []).map((image, index) => (
                    <div key={`${image.publicId || image.url}-${index}`} className="h-16 w-16 overflow-hidden rounded border border-line">
                      <img src={image.url} alt={`Photo produit ${index + 1}`} className="h-full w-full object-cover" />
                    </div>
                  ))}
                  {photoImportEnabled && imagePreviews.map((url, index) => (
                    <button
                      type="button"
                      key={url}
                      className="relative h-16 w-16 overflow-hidden rounded border border-line"
                      onClick={() => setImageFiles((current) => current.filter((_, i) => i !== index))}
                      aria-label={`Retirer la nouvelle photo ${index + 1}`}
                    >
                      <img src={url} alt={`Nouvelle photo ${index + 1}`} className="h-full w-full object-cover" />
                      <span aria-hidden="true" className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-black/75 text-sm text-white">×</span>
                    </button>
                  ))}
                </div>
              ) : null}
              <Err k="images" />
            </div>
            <div className="field"><label>Couleurs</label><div className="flex flex-wrap gap-2">
              {palette.map((c) => (<button type="button" key={c.name} onClick={() => toggle('colors', c.name)} className={`flex items-center gap-2 rounded border px-2.5 py-1 text-xs ${edit.colors.includes(c.name) ? 'border-white' : 'border-line text-muted'}`}><span className="h-3 w-3 rounded-full border border-zinc-600" style={{ background: c.hex }} />{c.name}</button>))}
            </div><Err k="colors" /></div>
            {typeFromCategory(edit.category) !== 'cap' && <div className="field"><label>Tailles</label><div className="flex flex-wrap gap-2">
              {(meta?.sizes || CLOTHES).filter((size) => size !== 'Unique').map((s) => (<button type="button" key={s} onClick={() => toggle('sizes', s)} className={`h-8 min-w-10 rounded border px-2 text-xs ${edit.sizes.includes(s) ? 'border-white bg-white text-black' : 'border-line text-muted'}`}>{s}</button>))}
            </div><Err k="sizes" /></div>}
            <div className="field"><label>Description</label><textarea className="input" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
            <div className="flex justify-end gap-3"><button type="button" className="btn btn-outline" onClick={close}>Annuler</button><button className="btn btn-light" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button></div>
          </form>
        </Modal>
      )}
    </>
  );
}
