import React, { useEffect, useState } from 'react';
import { usersAPI } from '../services/api';
import toast from 'react-hot-toast';
import { CheckBadgeIcon, MagnifyingGlassIcon, PencilSquareIcon, PlusIcon, ShieldCheckIcon, TrashIcon, UsersIcon } from '@heroicons/react/24/outline';
import Modal from '../components/Modal';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [modal, setModal] = useState(null);
  const [modalDirty, setModalDirty] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await usersAPI.getAll();
      setUsers(response.data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to load user directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submitUser = async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    setSaving(true);
    try {
      if (modal.id) await usersAPI.update(modal.id, { full_name: values.full_name });
      else await usersAPI.create(values);
      toast.success(modal.id ? 'Customer updated' : 'Customer account created');
      setModalDirty(false);
      setModal(null);
      await fetchUsers();
    } catch (error) {
      console.error('Could not save customer', { status: error.response?.status, code: error.code });
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === 'string' && !/sqlalchemy|traceback|\.py\b/i.test(detail) ? detail : 'Customer could not be saved. Check the fields and try again.');
    } finally {
      setSaving(false);
    }
  };

  const removeUser = async () => {
    try {
      await usersAPI.delete(deleteTarget.id);
      toast.success('Customer account removed');
      setDeleteTarget(null);
      await fetchUsers();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error(error.response?.data?.detail || 'Failed to delete customer');
    }
  };

  const closeCustomerModal = () => {
    if (saving || (modalDirty && !window.confirm('Discard your unsaved customer changes?'))) return;
    setModal(null);
    setModalDirty(false);
  };

  const filteredUsers = users.filter((user) => `${user.full_name || ''} ${user.email || ''}`.toLowerCase().includes(searchTerm.toLowerCase()));
  const adminCount = users.filter((user) => user.is_admin).length;
  const customerCount = users.length - adminCount;
  const formatDate = (value) => value ? new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

  if (loading) return <div className="dashboard-loading"><span className="spinner" /><span>Loading account records…</span></div>;

  return (
    <div className="users-page space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Customers & Accounts</h1><p className="text-sm text-slate-400 mt-1">Manage customer records and review administrator accounts.</p></div>
        <div className="flex flex-wrap items-center gap-3"><span className="customer-stat">{adminCount} Administrators</span><span className="customer-stat">{customerCount} Customers</span><button type="button" className="button-primary" onClick={() => { setModalDirty(false); setModal({ kind: 'create' }); }}><PlusIcon />Add customer</button></div>
      </div>

      <div className="glass-panel rounded-2xl p-5 border border-slate-800/80"><label className="data-search"><MagnifyingGlassIcon /><input type="search" placeholder="Search accounts by name or email…" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} /></label></div>
      <div className="glass-panel rounded-2xl border border-slate-800/80 overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[11px] font-semibold"><tr><th className="px-6 py-4">User profile</th><th className="px-6 py-4">Email address</th><th className="px-6 py-4">Role & access</th><th className="px-6 py-4">Member since</th><th className="px-6 py-4 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-800/60">
        {filteredUsers.length ? filteredUsers.map((user) => <tr key={user.id} className="hover:bg-slate-900/40 transition-colors"><td className="px-6 py-4"><div className="flex items-center gap-3"><div className="customer-avatar">{user.full_name?.charAt(0)?.toUpperCase() || 'U'}</div><div><p className="font-bold text-white flex items-center gap-1.5"><span>{user.full_name || 'Anonymous User'}</span>{user.is_admin && <CheckBadgeIcon className="w-4 h-4 text-purple-400" />}</p><small className="text-[10px] text-slate-500">ID #{user.id}</small></div></div></td><td className="px-6 py-4 text-slate-300">{user.email}</td><td className="px-6 py-4">{user.is_admin ? <span className="customer-role admin"><ShieldCheckIcon />Admin</span> : <span className="customer-role">Customer</span>}</td><td className="px-6 py-4 text-slate-400">{formatDate(user.created_at)}</td><td className="px-6 py-4 text-right">{user.is_admin ? <span className="text-[10px] text-slate-500">Protected account</span> : <div className="customer-row-actions"><button type="button" title="Edit customer" onClick={() => { setModalDirty(false); setModal({ kind: 'edit', id: user.id, user }); }}><PencilSquareIcon /></button><button type="button" title="Delete customer" onClick={() => setDeleteTarget(user)}><TrashIcon /></button></div>}</td></tr>) : <tr><td colSpan="5" className="px-6 py-12 text-center"><UsersIcon className="w-10 h-10 mx-auto mb-2 text-slate-500" /><strong className="block text-sm text-slate-400">No accounts found</strong></td></tr>}
      </tbody></table></div></div>

      {modal && <Modal title={modal.id ? 'Edit customer' : 'Add customer'} onClose={() => { setModal(null); setModalDirty(false); }} busy={saving} dirty={modalDirty}><form className="modal-form" onChange={() => setModalDirty(true)} onSubmit={submitUser}>
        <div className="modal-form-grid"><label className="modal-field modal-field-full">Full name <em>*</em><input name="full_name" required minLength="1" maxLength="255" defaultValue={modal.user?.full_name || ''} autoFocus /></label><label className="modal-field modal-field-full">Email address {!modal.id && <em>*</em>}<input name="email" type="email" required={!modal.id} readOnly={Boolean(modal.id)} maxLength="254" defaultValue={modal.user?.email || ''} /></label>{!modal.id && <label className="modal-field modal-field-full">Temporary password <em>*</em><input name="password" type="password" required minLength="12" maxLength="72" autoComplete="new-password" /><small>At least 12 characters. The account is created as a customer, never as an administrator.</small></label>}</div>
        <div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={closeCustomerModal} disabled={saving}>Cancel</button><button type="submit" className="button-primary" disabled={saving}>{saving ? 'Saving…' : modal.id ? 'Save changes' : 'Create customer'}</button></div>
      </form></Modal>}
      {deleteTarget && <Modal title="Delete customer?" onClose={() => setDeleteTarget(null)}><p className="delete-confirm-copy">Delete <strong>{deleteTarget.full_name || deleteTarget.email}</strong>? This cannot be undone.</p><div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button><button type="button" className="button-danger" onClick={removeUser}>Delete customer</button></div></Modal>}
    </div>
  );
};

export default Users;
