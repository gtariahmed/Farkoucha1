export function OrderBadge({ status }) {
  const cls = ['Livrée', 'Livré'].includes(status) ? 'badge-green' : ['Annulée', 'Annulé'].includes(status) ? 'badge-red' : 'badge-gray';
  return <span className={`badge ${cls}`}>{status}</span>;
}

export function Loader({ text = 'Chargement…' }) {
  return <div className="px-5 py-16 text-center text-muted">{text}</div>;
}

export function ErrorBox({ message }) {
  return <div className="px-5 py-16 text-center text-danger">{message}</div>;
}

export function Empty({ children }) {
  return <div className="px-5 py-14 text-center text-muted">{children}</div>;
}
