import { useState } from 'react';
import { IconTrash } from '../../components/Icons';
import { ErrorBox, Loader } from '../../components/Status';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import adminService from '../../services/adminService';

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function Categories() {
  const toast = useToast();
  const { data, setData, loading, error } = useFetch(() => adminService.getMeta(), []);
  const [name, setName] = useState('');

  const add = async (e) => {
    e.preventDefault();
    const n = name.trim();
    if (n.length < 2) return toast('Nom de catégorie requis.', 'error');
    if (data.categories.some((c) => c.slug === slug(n))) return toast('Cette catégorie existe déjà.', 'error');
    try {
      const category = await adminService.createCategory({ name: n });
      setData((current) => ({ ...current, categories: [...current.categories, category] }));
      setName('');
      toast('Catégorie ajoutée');
    } catch (err) { toast(err.message, 'error'); }
  };

  const remove = async (category) => {
    if (!window.confirm(`Supprimer « ${category.name} » ?`)) return;
    try {
      await adminService.deleteCategory(category._id);
      setData((current) => ({ ...current, categories: current.categories.filter((item) => item._id !== category._id) }));
      toast('Catégorie supprimée');
    } catch (err) { toast(err.message, 'error'); }
  };

  if (loading) return <Loader />;
  if (error) return <ErrorBox message={error} />;
  return (
    <>
      <h1 className="font-cond">Catégories</h1>
      <form onSubmit={add} className="mb-5 flex max-w-md gap-3"><input className="input" placeholder="Nouvelle catégorie" value={name} onChange={(e) => setName(e.target.value)} /><button className="btn btn-light">Ajouter</button></form>
      <div className="card"><table className="tbl"><thead><tr><th>Nom</th><th>Slug</th><th /></tr></thead>
        <tbody>{data.categories.map((c) => (<tr key={c._id}><td>{c.name}</td><td className="text-muted">{c.slug}</td>
          <td className="text-right"><button className="btn btn-danger btn-sm !px-2" aria-label="Supprimer" onClick={() => remove(c)}><IconTrash size={14} /></button></td></tr>))}</tbody></table></div>
    </>
  );
}
