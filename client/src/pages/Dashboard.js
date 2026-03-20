import React, { useState, useCallback } from 'react';
import { useProducts } from '../hooks/useProducts';
import ProductForm from '../components/ProductForm';
import { deleteProduct, exportCSV } from '../utils/api';

const TEAL = '#0d9e7e';
const RED = '#e24b4a';
const AMBER = '#ba7517';

export default function Dashboard() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState(null);

  const { products, stats, loading, error, refetch } = useProducts({
    search, category, stockStatus,
  });

  const handleDelete = useCallback(async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    await deleteProduct(id);
    refetch();
  }, [refetch]);

  const handleExport = async () => {
    const { data } = await exportCSV();
    const url = URL.createObjectURL(new Blob([data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `TSI_Inventory_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lowStockItems = products.filter(
    (p) => p.quantity === 0 || p.quantity <= p.lowStockThreshold
  );

  return (
    <div style={s.page}>
      {/* Top bar */}
      <div style={s.topbar}>
        <div style={s.logo}>
          <div style={s.logoIcon}>🦷</div>
          <div>
            <div style={s.logoText}>TSI Inventory</div>
            <div style={s.logoSub}>The Smile Institute</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button style={s.btnOutline} onClick={handleExport}>↓ Export CSV</button>
          <button style={s.btnPrimary} onClick={() => { setEditProduct(null); setShowForm(true); }}>+ Add product</button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div style={s.statsRow}>
          {[
            { label: 'Total products', value: stats.totalProducts },
            { label: 'Inventory value', value: `$${Number(stats.totalValue).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: TEAL },
            { label: 'Low stock', value: stats.lowStockCount, color: stats.lowStockCount > 0 ? AMBER : undefined },
            { label: 'Out of stock', value: stats.outOfStockCount, color: stats.outOfStockCount > 0 ? RED : undefined },
          ].map((s2) => (
            <div key={s2.label} style={s.statCard}>
              <div style={s.statLabel}>{s2.label}</div>
              <div style={{ ...s.statVal, color: s2.color || 'inherit' }}>{s2.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Alert banner */}
      {lowStockItems.length > 0 && (
        <div style={s.alertBanner}>
          <span>⚠️</span>
          <span>
            <strong>{lowStockItems.length} item{lowStockItems.length > 1 ? 's' : ''} need attention: </strong>
            {lowStockItems.map((p) => `${p.name} (${p.quantity === 0 ? 'out' : p.quantity + ' left'})`).join(', ')}
          </span>
        </div>
      )}

      {/* Toolbar */}
      <div style={s.toolbar}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <input style={{ ...s.input, paddingLeft: 34 }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, SKU, supplier…" />
          <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }}>🔍</span>
        </div>
        <select style={s.input} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {stats?.categories?.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select style={s.input} value={stockStatus} onChange={(e) => setStockStatus(e.target.value)}>
          <option value="">All stock</option>
          <option value="in_stock">In stock</option>
          <option value="low_stock">Low stock</option>
          <option value="out_of_stock">Out of stock</option>
        </select>
      </div>

      {/* Table */}
      <div style={{ padding: '0 20px 20px', overflowX: 'auto' }}>
        {error && <div style={{ color: RED, marginBottom: 12 }}>Error: {error}</div>}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#9ca3af' }}>Loading inventory…</div>
        ) : (
          <table style={s.table}>
            <thead>
              <tr>
                {['Product', 'SKU', 'Category', 'Price', 'Stock', 'Expiry', 'Location', 'Supplier', 'Actions'].map((h) => (
                  <th key={h} style={s.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr><td colSpan="9" style={{ textAlign: 'center', padding: 40, color: '#9ca3af' }}>No products found.</td></tr>
              ) : products.map((p) => {
                const st = p.stockStatus;
                const stColor = st === 'out_of_stock' ? RED : st === 'low_stock' ? AMBER : TEAL;
                const stLabel = st === 'out_of_stock' ? 'Out of stock' : st === 'low_stock' ? 'Low stock' : 'In stock';
                const exp = p.expiryDate ? new Date(p.expiryDate) : null;
                const expWarn = exp && exp < new Date(Date.now() + 60 * 24 * 3600 * 1000);
                return (
                  <tr key={p._id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={s.td}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {p.productImage
                          ? <img src={`http://localhost:5000${p.productImage}`} alt="" style={{ width: 36, height: 36, borderRadius: 6, objectFit: 'cover' }} />
                          : <div style={{ width: 36, height: 36, borderRadius: 6, background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>📦</div>
                        }
                        <div>
                          <div style={{ fontWeight: 500, fontSize: 13 }}>{p.name}</div>
                          <div style={{ fontSize: 11, color: '#9ca3af' }}>{p.description?.substring(0, 40)}{p.description?.length > 40 ? '…' : ''}</div>
                        </div>
                      </div>
                    </td>
                    <td style={s.td}><code style={{ fontSize: 11, background: '#f3f4f6', padding: '2px 6px', borderRadius: 4 }}>{p.sku}</code></td>
                    <td style={s.td}><span style={s.badge}>{p.category}</span></td>
                    <td style={s.td}>${Number(p.price).toFixed(2)}</td>
                    <td style={s.td}>
                      <span style={{ ...s.badge, background: stColor + '22', color: stColor }}>{stLabel}</span>
                      <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{p.quantity} units</div>
                    </td>
                    <td style={{ ...s.td, color: expWarn ? RED : 'inherit', fontSize: 12 }}>
                      {p.expiryDate ? new Date(p.expiryDate).toLocaleDateString() : '—'}
                      {expWarn && ' ⚠'}<br />
                      {p.batchNumber && <span style={{ color: '#9ca3af', fontSize: 11 }}>{p.batchNumber}</span>}
                    </td>
                    <td style={{ ...s.td, fontSize: 12 }}>{p.storageLocation || '—'}</td>
                    <td style={{ ...s.td, fontSize: 12 }}>{p.supplier || '—'}</td>
                    <td style={s.td}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button style={s.btnSm} onClick={() => { setEditProduct(p); setShowForm(true); }}>Edit</button>
                        <button style={{ ...s.btnSm, color: RED, borderColor: '#fecaca' }} onClick={() => handleDelete(p._id, p.name)}>Del</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal */}
      {showForm && (
        <ProductForm
          product={editProduct}
          onClose={() => setShowForm(false)}
          onSaved={refetch}
        />
      )}
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: '#f9fafb', fontFamily: 'system-ui, sans-serif', color: '#111827' },
  topbar: { background: 'white', borderBottom: '1px solid #f3f4f6', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 },
  logo: { display: 'flex', alignItems: 'center', gap: 10 },
  logoIcon: { width: 38, height: 38, background: TEAL, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 },
  logoText: { fontWeight: 600, fontSize: 15 },
  logoSub: { fontSize: 11, color: '#9ca3af' },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, padding: 16 },
  statCard: { background: 'white', border: '1px solid #f3f4f6', borderRadius: 10, padding: '14px 16px' },
  statLabel: { fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 },
  statVal: { fontSize: 22, fontWeight: 600 },
  alertBanner: { margin: '0 16px 12px', background: '#fef9c3', border: '1px solid #fde68a', borderRadius: 8, padding: '10px 14px', display: 'flex', gap: 10, fontSize: 13, color: '#713f12' },
  toolbar: { display: 'flex', gap: 10, padding: '0 16px 12px', flexWrap: 'wrap', alignItems: 'center' },
  input: { padding: '8px 10px', border: '1px solid #e5e7eb', borderRadius: 8, background: 'white', fontSize: 13, fontFamily: 'inherit' },
  table: { width: '100%', borderCollapse: 'collapse', background: 'white', borderRadius: 10, overflow: 'hidden', border: '1px solid #f3f4f6', fontSize: 13 },
  th: { textAlign: 'left', padding: '10px 14px', fontWeight: 500, fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em', background: '#f9fafb', borderBottom: '1px solid #f3f4f6' },
  td: { padding: '10px 14px', verticalAlign: 'middle' },
  badge: { display: 'inline-block', padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 500, background: '#f3f4f6', color: '#374151' },
  btnPrimary: { padding: '8px 16px', background: TEAL, color: 'white', border: 'none', borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: 'pointer' },
  btnOutline: { padding: '8px 14px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 13, cursor: 'pointer' },
  btnSm: { padding: '5px 10px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 12, cursor: 'pointer' },
};
