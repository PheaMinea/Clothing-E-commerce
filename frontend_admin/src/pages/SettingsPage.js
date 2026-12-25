import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  LuBell, LuCreditCard, LuGlobe, LuPalette, LuPercent, LuShieldCheck,
  LuStore, LuTruck, LuUsers,
} from 'react-icons/lu';
import { rolesAPI, settingsAPI, usersAPI } from '../services/api';

const defaults = {
  store_name: 'Ecommerce Store', store_logo_url: '', store_email: '', store_phone: '', store_address: '',
  currency: 'USD', time_zone: 'Asia/Phnom_Penh', language: 'en', shipping_methods: ['standard'],
  standard_shipping_fee: 0, express_shipping_fee: 0, delivery_enabled: true, tax_enabled: false,
  tax_rate: 0, email_notifications: true, system_notifications: true, theme: 'light',
};

const errorText = (error, fallback) => {
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string' && !/sqlalchemy|traceback|\.py\b/i.test(detail)) return detail;
  return fallback;
};

const Section = ({ icon: Icon, title, description, children, className = '' }) => (
  <section className={`settings-card ${className}`}>
    <header className="settings-card-heading"><span className="settings-section-icon"><Icon /></span><div><h2>{title}</h2><p>{description}</p></div></header>
    <div className="settings-card-body">{children}</div>
  </section>
);

const Field = ({ label, children, hint }) => (
  <label className="settings-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
);

