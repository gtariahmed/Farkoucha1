import { useState } from 'react';
import { ErrorBox, Loader } from '../../components/Status';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import adminService from '../../services/adminService';
import productService from '../../services/productService';

const colorName = (c) => (typeof c === 'string' ? c : c.name);

// Le stock est géré par variante (taille × couleur) : c'est ce que le client commande et ce que le
// serveur décrémente. Modifier un total global n'a pas de sens (il faudrait deviner la répartition).
function ProductStock({ p, onSaved }) {
  const toast = useToast();
  const colors = p.colors.map(colorName);
  const initial = Object.fromEntries(p.variants.map((v) => [`${v.size}|${v.color}`, String(v.stock)]));
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const dirty = Object.keys(values).some((k) => values[k] !== initial[k]);
  const total = p.variants.reduce((s, v) => s + v.stock, 0);

  const save = async () => {
    const matrix = p.sizes.flatMap((size) => colors.map((color) => ({ size, color, stock: Number(values[`${size}|${color}`] ?? 0) })));
    if (matrix.some((m) => !Number.isInteger(m.stock) || m.stock < 0)) return toast('Chaque quantité doit être un entier positif.', 'error');
    setBusy(true);
    try {
      const updated = await productService.update(p._id, { ...p, stockMatrix: matrix });
      toast('Stock mis à jour');
      onSaved(updated);
    } catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };

  return (
    <div className="card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="font-medium">{p.name}</div>
        <div className="flex items-center gap-3">
          <span className={`badge ${total > 20 ? 'badge-green' : total > 0 ? 'badge-gray' : 'badge-red'}`}>{total > 20 ? 'En stock' : total > 0 ? 'Stock faible' : 'Rupture'} · {total}</span>
          <button className="btn btn-light btn-sm" disabled={!dirty || busy} onClick={save}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="tbl">
          <thead><tr><th>Taille</th>{colors.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {p.sizes.map((size) => (
              <tr key={size}>
                <td>{size}</td>
                {colors.map((color) => {
                  const key = `${size}|${color}`;
                  return (
                    <td key={key}>
                      <input type="number" min="0" step="1" aria-label={`Stock ${size} ${color}`} className="input !h-8 !w-20"
                        value={values[key] ?? '0'} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Stock() {
  const { data, setData, loading, error } = useFetch(() => adminService.products(), []);
  const onSaved = (updated) => setData((d) => ({ ...d, items: d.items.map((p) => (p._id === updated._id ? { ...p, ...updated } : p)) }));
  return (
    <>
      <h1 className="font-cond">Stock</h1>
      {loading && <Loader />}{error && <ErrorBox message={error} />}
      {data && (
        <div className="space-y-4">
          {data.items.map((p) => <ProductStock key={`${p._id}-${p.updatedAt || ''}`} p={p} onSaved={onSaved} />)}
        </div>
      )}
    </>
  );
}
