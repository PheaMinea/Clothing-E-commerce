import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowPathIcon, ChevronLeftIcon, ChevronRightIcon,
  MagnifyingGlassIcon, PlusIcon,
} from '@heroicons/react/24/outline';
import {
  auditLogsAPI, categoriesAPI, couponsAPI, inventoryAPI, notificationsAPI,
  ordersAPI, paymentsAPI, refundsAPI, reviewsAPI, rolesAPI, shipmentsAPI,
} from '../services/api';
import Modal from '../components/Modal';

const PAGE_SIZE = 20;
const money = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value) || 0);
const date = (value) => value ? new Date(value).toLocaleString() : 'â€”';
const statusTone = (value) => {
  const key = String(value || '').toLowerCase();
  if (['success', 'succeeded', 'approved', 'delivered', 'active', 'read'].includes(key)) return 'data-status green';
  if (['pending', 'requested', 'unread', 'in_transit', 'packed'].includes(key)) return 'data-status amber';
  if (['failed', 'rejected', 'cancelled'].includes(key)) return 'data-status red';
  return 'data-status blue';
};

const definitions = {
  categories: { title: 'Categories', description: 'Organize and maintain the product catalog.', api: categoriesAPI, search: true },
  payments: { title: 'Payments', description: 'Review provider and legacy order payment records.', api: paymentsAPI, search: true },
  inventory: { title: 'Inventory', description: 'Review stock and record stock movements.', api: inventoryAPI, search: true },
  shipments: { title: 'Shipments', description: 'Manage shipment records and delivery status.', api: shipmentsAPI, search: true },
  coupons: { title: 'Coupons', description: 'Manage discount codes and their active periods.', api: couponsAPI, search: true },
  reviews: { title: 'Reviews', description: 'Moderate customer-submitted product reviews.', api: reviewsAPI },
  refunds: { title: 'Refunds', description: 'Review refund records. Provider refund execution is not configured.', api: refundsAPI },
  notifications: { title: 'Notifications', description: 'Review and acknowledge stored notifications.', api: notificationsAPI },
  audit: { title: 'Audit logs', description: 'Review recorded administrative and system actions.', api: auditLogsAPI },
  roles: { title: 'Roles', description: 'Inspect role records. Authorization still uses the existing admin flag.', api: rolesAPI },
};

