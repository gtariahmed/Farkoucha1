import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page text-center !pt-24">
      <div className="mb-2 text-7xl font-light">404</div>
      <p className="mb-6 text-muted">Cette page n'existe pas.</p>
      <Link to="/" className="btn btn-light">Retour à l'accueil</Link>
    </div>
  );
}
