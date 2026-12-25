import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeftIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { productImagesAPI, productsAPI, resolveMediaUrl, variantsAPI } from '../services/api';
import Modal from '../components/Modal';

const ProductAssetsPage = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [images, setImages] = useState([]);
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [modal, setModal] = useState(null);
  const [modalDirty, setModalDirty] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const openModal = (next) => { setModalDirty(false); setModal(next); };
  const closeModal = () => { setModal(null); setModalDirty(false); };
  const cancelModal = () => { if (!saving && (!modalDirty || window.confirm('Discard your unsaved changes?'))) closeModal(); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [productRes, imagesRes, variantsRes] = await Promise.all([
        productsAPI.getById(id), productImagesAPI.list(id), variantsAPI.list(id),
      ]);
      setProduct(productRes.data);
      setImages(imagesRes.data || []);
      setVariants(variantsRes.data || []);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Could not load product assets');
    } finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const addImage = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const data = Object.fromEntries(form.entries());
    data.image_url = newImageUrl;
    data.sort_order = Number(data.sort_order || 0);
    data.is_primary = form.has('is_primary');
    setSaving(true);
    try { await productImagesAPI.create(id, data); toast.success('Image added'); setNewImageUrl(''); closeModal(); formElement.reset(); await load(); }
    catch (error) { toast.error(error.response?.data?.detail || 'Could not add image'); }
    finally { setSaving(false); }
  };

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Choose an image file'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be 5 MB or smaller'); return; }
    setUploadingImage(true);
    try {
      const { data } = await productsAPI.uploadImage(file);
      setNewImageUrl(data.image_url);
      setModalDirty(true);
      toast.success('Image uploaded');
    } catch (error) { toast.error(error.response?.data?.detail || 'Image upload failed'); }
    finally { setUploadingImage(false); event.target.value = ''; }
  };

  const addVariant = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const data = Object.fromEntries(form.entries());
    data.price_override = data.price_override ? Number(data.price_override) : null;
    data.stock_quantity = Number(data.stock_quantity || 0);
    data.is_active = form.has('is_active');
    setSaving(true);
    try { await variantsAPI.create(id, data); toast.success('Variant created'); closeModal(); formElement.reset(); await load(); }
    catch (error) { toast.error(error.response?.data?.detail || 'Could not create variant'); }
    finally { setSaving(false); }
  };

  const saveVariant = async (variant, event) => {
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await variantsAPI.update(variant.id, { stock_quantity: Number(form.get(`stock-${variant.id}`)), is_active: form.has(`active-${variant.id}`) });
      toast.success('Variant updated');
      closeModal();
      await load();
    } catch (error) { toast.error(error.response?.data?.detail || 'Could not update variant'); }
    finally { setSaving(false); }
  };

  const deleteImage = async (image) => {
    try { await productImagesAPI.remove(id, image.id); toast.success('Image removed'); setDeleteTarget(null); load(); }
    catch (error) { toast.error(error.response?.data?.detail || 'Could not remove image'); }
  };

  const deleteVariant = async (variant) => {
    try { await variantsAPI.remove(variant.id); toast.success('Variant removed'); setDeleteTarget(null); load(); }
    catch (error) { toast.error(error.response?.data?.detail || 'Could not remove variant'); }
  };

  if (loading && !product) return <div className="dashboard-loading"><span className="spinner" /><span>Loading product optionsâ€¦</span></div>;

  return <div className="data-page">
    <div className="page-heading"><div><p className="page-kicker">Product setup</p><h1>Images & variants</h1><p className="page-description">{product?.name || `Product #${id}`} Â· managed through the product API.</p></div><div className="page-actions"><Link to={`/products/${id}`} className="button-secondary"><ArrowLeftIcon />Back to product</Link></div></div>
    <div className="assets-grid">
      <section className="data-table-card"><div className="assets-section-heading"><div><h2>Product images</h2><p>Uploaded images stored for this product</p></div><button type="button" className="button-primary" onClick={() => { setNewImageUrl(''); openModal({ kind: 'image' }); }}><PlusIcon /> Add image</button></div><div className="asset-list">{images.length ? images.map((image) => <div className="asset-image-row" key={image.id}><img src={resolveMediaUrl(image.image_url)} alt={image.alt_text || ''} /><div><strong>{image.alt_text || image.image_url}</strong><small>{image.is_primary ? 'Primary image' : `Order ${image.sort_order}`}</small></div><button className="asset-delete" onClick={() => setDeleteTarget({ kind: 'image', row: image })} aria-label="Remove image"><TrashIcon /></button></div>) : <div className="data-empty">No additional images are stored for this product.</div>}</div></section>
      <section className="data-table-card"><div className="assets-section-heading"><div><h2>Variants</h2><p>SKU, size/color and variant-level stock</p></div><button type="button" className="button-primary" onClick={() => openModal({ kind: 'variant' })}><PlusIcon /> Add variant</button></div><div className="data-table-scroll"><table className="data-table"><thead><tr><th>SKU</th><th>Color</th><th>Size</th><th>Price</th><th>Stock</th><th>Active</th><th>Actions</th></tr></thead><tbody>{variants.length ? variants.map((variant) => <tr key={variant.id}><td><strong>{variant.sku}</strong></td><td>{variant.color || 'â€”'}</td><td>{variant.size || 'â€”'}</td><td>{variant.price_override ? `$${Number(variant.price_override).toFixed(2)}` : 'Default'}</td><td>{variant.stock_quantity}</td><td>{variant.is_active ? 'Active' : 'Inactive'}</td><td className="data-actions"><button onClick={() => openModal({ kind: 'variant-edit', row: variant })}>Edit</button><button className="danger-action" onClick={() => setDeleteTarget({ kind: 'variant', row: variant })}>Delete</button></td></tr>) : <tr><td className="data-empty" colSpan="7">No variants stored for this product.</td></tr>}</tbody></table></div></section>
    {modal?.kind === 'image' && <Modal title="Add product image" onClose={closeModal} dirty={modalDirty} busy={saving || uploadingImage}><form className="modal-form" onChange={() => setModalDirty(true)} onSubmit={addImage}><div className="modal-form-grid"><div className="modal-field modal-field-full"><label htmlFor="additional-product-image">Image file <em>*</em></label><input id="additional-product-image" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={uploadImage} disabled={uploadingImage} required={!newImageUrl} />{uploadingImage && <small>Uploading image…</small>}{newImageUrl && <div className="product-image-preview"><img src={resolveMediaUrl(newImageUrl)} alt="Upload preview" /><span>Image uploaded</span></div>}<small>JPEG, PNG, WebP, or GIF · up to 5 MB</small></div><label className="modal-field modal-field-full">Alt text<input name="alt_text" maxLength="255" /></label><label className="modal-field">Sort order<input name="sort_order" type="number" min="0" defaultValue="0" /></label><div className="modal-field"><span>Primary image</span><label className="settings-switch"><input name="is_primary" type="checkbox" /> Set as primary</label></div></div><div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={cancelModal} disabled={saving || uploadingImage}>Cancel</button><button className="button-primary" disabled={saving || uploadingImage || !newImageUrl}>{uploadingImage ? 'Uploading image…' : saving ? 'Saving…' : 'Add image'}</button></div></form></Modal>}
    {modal?.kind === 'variant' && <Modal title="Add product variant" onClose={closeModal} dirty={modalDirty} busy={saving}><form className="modal-form" onChange={() => setModalDirty(true)} onSubmit={addVariant}><div className="modal-form-grid"><label className="modal-field">SKU <em>*</em><input name="sku" required maxLength="100" /></label><label className="modal-field">Color<input name="color" maxLength="80" /></label><label className="modal-field">Size<input name="size" maxLength="80" /></label><label className="modal-field">Price override<input name="price_override" type="number" min="0.01" step="0.01" /></label><label className="modal-field">Stock quantity<input name="stock_quantity" type="number" min="0" defaultValue="0" /></label><div className="modal-field"><span>Active</span><label className="settings-switch"><input name="is_active" type="checkbox" defaultChecked /> Active</label></div></div><div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={cancelModal} disabled={saving}>Cancel</button><button className="button-primary" disabled={saving}>{saving ? 'Savingâ€¦' : 'Create variant'}</button></div></form></Modal>}
    {modal?.kind === 'variant-edit' && <Modal title={`Edit variant Â· ${modal.row.sku}`} onClose={closeModal} dirty={modalDirty} busy={saving}><form className="modal-form" onChange={() => setModalDirty(true)} onSubmit={(event) => { event.preventDefault(); saveVariant(modal.row, event); }}><div className="modal-form-grid"><label className="modal-field">SKU<input value={modal.row.sku} readOnly /></label><label className="modal-field">Stock quantity<input name={`stock-${modal.row.id}`} type="number" min="0" defaultValue={modal.row.stock_quantity} /></label><div className="modal-field modal-field-full"><span>Active</span><label className="settings-switch"><input name={`active-${modal.row.id}`} type="checkbox" defaultChecked={modal.row.is_active} /> Variant is available</label></div></div><div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={cancelModal}>Cancel</button><button type="submit" className="button-primary">Save changes</button></div></form></Modal>}
    {deleteTarget && <Modal title={`Delete ${deleteTarget.kind}?`} onClose={() => setDeleteTarget(null)}><p className="delete-confirm-copy">Delete <strong>{deleteTarget.kind === 'image' ? deleteTarget.row.alt_text || 'this image' : deleteTarget.row.sku}</strong>? This cannot be undone.</p><div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button><button type="button" className="button-danger" onClick={() => deleteTarget.kind === 'image' ? deleteImage(deleteTarget.row) : deleteVariant(deleteTarget.row)}>Delete</button></div></Modal>}
    </div>
  </div>;
};

export default ProductAssetsPage;

