import { useState } from 'react';
import { IconEdit, IconTrash } from '../../components/Icons';
import Modal from '../../components/Modal';
import { Empty, ErrorBox, Loader } from '../../components/Status';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import adminService from '../../services/adminService';
import { money, validators } from '../../utils/format';

export default function Customers() {
  const toast = useToast();
  const { data, setData, loading, error } = useFetch(() => adminService.customers(), []);
  const [confirmation, setConfirmation] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(null);
  const [profile, setProfile] = useState({ name: '', email: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const administrators = data?.filter((user) => user.role === 'admin') || [];
  const clients = data?.filter((user) => user.role === 'client' || user.role === 'user') || [];

  const toggleClient = async (user) => {
    try {
      const updated = await adminService.toggleCustomer(user._id);
      setData((users) => users.map((item) => (item._id === updated._id ? { ...item, ...updated } : item)));
      setConfirmation(null);
      toast(updated.isActive ? 'Compte réactivé' : 'Compte désactivé');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const deleteClient = async (user) => {
    try {
      await adminService.deleteCustomer(user._id);
      setData((users) => users.filter((item) => item._id !== user._id));
      setConfirmation(null);
      toast('Compte client supprimé');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const confirmAction = async () => {
    if (!confirmation) return;
    setConfirming(true);
    try {
      if (confirmation.type === 'toggle') await toggleClient(confirmation.user);
      else await deleteClient(confirmation.user);
    } finally {
      setConfirming(false);
    }
  };

  const openEdit = (user) => {
    setProfile({
      name: user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      email: user.email || '',
      phone: user.phone || '',
    });
    setEditing(user);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    const [firstName, ...lastParts] = profile.name.trim().split(/\s+/);
    const lastName = lastParts.join(' ');
    if (!firstName || firstName.length < 2 || lastName.length < 2) {
      toast('Saisissez le prénom et le nom (au moins 2 caractères chacun).', 'error');
      return;
    }
    if (!validators.email(profile.email)) {
      toast('Adresse e-mail invalide.', 'error');
      return;
    }
    if (!validators.phone(profile.phone)) {
      toast('Numéro de téléphone invalide.', 'error');
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await adminService.updateCustomer(editing._id, {
        firstName,
        lastName,
        email: profile.email.trim(),
        phone: profile.phone.trim(),
      });
      setData((users) => users.map((item) => (item._id === updated._id ? { ...item, ...updated } : item)));
      setEditing(null);
      toast('Profil client mis à jour');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const UsersTable = ({ users }) => (users.length
    ? <div className="overflow-x-auto"><table className="tbl">
      <thead><tr><th>Nom</th><th>Email</th><th>Téléphone</th><th>Commandes</th><th>Dépensé</th><th>Statut</th><th>Actions</th></tr></thead>
      <tbody>{users.map((user) => (
        <tr key={user._id}>
          <td>{user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim()}</td><td>{user.email}</td><td>{user.phone || '—'}</td>
          <td>{user.ordersCount ?? 0}</td><td>{money(user.spent ?? user.totalSpent ?? 0)}</td>
          <td><span className={`rounded-full px-2 py-1 text-[11px] ${user.isActive === false ? 'bg-danger/15 text-danger' : 'bg-ok/15 text-ok'}`}>{user.isActive === false ? 'Désactivé' : 'Actif'}</span></td>
          <td>{user.role === 'admin'
            ? '—'
            : <div className="flex flex-wrap gap-2">
              <button className="btn btn-outline !h-8 !px-2.5 !text-xs" onClick={() => openEdit(user)}><IconEdit size={14} /> Modifier</button>
              <button className="btn btn-outline !h-8 !px-2.5 !text-xs" onClick={() => setConfirmation({ type: 'toggle', user })}>{user.isActive === false ? 'Réactiver' : 'Désactiver'}</button>
              <button className="btn btn-danger btn-sm !h-8 !px-2.5 !text-xs" onClick={() => setConfirmation({ type: 'delete', user })}><IconTrash size={14} /> Supprimer</button>
            </div>}</td>
        </tr>
      ))}</tbody>
    </table></div>
    : <Empty>Aucune inscription dans ce rôle.</Empty>);

  return (
    <>
      <h1 className="font-cond">Sign ups</h1>
      {loading && <Loader />}
      {error && <ErrorBox message={error} />}
      {data && <div className="space-y-5">
        <section className="card">
          <h2 className="mb-3 text-lg">Administrators <span className="text-sm text-muted">({administrators.length})</span></h2>
          <UsersTable users={administrators} />
        </section>
        <section className="card">
          <h2 className="mb-3 text-lg">Clients <span className="text-sm text-muted">({clients.length})</span></h2>
          <UsersTable users={clients} />
        </section>
      </div>}

      {editing && <Modal title="Modifier le profil client" onClose={() => setEditing(null)}>
        <form onSubmit={saveProfile}>
          <div className="field"><label htmlFor="customer-name">Nom complet</label><input id="customer-name" className="input" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} required /></div>
          <div className="field"><label htmlFor="customer-email">Adresse e-mail</label><input id="customer-email" className="input" type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} required /></div>
          <div className="field"><label htmlFor="customer-phone">Téléphone</label><input id="customer-phone" className="input" type="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} required /></div>
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Annuler</button>
            <button className="btn btn-light" disabled={savingProfile}>{savingProfile ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </form>
      </Modal>}

      {confirmation && <Modal
        title={confirmation.type === 'delete' ? 'Supprimer le client' : 'Confirmer l’action'}
        onClose={() => setConfirmation(null)}
      >
        <p className="text-sm text-soft">
          {confirmation.type === 'delete'
            ? `Supprimer définitivement le compte de « ${confirmation.user.name || confirmation.user.email} » ?`
            : `Voulez-vous ${confirmation.user.isActive === false ? 'réactiver' : 'désactiver'} le compte de « ${confirmation.user.name || confirmation.user.email} » ?`}
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button className="btn btn-outline" onClick={() => setConfirmation(null)} disabled={confirming}>Annuler</button>
          <button
            className={confirmation.type === 'delete' ? 'btn btn-danger' : 'btn btn-light'}
            onClick={confirmAction}
            disabled={confirming}
          >
            {confirming ? 'Patientez…' : confirmation.type === 'delete' ? 'Supprimer' : 'Confirmer'}
          </button>
        </div>
      </Modal>}
    </>
  );
}
