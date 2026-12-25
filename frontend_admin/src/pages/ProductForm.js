import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { categoriesAPI, productsAPI, resolveMediaUrl } from '../services/api';
import Modal from '../components/Modal';

const emptyProduct = {
  name: '', description: '', regular_price: '', discount_percent: 0, category: '',
  colors: [], sizes: [], image_url: '', stock_quantity: 0,
};

const ProductForm = ({ productId, onClose, onSaved }) => {
  const isEditing = Boolean(productId && productId !== 'new');
  const [initial, setInitial] = useState(emptyProduct);
  const [form, setForm] = useState(emptyProduct);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    categoriesAPI.list({ is_active: true, limit: 200 }).then((result) => setCategories(result.data || [])).catch(() => setCategories([]));
    if (!isEditing) return;
    productsAPI.getById(productId, true).then(({ data }) => {
      const value = {
        name: data.name || '', description: data.description || '', regular_price: data.regular_price ?? '',
        discount_percent: data.discount_percent ?? 0, category: data.category || '',
        colors: Array.isArray(data.colors) ? data.colors : [], sizes: Array.isArray(data.sizes) ? data.sizes : [],
        image_url: data.image_url || '', stock_quantity: data.stock_quantity ?? 0,
      };
      setForm(value);
      setInitial(value);
    }).catch((requestError) => {
      console.error('Could not load product for edit', { status: requestError.response?.status, code: requestError.code });
      setError('Product details could not be loaded. Close this dialog and retry.');
    }).finally(() => setLoading(false));
  }, [isEditing, productId]);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);
  const requestClose = () => { if (!saving && (!dirty || window.confirm('Discard your unsaved changes?'))) onClose(); };
  const setValue = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Choose an image file.'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('Image must be 5 MB or smaller.'); return; }
    setUploadingImage(true);
    setError('');
    try {
      const { data } = await productsAPI.uploadImage(file);
      setForm((current) => ({ ...current, image_url: data.image_url }));
      toast.success('Image uploaded');
    } catch (requestError) {
      console.error('Could not upload product image', { status: requestError.response?.status, code: requestError.code });
      setError(requestError.response?.data?.detail || 'Image upload failed. Choose another image and retry.');
    } finally {
      setUploadingImage(false);
      event.target.value = '';
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    const payload = {
      ...form,
      regular_price: Number(form.regular_price),
      discount_percent: Number(form.discount_percent || 0),
      stock_quantity: Number(form.stock_quantity || 0),
      colors: form.colors,
      sizes: form.sizes,
    };
    setSaving(true);
    setError('');
    try {
      if (isEditing) await productsAPI.update(productId, payload);
      else await productsAPI.create(payload);
      toast.success(isEditing ? 'Product updated successfully' : 'Product created successfully');
      await onSaved();
    } catch (requestError) {
      console.error('Could not save product', { status: requestError.response?.status, code: requestError.code });
      const detail = requestError.response?.data?.detail;
      const validationMessage = Array.isArray(detail)
        ? detail.map((item) => `${Array.isArray(item.loc) ? item.loc.slice(-1)[0] : 'Field'}: ${item.msg}`).join(' ')
        : '';
      const safeDetail = typeof detail === 'string' && !/sqlalchemy|traceback|\.py\b/i.test(detail) ? detail : '';
      const message = safeDetail || validationMessage || (requestError.response?.status === 403
        ? 'Your account does not have permission to create products.'
        : requestError.response?.status === 401
          ? 'Your admin session has expired. Sign in again and retry.'
          : 'Product could not be saved. Check the fields and try again.');
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const updateList = (name, raw) => setForm((current) => ({ ...current, [name]: raw.split(',').map((item) => item.trim()).filter(Boolean) }));
  const finalPrice = Math.max(0, Number(form.regular_price || 0) * (1 - Number(form.discount_percent || 0) / 100));

  return (
    <Modal title={isEditing ? `Edit product${form.name ? ` · ${form.name}` : ''}` : 'Add product'} onClose={onClose} dirty={dirty} busy={saving || uploadingImage} size="large">
      {loading ? <div className="modal-loading"><span className="spinner" />Loading product…</div> : (
        <form className="modal-form" onSubmit={submit}>
          {error && <div className="modal-form-error" role="alert">{error}</div>}
          <div className="modal-form-grid">
            <label className="modal-field modal-field-full">Product name <em>*</em><input name="name" required maxLength="255" value={form.name} onChange={setValue} autoFocus /></label>
            <label className="modal-field modal-field-full">Description<textarea name="description" rows="3" value={form.description} onChange={setValue} /></label>
            <label className="modal-field">Category <em>*</em><select name="category" required value={form.category} onChange={setValue}><option value="">Choose category…</option>{form.category && !categories.some((category) => category.name === form.category) && <option value={form.category}>{form.category}</option>}{categories.map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}</select></label>
            <label className="modal-field">Stock quantity <em>*</em><input name="stock_quantity" type="number" min="0" step="1" required value={form.stock_quantity} onChange={setValue} /></label>
            <label className="modal-field">Regular price (USD) <em>*</em><input name="regular_price" type="number" min="0.01" step="0.01" required value={form.regular_price} onChange={setValue} /></label>
            <label className="modal-field">Discount (%)<input name="discount_percent" type="number" min="0" max="100" step="1" value={form.discount_percent} onChange={setValue} /></label>
            <div className="modal-price-preview modal-field-full">Final price preview <strong>${finalPrice.toFixed(2)}</strong></div>
            <div className="modal-field modal-field-full"><label htmlFor="product-image-upload">Product image{!isEditing && <em> *</em>}</label><input id="product-image-upload" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={uploadImage} disabled={uploadingImage} required={!isEditing && !form.image_url} />{uploadingImage && <small>Uploading image…</small>}{form.image_url && <div className="product-image-preview"><img src={resolveMediaUrl(form.image_url)} alt="Product preview" /><span>Image uploaded</span><button type="button" className="button-secondary" onClick={() => setForm((current) => ({ ...current, image_url: '' }))} disabled={saving || uploadingImage}>Remove</button></div>}<small>JPEG, PNG, WebP, or GIF · up to 5 MB</small></div>
            <label className="modal-field">Colors <small>Separate values with commas</small><input value={form.colors.join(', ')} onChange={(event) => updateList('colors', event.target.value)} /></label>
            <label className="modal-field">Sizes <small>Separate values with commas</small><input value={form.sizes.join(', ')} onChange={(event) => updateList('sizes', event.target.value)} /></label>
          </div>
          {isEditing && <Link to={`/products/${productId}/assets`} className="modal-related-link">Manage product images and variants →</Link>}
          <div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={requestClose} disabled={saving || uploadingImage}>Cancel</button><button type="submit" className="button-primary" disabled={saving || uploadingImage || loading}>{uploadingImage ? 'Uploading image…' : saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create product'}</button></div>
        </form>
      )}
    </Modal>
  );
};

export default ProductForm;
