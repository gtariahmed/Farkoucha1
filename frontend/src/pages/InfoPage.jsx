import { Link, useLocation } from 'react-router-dom';

const PAGES = {
  '/a-propos': { title: 'À propos', body: ["FARKOUCHA est plus qu'une marque, c'est un état d'esprit. Née dans la rue et pensée pour ceux qui osent, notre marque de streetwear premium propose des pièces oversize, épaisses et durables.", "Chaque pièce est conçue avec des matières nobles, des finitions soignées et une identité visuelle forte : le « F » brodé, signature de la maison."] },
  '/livraison': { title: 'Livraison', body: ['Livraison dans toute la Tunisie en 2 à 4 jours ouvrés.', 'Frais de livraison fixes : 10,00 DT. Paiement à la livraison ou en ligne.', 'Vous recevez un appel de confirmation avant l’expédition.'] },
  '/retours': { title: 'Retours', body: ['Vous disposez de 14 jours après réception pour retourner un article non porté, avec ses étiquettes.', 'Contactez-nous via le formulaire en indiquant votre numéro de commande : nous organisons l’échange ou le remboursement.'] },
  '/cgv': { title: 'Conditions générales de vente', body: ['Les présentes conditions régissent les ventes réalisées sur le site FARKOUCHA.', 'Les prix sont indiqués en dinars tunisiens (DT), toutes taxes comprises. Toute commande vaut acceptation des présentes conditions.'] },
  '/confidentialite': { title: 'Confidentialité', body: ['Nous collectons uniquement les données nécessaires au traitement de vos commandes (nom, adresse, téléphone, email).', 'Vos données ne sont jamais revendues. Vous pouvez demander leur suppression à tout moment via la page Contact.'] },
};

export default function InfoPage() {
  const { pathname } = useLocation();
  const p = PAGES[pathname] || PAGES['/a-propos'];
  return (
    <div className="page max-w-[760px]">
      <h1 className="mb-6 font-cond text-4xl uppercase tracking-wide">{p.title}</h1>
      <div className="space-y-4 leading-relaxed text-soft">{p.body.map((t, i) => <p key={i}>{t}</p>)}</div>
      <Link to="/contact" className="btn btn-outline mt-8">Nous contacter</Link>
    </div>
  );
}