const AdminDataPage = ({ resource }) => {
  const definition = definitions[resource];
  const [rows, setRows] = useState([]);
  const [lowStock, setLowStock] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalDirty, setModalDirty] = useState(false);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [orderOptions, setOrderOptions] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const openModal = (next) => { setModalDirty(false); setModal(next); };
  const closeModal = () => {
    setModal(null);
    setModalDirty(false);
  };
  const cancelModal = () => {
    if (modalDirty && !window.confirm('Discard your unsaved changes?')) return;
    closeModal();
  };

  useEffect(() => {
    if (resource === 'categories') categoriesAPI.list({ skip: 0, limit: 200 }).then((result) => setCategoryOptions(result.data || [])).catch(() => setCategoryOptions([]));
    if (resource === 'shipments') ordersAPI.getAll(0, 200).then((result) => setOrderOptions(result.data || [])).catch(() => setOrderOptions([]));
  }, [resource]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (resource === 'inventory') {
        const result = await inventoryAPI.list({ skip: page * PAGE_SIZE, limit: PAGE_SIZE, search: search || undefined, low_stock: lowStock, threshold: 5 });
        setRows(result.data || []);
      } else {
        const params = { skip: page * PAGE_SIZE, limit: PAGE_SIZE };
        if (search && definition.search) params.search = search;
        const result = await definition.api.list(params);
        setRows(Array.isArray(result.data) ? result.data : []);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.detail || requestError.message || 'Could not load this data.');
    } finally {
      setLoading(false);
    }
  }, [definition, lowStock, page, resource, search]);

  useEffect(() => { load(); }, [load]);

  const submitForm = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(form.entries());
    setSaving(true);
    try {
      if (modal?.kind === 'category') {
        values.is_active = form.has('is_active');
        values.parent_id = values.parent_id ? Number(values.parent_id) : null;
        if (modal.id) await categoriesAPI.update(modal.id, values); else await categoriesAPI.create(values);
      } else if (modal?.kind === 'coupon') {
        values.discount_value = Number(values.discount_value);
        values.minimum_order_amount = Number(values.minimum_order_amount || 0);
        values.max_uses = values.max_uses ? Number(values.max_uses) : null;
        values.per_user_limit = values.per_user_limit ? Number(values.per_user_limit) : null;
        values.is_active = form.has('is_active');
        values.starts_at = values.starts_at || null;
        values.ends_at = values.ends_at || null;
        if (modal.id) await couponsAPI.update(modal.id, values); else await couponsAPI.create(values);
      } else if (modal?.kind === 'inventory') {
        const [targetType, targetId] = values.target.split(':');
        values.product_id = targetType === 'product' ? Number(targetId) : null;
        values.variant_id = targetType === 'variant' ? Number(targetId) : null;
        delete values.target;
        values.quantity_change = Number(values.quantity_change);
        await inventoryAPI.adjust(values);
      } else if (modal?.kind === 'shipment') {
        if (modal.id) {
          await shipmentsAPI.update(modal.id, { carrier: values.carrier, tracking_number: values.tracking_number, status: values.status });
        } else {
          const orderId = Number(values.order_id);
          const order = orderOptions.find((item) => item.id === orderId);
          let address = order?.shipping_address || {};
          if (typeof address === 'string') {
            try { address = JSON.parse(address); } catch { address = { address }; }
          }
          await shipmentsAPI.create({ order_id: orderId, carrier: values.carrier, tracking_number: values.tracking_number, shipping_address_snapshot: address && typeof address === 'object' ? address : {} });
        }
      }
      toast.success(modal?.id ? 'Record updated' : 'Record created');
      setModal(null);
      setModalDirty(false);
      await load();
    } catch (requestError) {
      toast.error(requestError.response?.data?.detail || requestError.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const removeRecord = async () => {
    try {
      if (deleteTarget.kind === 'category') await categoriesAPI.remove(deleteTarget.row.id);
      else await couponsAPI.remove(deleteTarget.row.id);
      toast.success(`${deleteTarget.kind === 'category' ? 'Category' : 'Coupon'} deleted`);
      setDeleteTarget(null);
      await load();
    } catch (requestError) {
      toast.error(requestError.response?.data?.detail || 'Could not delete this record');
    }
  };

  const renderRows = () => {
    if (resource === 'categories') return rows.map((row) => <tr key={row.id}><td>#{row.id}</td><td><strong>{row.name}</strong><small className="data-subtext">/{row.slug}</small></td><td>{row.description || 'â€”'}</td><td><span className={statusTone(row.is_active ? 'active' : 'inactive')}>{row.is_active ? 'Active' : 'Inactive'}</span></td><td>{date(row.created_at)}</td><td className="data-actions"><button onClick={() => openModal({ kind: 'category', id: row.id, row })}>Edit</button><button className="danger-action" onClick={() => setDeleteTarget({ kind: 'category', row })}>Delete</button></td></tr>);
    if (resource === 'payments') return rows.map((row) => <tr key={row.id}><td><strong>{row.transaction_id || `#${row.order_id}`}</strong><small className="data-subtext">{row.provider || 'â€”'} Â· {row.source}</small></td><td>{row.provider_transaction_id || 'â€”'}</td><td>{money(row.amount)} {row.currency}</td><td><span className={statusTone(row.status)}>{row.status || 'unknown'}</span></td><td>{date(row.created_at)}</td><td>{row.transaction_id ? <button className="table-action" onClick={async () => { try { await paymentsAPI.verifyOrder(row.transaction_id); toast.success('Provider verification completed'); load(); } catch (e) { toast.error(e.response?.data?.detail || 'Verification failed'); } }}>Verify</button> : 'â€”'}</td></tr>);
    if (resource === 'inventory') return rows.map((row) => <tr key={row.product_id}><td>#{row.product_id}</td><td><strong>{row.name}</strong><small className="data-subtext">{row.category || 'Uncategorized'}</small></td><td>{row.stock_quantity ?? 'â€”'}</td><td>{money(row.final_price)}</td><td>{(row.variants || []).length}</td><td><button className="table-action" onClick={() => openModal({ kind: 'inventory', row })}>Adjust stock</button></td></tr>);
    if (resource === 'shipments') return rows.map((row) => <tr key={row.id}><td>#{row.id}</td><td>{row.order_id}</td><td>{row.carrier || 'â€”'}</td><td>{row.tracking_number || 'â€”'}</td><td><span className={statusTone(row.status)}>{row.status}</span></td><td>{date(row.created_at)}</td><td><button className="table-action" onClick={() => openModal({ kind: 'shipment', id: row.id, row })}>Edit</button></td></tr>);
    if (resource === 'coupons') return rows.map((row) => <tr key={row.id}><td><strong>{row.code}</strong></td><td>{row.discount_type}</td><td>{row.discount_type === 'percent' ? `${row.discount_value}%` : money(row.discount_value)}</td><td>{money(row.minimum_order_amount)}</td><td><span className={statusTone(row.is_active ? 'active' : 'inactive')}>{row.is_active ? 'Active' : 'Inactive'}</span></td><td>{date(row.ends_at)}</td><td className="data-actions"><button onClick={() => openModal({ kind: 'coupon', id: row.id, row })}>Edit</button><button className="danger-action" onClick={() => setDeleteTarget({ kind: 'coupon', row })}>Delete</button></td></tr>);
    if (resource === 'reviews') return rows.map((row) => <tr key={row.id}><td>#{row.id}</td><td>{row.product_id}</td><td>{row.user_id}</td><td>{row.rating}/5</td><td><strong>{row.title || 'Review'}</strong><small className="data-subtext">{row.body || ''}</small></td><td><span className={statusTone(row.status)}>{row.status}</span></td><td className="data-actions">{row.status !== 'approved' && <button onClick={async () => { try { await reviewsAPI.moderate(row.id, 'approved'); toast.success('Review approved'); load(); } catch (e) { toast.error(e.response?.data?.detail || 'Moderation failed'); } }}>Approve</button>}{row.status !== 'rejected' && <button className="danger-action" onClick={async () => { try { await reviewsAPI.moderate(row.id, 'rejected'); toast.success('Review rejected'); load(); } catch (e) { toast.error(e.response?.data?.detail || 'Moderation failed'); } }}>Reject</button>}</td></tr>);
    if (resource === 'refunds') return rows.map((row) => <tr key={row.id}><td>#{row.id}</td><td>{row.order_id}</td><td>{row.payment_id ?? 'â€”'}</td><td>{money(row.amount)} {row.currency}</td><td><span className={statusTone(row.status)}>{row.status}</span></td><td>{row.reason || 'â€”'}</td><td>{date(row.created_at)}</td></tr>);
    if (resource === 'notifications') return rows.map((row) => <tr key={row.id}><td>#{row.id}</td><td><strong>{row.title}</strong><small className="data-subtext">{row.body || row.notification_type}</small></td><td>{row.user_id ?? 'All admins'}</td><td>{date(row.created_at)}</td><td><span className={statusTone(row.read_at ? 'read' : 'unread')}>{row.read_at ? 'Read' : 'Unread'}</span></td><td>{!row.read_at && <button className="table-action" onClick={async () => { try { await notificationsAPI.markRead(row.id); load(); } catch (e) { toast.error(e.response?.data?.detail || 'Could not mark notification read'); } }}>Mark read</button>}</td></tr>);
    if (resource === 'audit') return rows.map((row) => <tr key={row.id}><td>#{row.id}</td><td>{row.actor_user_id ?? 'System'}</td><td><strong>{row.action}</strong></td><td>{row.resource_type} {row.resource_id || ''}</td><td>{row.ip_address || 'â€”'}</td><td>{date(row.created_at)}</td></tr>);
    if (resource === 'roles') return rows.map((row) => <tr key={row.id}><td>#{row.id}</td><td><strong>{row.name}</strong></td><td>{row.description || 'â€”'}</td><td>{date(row.created_at)}</td><td><span className="data-status blue">Read only</span></td></tr>);
    return null;
  };

  const columns = {
    categories: ['ID', 'Category', 'Description', 'Status', 'Created', 'Actions'],
    payments: ['Transaction', 'Provider reference', 'Amount', 'Status', 'Created', 'Action'],
    inventory: ['Product', 'Name', 'Stock', 'Price', 'Variants', 'Action'],
    shipments: ['Shipment', 'Order', 'Carrier', 'Tracking', 'Status', 'Created', 'Actions'],
    coupons: ['Code', 'Type', 'Value', 'Minimum order', 'Status', 'Expires', 'Actions'],
    reviews: ['Review', 'Product', 'Customer', 'Rating', 'Content', 'Status', 'Moderation'],
    refunds: ['Refund', 'Order', 'Payment', 'Amount', 'Status', 'Reason', 'Created'],
    notifications: ['ID', 'Notification', 'Recipient', 'Created', 'Status', 'Action'],
    audit: ['ID', 'Actor', 'Action', 'Resource', 'IP', 'Created'],
    roles: ['ID', 'Role', 'Description', 'Created', 'Management'],
  }[resource];

  if (!definition) return null;
  const canCreate = ['categories', 'coupons', 'shipments'].includes(resource);
  const openCreate = () => openModal({ kind: resource === 'categories' ? 'category' : resource === 'coupons' ? 'coupon' : 'shipment' });

  return (
    <div className="data-page">
      <div className="page-heading"><div><p className="page-kicker">Store management</p><h1>{definition.title}</h1><p className="page-description">{definition.description}</p></div><div className="page-actions"><button className="button-secondary" type="button" onClick={load} disabled={loading}><ArrowPathIcon />Refresh</button>{canCreate && <button className="button-primary" type="button" onClick={openCreate}><PlusIcon />{resource === 'categories' ? 'Add category' : resource === 'coupons' ? 'Add coupon' : 'Create shipment'}</button>}</div></div>
      <div className="data-toolbar"><label className="data-search"><MagnifyingGlassIcon /><input value={search} onChange={(event) => { setPage(0); setSearch(event.target.value); }} placeholder={`Search ${definition.title.toLowerCase()}â€¦`} /></label>{resource === 'inventory' && <label className="data-toggle"><input type="checkbox" checked={lowStock} onChange={(event) => { setPage(0); setLowStock(event.target.checked); }} /> Low stock only</label>}<span className="data-result-count">{loading ? 'Loadingâ€¦' : `${rows.length} records on this page`}</span></div>
      {error && <div className="data-error" role="alert">{error}<button onClick={load}>Retry</button></div>}
      <section className="data-table-card"><div className="data-table-scroll"><table className="data-table"><thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{loading ? <tr><td colSpan={columns.length} className="data-empty">Loading recordsâ€¦</td></tr> : rows.length ? renderRows() : <tr><td colSpan={columns.length} className="data-empty">No records found in the database.</td></tr>}</tbody></table></div><div className="data-pagination"><span>Page {page + 1}</span><div><button type="button" disabled={!page || loading} onClick={() => setPage((value) => value - 1)} aria-label="Previous page"><ChevronLeftIcon /></button><button type="button" disabled={rows.length < PAGE_SIZE || loading} onClick={() => setPage((value) => value + 1)} aria-label="Next page"><ChevronRightIcon /></button></div></div></section>

      {modal?.kind === 'category' && <Modal title={modal.id ? 'Edit category' : 'Add category'} onClose={closeModal} dirty={modalDirty} busy={saving}><form className="data-form" onChange={() => setModalDirty(true)} onSubmit={submitForm}><label>Name <em>*</em><input name="name" required maxLength="120" defaultValue={modal.row?.name || ''} /></label><label>Slug <em>*</em><input name="slug" required maxLength="140" defaultValue={modal.row?.slug || ''} /></label><label>Parent category<select name="parent_id" defaultValue={modal.row?.parent_id || ''}><option value="">No parent</option>{categoryOptions.filter((category) => category.id !== modal.id).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>Description<textarea name="description" rows="3" defaultValue={modal.row?.description || ''} /></label><label className="checkbox-field"><input type="checkbox" name="is_active" defaultChecked={modal.row?.is_active ?? true} /> Active</label><div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={cancelModal} disabled={saving}>Cancel</button><button className="button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save category'}</button></div></form></Modal>}
      {modal?.kind === 'coupon' && <Modal title={modal.id ? 'Edit coupon' : 'Add coupon'} onClose={closeModal} dirty={modalDirty} busy={saving}><form className="data-form" onChange={() => setModalDirty(true)} onSubmit={submitForm}><label>Code <em>*</em><input name="code" required maxLength="80" defaultValue={modal.row?.code || ''} /></label><label>Description<input name="description" maxLength="255" defaultValue={modal.row?.description || ''} /></label><label>Discount type<select name="discount_type" defaultValue={modal.row?.discount_type || 'percent'}><option value="percent">Percent</option><option value="fixed">Fixed amount</option></select></label><label>Discount value <em>*</em><input name="discount_value" type="number" min="0.01" step="0.01" required defaultValue={modal.row?.discount_value || ''} /></label><label>Minimum order<input name="minimum_order_amount" type="number" min="0" step="0.01" defaultValue={modal.row?.minimum_order_amount || 0} /></label><label>Max uses<input name="max_uses" type="number" min="0" defaultValue={modal.row?.max_uses ?? ''} /></label><label>Per-user limit<input name="per_user_limit" type="number" min="1" defaultValue={modal.row?.per_user_limit ?? ''} /></label><label>Starts<input name="starts_at" type="datetime-local" defaultValue={modal.row?.starts_at ? new Date(modal.row.starts_at).toISOString().slice(0,16) : ''} /></label><label>Ends<input name="ends_at" type="datetime-local" defaultValue={modal.row?.ends_at ? new Date(modal.row.ends_at).toISOString().slice(0,16) : ''} /></label><label className="checkbox-field"><input type="checkbox" name="is_active" defaultChecked={modal.row?.is_active ?? true} /> Active</label><div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={cancelModal} disabled={saving}>Cancel</button><button className="button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save coupon'}</button></div></form></Modal>}
      {modal?.kind === 'inventory' && <Modal title={`Adjust stock · ${modal.row?.name || ''}`} onClose={closeModal} dirty={modalDirty} busy={saving}><form className="data-form" onChange={() => setModalDirty(true)} onSubmit={submitForm}><label>Product or variant <em>*</em><select name="target" required defaultValue={`product:${modal.row?.product_id}`}><option value={`product:${modal.row?.product_id}`}>{modal.row?.name} · product stock ({modal.row?.stock_quantity})</option>{(modal.row?.variants || []).map((variant) => <option key={variant.id} value={`variant:${variant.id}`}>{modal.row?.name} · {variant.sku || [variant.color, variant.size].filter(Boolean).join(' / ') || `Variant ${variant.id}`} ({variant.stock_quantity})</option>)}</select></label><label>Stock change <em>*</em><input name="quantity_change" type="number" step="1" required placeholder="Positive to add, negative to remove" /></label><label>Reason<select name="reason"><option value="stock_in">Stock in</option><option value="stock_out">Stock out</option><option value="correction">Correction</option><option value="return">Return</option><option value="damage">Damage</option></select></label><label>Note<input name="note" maxLength="500" /></label><div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={cancelModal} disabled={saving}>Cancel</button><button className="button-primary" disabled={saving}>{saving ? 'Saving…' : 'Record adjustment'}</button></div></form></Modal>}
      {modal?.kind === 'shipment' && <Modal title={modal.id ? 'Edit shipment' : 'Create shipment'} onClose={closeModal} dirty={modalDirty} busy={saving}><form className="data-form" onChange={() => setModalDirty(true)} onSubmit={submitForm}>{modal.id ? <><label>Order<select disabled><option>{modal.row?.order?.transaction_id || `Order #${modal.row?.order_id}`}</option></select></label><label>Carrier<input name="carrier" maxLength="120" defaultValue={modal.row?.carrier || ''} /></label><label>Tracking number<input name="tracking_number" maxLength="255" defaultValue={modal.row?.tracking_number || ''} /></label><label>Status<select name="status" defaultValue={modal.row?.status || 'pending'}>{['pending','packed','shipped','in_transit','delivered','failed','cancelled'].map((value) => <option key={value} value={value}>{value.replace('_', ' ')}</option>)}</select></label></> : <><label>Order <em>*</em><select name="order_id" required defaultValue=""><option value="" disabled>Choose an order…</option>{orderOptions.map((order) => <option key={order.id} value={order.id}>{order.transaction_id || `Order #${order.id}`} · {order.customer_name || order.customer_email || 'Customer'}</option>)}</select></label><label>Carrier<input name="carrier" maxLength="120" /></label><label>Tracking number<input name="tracking_number" maxLength="255" /></label></>}<div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={cancelModal} disabled={saving}>Cancel</button><button className="button-primary" disabled={saving}>{saving ? 'Saving…' : modal.id ? 'Save shipment' : 'Create shipment'}</button></div></form></Modal>}
      {deleteTarget && <Modal title={`Delete ${deleteTarget.kind}?`} onClose={() => setDeleteTarget(null)}><p className="delete-confirm-copy">Delete <strong>{deleteTarget.kind === 'category' ? deleteTarget.row.name : deleteTarget.row.code}</strong>? This action cannot be undone.</p><div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button><button type="button" className="button-danger" onClick={removeRecord}>Delete {deleteTarget.kind}</button></div></Modal>}
    </div>
  );
};

export default AdminDataPage;


