import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeftIcon, KeyIcon, UserIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import { accountAPI } from '../services/api';

const AccountSettingsPage = () => {
  const { user, refreshProfile } = useAuth();
  const [name, setName] = useState(user?.full_name || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [password, setPassword] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [savingPassword, setSavingPassword] = useState(false);
  const saveProfile = async (event) => {
    event.preventDefault(); setSavingProfile(true);
    try { await accountAPI.updateProfile({ full_name: name.trim() }); await refreshProfile(); toast.success('Profile updated'); }
    catch (error) { toast.error(error.response?.data?.detail || 'Profile could not be updated'); }
    finally { setSavingProfile(false); }
  };
  const savePassword = async (event) => {
    event.preventDefault();
    if (password.new_password !== password.confirm_password) { toast.error('New passwords do not match'); return; }
    setSavingPassword(true);
    try { await accountAPI.changePassword({ current_password: password.current_password, new_password: password.new_password }); setPassword({ current_password: '', new_password: '', confirm_password: '' }); toast.success('Password changed'); }
    catch (error) { toast.error(error.response?.data?.detail || 'Password could not be changed'); }
    finally { setSavingPassword(false); }
  };
  return <div className="min-h-[65vh] bg-canvas py-12"><div className="container-custom max-w-4xl"><Link to="/profile" className="btn-ghost"><ArrowLeftIcon className="h-4 w-4"/>Account dashboard</Link><p className="eyebrow mt-7">Your account</p><h1 className="mt-2 font-display text-5xl font-semibold text-ink">Account settings.</h1><section className="mt-8 rounded-[2rem] border border-black/[0.06] bg-surface p-5 shadow-soft sm:p-8"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-primary-700"><UserIcon className="h-5 w-5"/></span><div><h2 className="font-display text-2xl font-semibold text-ink">Profile</h2><p className="text-xs text-gray-500">Update your name. Email is used as your sign-in identifier.</p></div></div><form onSubmit={saveProfile} className="mt-6 grid gap-4 sm:grid-cols-2"><label className="label-text">Full name<input className="input-field mt-2 !normal-case !tracking-normal" value={name} onChange={(event) => setName(event.target.value)} required minLength="2" maxLength="255"/></label><label className="label-text">Email<input className="input-field mt-2 !normal-case !tracking-normal" value={user?.email || ''} readOnly/></label><div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setName(user?.full_name || '')}>Cancel</button><button type="submit" className="btn-primary" disabled={savingProfile}>{savingProfile ? 'Saving…' : 'Save changes'}</button></div></form></section><section className="mt-5 rounded-[2rem] border border-black/[0.06] bg-surface p-5 shadow-soft sm:p-8"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-primary-700"><KeyIcon className="h-5 w-5"/></span><div><h2 className="font-display text-2xl font-semibold text-ink">Password management</h2><p className="text-xs text-gray-500">Enter your current password to set a new one.</p></div></div><form onSubmit={savePassword} className="mt-6 grid gap-4 sm:grid-cols-2"><label className="label-text sm:col-span-2">Current password<input className="input-field mt-2 !normal-case !tracking-normal" type="password" autoComplete="current-password" value={password.current_password} onChange={(e) => setPassword({ ...password, current_password: e.target.value })} required/></label><label className="label-text">New password<input className="input-field mt-2 !normal-case !tracking-normal" type="password" autoComplete="new-password" minLength="12" maxLength="72" value={password.new_password} onChange={(e) => setPassword({ ...password, new_password: e.target.value })} required/><small className="mt-1 normal-case tracking-normal text-gray-500">At least 12 characters.</small></label><label className="label-text">Confirm new password<input className="input-field mt-2 !normal-case !tracking-normal" type="password" autoComplete="new-password" minLength="12" maxLength="72" value={password.confirm_password} onChange={(e) => setPassword({ ...password, confirm_password: e.target.value })} required/></label><div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setPassword({ current_password: '', new_password: '', confirm_password: '' })}>Cancel</button><button type="submit" className="btn-primary" disabled={savingPassword}>{savingPassword ? 'Saving…' : 'Change password'}</button></div></form></section><section className="mt-5 rounded-2xl border border-black/[0.06] bg-surface p-5"><h2 className="font-display text-xl font-semibold text-ink">Phone and delivery details</h2><p className="mt-1 text-sm text-gray-500">Phone numbers are stored with saved delivery addresses.</p><Link to="/profile#addresses" className="btn-ghost mt-3 text-xs">Manage saved addresses <ArrowLeftIcon className="h-3.5 w-3.5 rotate-180"/></Link></section></div></div>;
};

export default AccountSettingsPage;
