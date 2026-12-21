import { useState } from 'react';
import { IconClose } from '../../components/Icons';
import { ErrorBox, Loader } from '../../components/Status';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import adminService from '../../services/adminService';

export default function SizesColors() {
  const toast = useToast();
  const { data, setData, loading, error } = useFetch(() => adminService.getMeta(), []);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');

  const persist = async (patch, msg) => {
    try { setData(await adminService.saveMeta(patch)); toast(msg); } catch (err) { toast(err.message, 'error'); }
  };

  const addSize = (e) => {
    e.preventDefault();
    const s = size.trim().toUpperCase();
    if (!s) return toast('Taille requise.', 'error');
    if (data.sizes.includes(s)) return toast('Taille déjà existante.', 'error');
    persist({ sizes: [...data.sizes, s] }, 'Taille ajoutée'); setSize('');
  };
  const addColor = (e) => {
    e.preventDefault();
    const n = color.trim();
    if (!n) return toast('Nom de couleur requis.', 'error');
    if (data.colors.some((c) => c.name.toLowerCase() === n.toLowerCase())) return toast('Couleur déjà existante.', 'error');
    persist({ colors: [...data.colors, { name: n, hex: '#444444' }] }, 'Couleur ajoutée'); setColor('');
  };

  if (loading) return <Loader />;
  if (error) return <ErrorBox message={error} />;
  return (
    <>
      <h1 className="font-cond">Tailles & Couleurs</h1>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card"><h2 className="mb-3 text-[15px]">Tailles</h2>
          <form onSubmit={addSize} className="mb-4 flex gap-3"><input className="input" placeholder="Ex : 3XL" value={size} onChange={(e) => setSize(e.target.value)} /><button className="btn btn-light">Ajouter</button></form>
          <div className="flex flex-wrap gap-2">{data.sizes.map((s) => (
            <span key={s} className="inline-flex items-center gap-2 rounded border border-line px-3 py-1.5 text-xs">{s}
              <button aria-label={`Supprimer ${s}`} className="text-muted hover:text-danger" onClick={() => persist({ sizes: data.sizes.filter((x) => x !== s) }, 'Taille supprimée')}><IconClose size={12} /></button></span>))}</div></div>
        <div className="card"><h2 className="mb-3 text-[15px]">Couleurs</h2>
          <form onSubmit={addColor} className="mb-4 flex gap-3"><input className="input" placeholder="Nom (ex : Kaki)" value={color} onChange={(e) => setColor(e.target.value)} />
            <button className="btn btn-light">Ajouter</button></form>
          <div className="flex flex-wrap gap-2">{data.colors.map((c) => (
            <span key={c.name} className="inline-flex items-center gap-2 rounded border border-line px-3 py-1.5 text-xs"><span className="h-3.5 w-3.5 rounded-full border border-zinc-600" style={{ background: c.hex }} />{c.name}
              <button aria-label={`Supprimer ${c.name}`} className="text-muted hover:text-danger" onClick={() => persist({ colors: data.colors.filter((x) => x.name !== c.name) }, 'Couleur supprimée')}><IconClose size={12} /></button></span>))}</div></div>
      </div>
    </>
  );
}
