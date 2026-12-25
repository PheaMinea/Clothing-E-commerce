import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { accountAPI } from '../../services/api';
import ErrorMessage from '../common/ErrorMessage';

const emptyAddress = { label: 'Home', recipient_name: '', phone: '', address_line1: '', address_line2: '', city: '', province: '', postal_code: '', country: 'Cambodia', is_default: false };

const AddressBook = ({ onCount }) => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(emptyAddress);
  const [saving, setSaving] = useState(false);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const { data } = await accountAPI.listAddresses(); const rows = Array.isArray(data) ? data : []; setAddresses(rows); onCount?.(rows.length); }
    catch (requestError) { setError(requestError.response?.data?.detail || 'Saved addresses could not be loaded.'); }
    finally { setLoading(false); }
  }, [onCount]);
  useEffect(() => { load(); }, [load]);
  const begin = (address = null) => { setEditing(address); setForm(address ? { ...address } : emptyAddress); setIsOpen(true); };
  const save = async (event) => {
    event.preventDefault(); setSaving(true);
    try {
      if (editing?.id) await accountAPI.updateAddress(editing.id, form);
      else await accountAPI.createAddress(form);
      toast.success('Address saved'); setEditing(null); setIsOpen(false); await load();
    } catch (requestError) { toast.error(requestError.response?.data?.detail || 'Address could not be saved.'); }
    finally { setSaving(false); }
  };
  const remove = async (address) => {
    if (!window.confirm(`Remove the ${address.label} address?`)) return;
    try { await accountAPI.deleteAddress(address.id); toast.success('Address removed'); await load(); }
    catch (requestError) { toast.error(requestError.response?.data?.detail || 'Address could not be removed.'); }
  };

  return <section id="addresses" className="mt-8 rounded-[2rem] border border-black/[0.06] bg-surface p-5 shadow-soft sm:p-7"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">Delivery details</p><h2 className="mt-2 font-display text-3xl font-semibold text-ink">Saved addresses</h2></div><button type="button" onClick={() => begin()} className="btn-primary px-4 py-2.5 text-xs">Add address</button></div>{error ? <div className="mt-5"><ErrorMessage message={error} onRetry={load}/></div> : loading ? <div className="mt-6 text-sm text-gray-500">Loading addresses…</div> : addresses.length ? <div className="mt-5 grid gap-3 md:grid-cols-2">{addresses.map((address) => <article key={address.id} className="rounded-2xl border border-black/[0.07] bg-canvas/50 p-4"><div className="flex items-start justify-between gap-3"><div><strong className="text-sm text-ink">{address.label}</strong>{address.is_default && <span className="ml-2 rounded-full bg-primary-100 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-primary-800">Default</span>}</div><div className="flex gap-3 text-[11px] font-semibold"><button type="button" onClick={() => begin(address)} className="text-primary-700">Edit</button><button type="button" onClick={() => remove(address)} className="text-red-700">Remove</button></div></div><p className="mt-3 text-sm font-medium text-ink">{address.recipient_name}</p><p className="mt-1 text-xs leading-5 text-gray-600">{address.address_line1}{address.address_line2 ? `, ${address.address_line2}` : ''}<br/>{[address.city, address.province, address.postal_code, address.country].filter(Boolean).join(', ')}</p><p className="mt-2 text-xs text-gray-500">{address.phone}</p></article>)}</div> : <p className="mt-6 rounded-2xl bg-canvas p-5 text-sm text-gray-500">No saved addresses yet. Add one to keep delivery details handy.</p>}
    {isOpen && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/50 p-3 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setIsOpen(false); }}><section role="dialog" aria-modal="true" aria-label={editing?.id ? 'Edit address' : 'Add address'} className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-[1.75rem] bg-surface p-5 shadow-2xl sm:p-7"><h3 className="font-display text-2xl font-semibold text-ink">{editing?.id ? 'Edit address' : 'Add an address'}</h3><form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2"><label className="label-text">Address label<input className="input-field mt-2 !normal-case !tracking-normal" required maxLength="80" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })}/></label><label className="label-text">Recipient name<input className="input-field mt-2 !normal-case !tracking-normal" required value={form.recipient_name} onChange={(e) => setForm({ ...form, recipient_name: e.target.value })}/></label><label className="label-text">Phone<input className="input-field mt-2 !normal-case !tracking-normal" required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}/></label><label className="label-text sm:col-span-2">Address line 1<input className="input-field mt-2 !normal-case !tracking-normal" required value={form.address_line1} onChange={(e) => setForm({ ...form, address_line1: e.target.value })}/></label><label className="label-text sm:col-span-2">Address line 2<input className="input-field mt-2 !normal-case !tracking-normal" value={form.address_line2 || ''} onChange={(e) => setForm({ ...form, address_line2: e.target.value })}/></label><label className="label-text">City<input className="input-field mt-2 !normal-case !tracking-normal" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}/></label><label className="label-text">Province<input className="input-field mt-2 !normal-case !tracking-normal" value={form.province || ''} onChange={(e) => setForm({ ...form, province: e.target.value })}/></label><label className="label-text">Postal code<input className="input-field mt-2 !normal-case !tracking-normal" value={form.postal_code || ''} onChange={(e) => setForm({ ...form, postal_code: e.target.value })}/></label><label className="label-text">Country<input className="input-field mt-2 !normal-case !tracking-normal" required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}/></label><label className="flex items-center gap-2 text-xs font-semibold text-gray-600 sm:col-span-2"><input type="checkbox" checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })}/> Make this my default address</label><div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" disabled={saving} onClick={() => setIsOpen(false)}>Cancel</button><button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save address'}</button></div></form></section></div>}
  </section>;
};

export default AddressBook;
