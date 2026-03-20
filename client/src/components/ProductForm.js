import React, { useState, useEffect } from 'react';
import { createProduct, updateProduct } from '../utils/api';

const CATEGORIES = [
  'PPE', 'Composites', 'Cements', 'Anesthetics', 'Instruments',
  'Impression', 'Whitening', 'Infection Control', 'Radiography', 'Other',
];

const EMPTY = {
  name: '', sku: '', category: 'Other', description: '', supplier: '',
  price: '', quantity: '', lowStockThreshold: '10', expiryDate: '',
  batchNumber: '', serialNumber: '', storageLocation: '',
};

export default function ProductForm({ product, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [productImg, setProductImg] = useState(null);
  const [locationImg, setLocationImg] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name || '',
        sku: product.sku || '',
        category: product.category || 'Other',
        description: product.description || '',
        supplier: product.supplier || '',
        price: product.price ?? '',
        quantity: product.quantity ?? '',
        lowStockThreshold: product.lowStockThreshold ?? '10',
        expiryDate: product.expiryDate
          ? new Date(product.expiryDate).toISOString().split('T')[0]
          : '',
        batchNumber: product.batchNumber || '',
        serialNumber: product.serialNumber || '',
        storageLocation: product.storageLocation || '',
      });
    }
  }, [product]);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) {
      setError('Product name and SKU are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (productImg) fd.append('productImage', productImg);
      if (locationImg) fd.append('locationImage', locationImg);

      if (product?._id) {
        await updateProduct(product._id, fd);
      } else {
        await createProduct(fd);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.backdrop} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h2 style={styles.h2}>{product ? 'Edit product' : 'Add product'}</h2>
          <button style={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div style={styles.grid}>
            <Field label="Product name *"><input name="name" value={form.name} onChange={handleChange} placeholder="e.g. Nitrile Gloves M" style={styles.input} /></Field>
            <Field label="SKU *"><input name="sku" value={form.sku} onChange={handleChange} placeholder="e.g. GL-M-100" style={styles.input} /></Field>
            <Field label="Category">
              <select name="category" value={form.category} onChange={handleChange} style={styles.input}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Supplier"><input name="supplier" value={form.supplier} onChange={handleChange} placeholder="e.g. Patterson Dental" style={styles.input} /></Field>
            <Field label="Price ($)"><input type="number" name="price" value={form.price} onChange={handleChange} placeholder="0.00" step="0.01" min="0" style={styles.input} /></Field>
            <Field label="Quantity"><input type="number" name="quantity" value={form.quantity} onChange={handleChange} placeholder="0" min="0" style={styles.input} /></Field>
            <Field label="Low stock threshold"><input type="number" name="lowStockThreshold" value={form.lowStockThreshold} onChange={handleChange} placeholder="10" min="0" style={styles.input} /></Field>
            <Field label="Expiry date"><input type="date" name="expiryDate" value={form.expiryDate} onChange={handleChange} style={styles.input} /></Field>
            <Field label="Batch number"><input name="batchNumber" value={form.batchNumber} onChange={handleChange} placeholder="BTH-2024-001" style={styles.input} /></Field>
            <Field label="Serial number"><input name="serialNumber" value={form.serialNumber} onChange={handleChange} placeholder="Optional" style={styles.input} /></Field>
            <Field label="Storage location"><input name="storageLocation" value={form.storageLocation} onChange={handleChange} placeholder="Cabinet B, Shelf 2" style={styles.input} /></Field>
            <div />
            <Field label="Description" full>
              <textarea name="description" value={form.description} onChange={handleChange} placeholder="Product details, usage notes…" rows={3} style={{ ...styles.input, resize: 'vertical' }} />
            </Field>
            <Field label="Product photo" full>
              <input type="file" accept="image/*" onChange={(e) => setProductImg(e.target.files[0])} style={styles.input} />
              {product?.productImage && <img src={`http://localhost:5000${product.productImage}`} alt="current" style={{ height: 48, marginTop: 6, borderRadius: 6 }} />}
            </Field>
            <Field label="Location / shelf photo" full>
              <input type="file" accept="image/*" onChange={(e) => setLocationImg(e.target.files[0])} style={styles.input} />
              {product?.locationImage && <img src={`http://localhost:5000${product.locationImage}`} alt="location" style={{ height: 48, marginTop: 6, borderRadius: 6 }} />}
            </Field>
          </div>

          <div style={styles.footer}>
            <button type="button" style={styles.btnOutline} onClick={onClose}>Cancel</button>
            <button type="submit" style={styles.btnPrimary} disabled={saving}>
              {saving ? 'Saving…' : product ? 'Save changes' : 'Add product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children, full }) {
  return (
    <div style={{ gridColumn: full ? '1 / -1' : undefined, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label style={{ fontSize: 12, color: '#6b7280', fontWeight: 500 }}>{label}</label>
      {children}
    </div>
  );
}

const styles = {
  backdrop: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 },
  modal: { background: 'white', borderRadius: 14, padding: 24, width: '100%', maxWidth: 600, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  h2: { fontSize: 16, fontWeight: 600, margin: 0 },
  closeBtn: { background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: '#9ca3af' },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
  input: { padding: '8px 10px', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 13, width: '100%', fontFamily: 'inherit' },
  errorBox: { background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '10px 14px', borderRadius: 8, marginBottom: 14, fontSize: 13 },
  footer: { display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20, paddingTop: 16, borderTop: '1px solid #f3f4f6' },
  btnPrimary: { padding: '9px 18px', background: '#0d9e7e', color: 'white', border: 'none', borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: 'pointer' },
  btnOutline: { padding: '9px 18px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 13, cursor: 'pointer' },
};