const SettingsPage = () => {
  const [form, setForm] = useState(defaults);
  const [saved, setSaved] = useState(defaults);
  const [integrations, setIntegrations] = useState({});
  const [accounts, setAccounts] = useState(null);
  const [roles, setRoles] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState('');
  const [password, setPassword] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [passwordSaving, setPasswordSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setPageError('');
    try {
      const response = await settingsAPI.get();
      const values = { ...defaults, ...(response.data?.settings || {}) };
      setForm(values);
      setSaved(values);
      setIntegrations(response.data?.integrations || {});
      window.dispatchEvent(new CustomEvent('admin-theme-change', { detail: values.theme }));
      const [usersResult, rolesResult] = await Promise.allSettled([usersAPI.getAll(), rolesAPI.list({ limit: 100 })]);
      if (usersResult.status === 'fulfilled') setAccounts(Array.isArray(usersResult.value.data) ? usersResult.value.data.length : 0);
      if (rolesResult.status === 'fulfilled') setRoles(Array.isArray(rolesResult.value.data) ? rolesResult.value.data.length : 0);
    } catch (error) {
      console.error('Could not load admin settings', { status: error.response?.status, code: error.code });
      setPageError(errorText(error, 'Settings could not be loaded. Check the backend and try again.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const update = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const toggleShipping = (method) => setForm((current) => ({
    ...current,
    shipping_methods: current.shipping_methods.includes(method)
      ? current.shipping_methods.filter((item) => item !== method)
      : [...current.shipping_methods, method],
  }));

  const saveSettings = async (event) => {
    event.preventDefault();
    setSaving(true);
    setPageError('');
    try {
      const response = await settingsAPI.update(form);
      const values = { ...defaults, ...response.data.settings };
      setSaved(values);
      setForm(values);
      setIntegrations(response.data.integrations || integrations);
      window.dispatchEvent(new CustomEvent('admin-theme-change', { detail: values.theme }));
      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Could not save admin settings', { status: error.response?.status, code: error.code });
      setPageError(errorText(error, 'Settings could not be saved. Review the fields and try again.'));
      toast.error(errorText(error, 'Settings could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const cancelChanges = () => {
    setForm(saved);
    setPageError('');
  };

  const changePassword = async () => {
    if (password.new_password !== password.confirm_password) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    if (password.new_password.length < 12 || new TextEncoder().encode(password.new_password).length > 72) {
      toast.error('Use a new password between 12 characters and 72 UTF-8 bytes.');
      return;
    }
    setPasswordSaving(true);
    try {
      await settingsAPI.changePassword({ current_password: password.current_password, new_password: password.new_password });
      setPassword({ current_password: '', new_password: '', confirm_password: '' });
      toast.success('Password updated.');
    } catch (error) {
      console.error('Could not update admin password', { status: error.response?.status, code: error.code });
      toast.error(errorText(error, 'Password could not be updated. Check the current password and try again.'));
    } finally {
      setPasswordSaving(false);
    }
  };

  if (loading) return <div className="settings-loading"><span className="spinner" />Loading store settings…</div>;

  return (
    <div className="settings-page">
      <div className="page-heading settings-page-heading">
        <div><p className="page-kicker">Store administration</p><h1>Settings</h1><p className="page-description">Manage your store profile and operational preferences.</p></div>
        <div className="page-actions"><button type="button" className="button-secondary" onClick={cancelChanges} disabled={saving}>Cancel</button><button form="settings-form" type="submit" className="button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button></div>
      </div>
      {pageError && <div className="settings-error" role="alert"><span>{pageError}</span><button type="button" onClick={load}>Retry</button></div>}

      <form id="settings-form" onSubmit={saveSettings}>
        <div className="settings-grid">
          <Section icon={LuStore} title="General settings" description="Store identity and customer contact details." className="settings-general">
            <div className="settings-fields-grid">
              <Field label="Store name"><input required maxLength="120" value={form.store_name} onChange={(event) => update('store_name', event.target.value)} /></Field>
              <Field label="Store email"><input required type="email" maxLength="254" value={form.store_email} onChange={(event) => update('store_email', event.target.value)} /></Field>
              <Field label="Store logo URL" hint="Use an HTTPS image URL or an existing local image path."><input type="text" maxLength="1000" value={form.store_logo_url || ''} onChange={(event) => update('store_logo_url', event.target.value)} /></Field>
              <Field label="Phone"><input type="tel" maxLength="50" value={form.store_phone || ''} onChange={(event) => update('store_phone', event.target.value)} /></Field>
              <Field label="Address"><textarea rows="3" maxLength="1000" value={form.store_address || ''} onChange={(event) => update('store_address', event.target.value)} /></Field>
              {form.store_logo_url && <div className="settings-logo-preview"><span>Logo preview</span><img src={form.store_logo_url} alt="Store logo preview" onError={(event) => { event.currentTarget.hidden = true; }} /></div>}
            </div>
          </Section>

          <Section icon={LuGlobe} title="Store configuration" description="Regional display preferences.">
            <div className="settings-fields-grid">
              <Field label="Currency"><select value={form.currency} onChange={(event) => update('currency', event.target.value)}><option value="USD">USD — US Dollar</option><option value="KHR">KHR — Cambodian Riel</option></select></Field>
              <Field label="Time zone"><select value={form.time_zone} onChange={(event) => update('time_zone', event.target.value)}><option value="Asia/Phnom_Penh">Asia / Phnom Penh</option><option value="Asia/Bangkok">Asia / Bangkok</option><option value="UTC">UTC</option><option value="America/New_York">America / New York</option><option value="Europe/London">Europe / London</option></select></Field>
              <Field label="Language"><select value={form.language} onChange={(event) => update('language', event.target.value)}><option value="en">English</option><option value="km">Khmer</option></select></Field>
            </div>
          </Section>

          <Section icon={LuCreditCard} title="Payment settings" description="Provider availability is controlled by backend integrations." className="settings-payment">
            <div className="settings-provider-row"><div><strong>KHQR</strong><small>Credentials are managed securely by the backend environment.</small></div><span className={`settings-badge ${integrations.khqr?.available ? 'available' : ''}`}>{integrations.khqr?.available ? 'Supported' : 'Unavailable'}</span></div>
            <div className="settings-provider-row"><div><strong>ABA PayWay</strong><small>{integrations.aba_payway?.reason || 'Provider integration is not available.'}</small></div><span className="settings-badge">Unavailable</span></div>
            <p className="settings-note">Payment secrets are never sent to or stored by this admin form.</p>
          </Section>

          <Section icon={LuTruck} title="Shipping settings" description="Configure available delivery methods and fees.">
            <div className="settings-check-row">
              {['standard', 'express', 'pickup'].map((method) => <label key={method}><input type="checkbox" checked={form.shipping_methods.includes(method)} onChange={() => toggleShipping(method)} />{method === 'pickup' ? 'Store pickup' : `${method[0].toUpperCase()}${method.slice(1)} delivery`}</label>)}
            </div>
            <div className="settings-fields-grid settings-fee-grid"><Field label="Standard fee"><input type="number" min="0" step="0.01" value={form.standard_shipping_fee} onChange={(event) => update('standard_shipping_fee', Number(event.target.value))} /></Field><Field label="Express fee"><input type="number" min="0" step="0.01" value={form.express_shipping_fee} onChange={(event) => update('express_shipping_fee', Number(event.target.value))} /></Field></div>
            <label className="settings-switch"><input type="checkbox" checked={form.delivery_enabled} onChange={(event) => update('delivery_enabled', event.target.checked)} /><span>Enable delivery</span></label>
            <p className="settings-note">Shipping preferences are stored for store administration; existing checkout fee calculations are unchanged.</p>
          </Section>

          <Section icon={LuPercent} title="Tax settings" description="Store tax preferences.">
            <label className="settings-switch"><input type="checkbox" checked={form.tax_enabled} onChange={(event) => update('tax_enabled', event.target.checked)} /><span>Enable tax</span></label>
            <Field label="Tax rate (%)"><input type="number" min="0" max="100" step="0.01" value={form.tax_rate} onChange={(event) => update('tax_rate', Number(event.target.value))} /></Field>
            <p className="settings-note">Tax preferences are saved here. Tax is not currently added by the existing checkout API.</p>
          </Section>

          <Section icon={LuUsers} title="Users & roles" description="Review existing admin account and role management.">
            <div className="settings-management-links"><Link to="/users"><strong>{accounts === null ? 'Admin accounts' : `${accounts} user accounts`}</strong><span>Open customer and account management →</span></Link><Link to="/roles"><strong>{roles === null ? 'Roles' : `${roles} roles`}</strong><span>Review role records →</span></Link></div>
            <p className="settings-note">Role assignment and granular permissions are not supported by the current authorization model.</p>
          </Section>

          <Section icon={LuBell} title="Notification settings" description="Store notification preferences.">
            <label className="settings-switch"><input type="checkbox" checked={form.email_notifications} onChange={(event) => update('email_notifications', event.target.checked)} /><span>Email notifications</span></label>
            <label className="settings-switch"><input type="checkbox" checked={form.system_notifications} onChange={(event) => update('system_notifications', event.target.checked)} /><span>System notifications</span></label>
            <p className="settings-note">Preferences are saved. Email delivery is not currently wired to a mail provider.</p>
          </Section>

          <Section icon={LuShieldCheck} title="Security settings" description="Change the password for your current administrator account.">
            <div className="settings-password-fields"><Field label="Current password"><input type="password" autoComplete="current-password" required minLength="1" maxLength="128" value={password.current_password} onChange={(event) => setPassword({ ...password, current_password: event.target.value })} /></Field><Field label="New password"><input type="password" autoComplete="new-password" required minLength="12" maxLength="72" value={password.new_password} onChange={(event) => setPassword({ ...password, new_password: event.target.value })} /></Field><Field label="Confirm new password"><input type="password" autoComplete="new-password" required minLength="12" maxLength="72" value={password.confirm_password} onChange={(event) => setPassword({ ...password, confirm_password: event.target.value })} /></Field></div>
            <button type="button" className="button-primary settings-password-button" disabled={passwordSaving || !password.current_password || !password.new_password || !password.confirm_password} onClick={changePassword}>{passwordSaving ? 'Updating…' : 'Update password'}</button>
          </Section>

          <Section icon={LuPalette} title="Appearance settings" description="Choose the admin dashboard theme.">
            <Field label="Theme"><select value={form.theme} onChange={(event) => update('theme', event.target.value)}><option value="light">Light mode</option><option value="dark">Dark mode</option></select></Field>
          </Section>
        </div>
      </form>
    </div>
  );
};

export default SettingsPage;
