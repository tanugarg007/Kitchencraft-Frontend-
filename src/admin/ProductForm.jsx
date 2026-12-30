import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    name: '', shortDescription: '', category: '', subcategory: '', moq: 1,
    price: '', priceRange: '', isFeatured: false, isActive: true,
  });
  const [specs, setSpecs] = useState([{ label: '', value: '' }]);
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data));
    if (isEdit) {
      api.get(`/products/id/${id}`).then((r) => {
        const p = r.data;
        setForm({
          name: p.name || '',
          shortDescription: p.shortDescription || '',
          category: p.category?._id || p.category || '',
          subcategory: p.subcategory || '',
          moq: p.moq || 1,
          price: p.price ?? '',
          priceRange: p.priceRange || '',
          isFeatured: !!p.isFeatured,
          isActive: p.isActive !== false,
        });
        setSpecs(p.specs?.length ? p.specs : [{ label: '', value: '' }]);
      });
    }
  }, [id, isEdit]);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
    fd.append('specs', JSON.stringify(specs.filter((s) => s.label && s.value)));
    files.forEach((f) => fd.append('images', f));
    try {
      if (isEdit) await api.put(`/products/${id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      else await api.post('/products', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      navigate('/admin/products');
    } catch (err) {
      alert(err?.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <h1>{isEdit ? 'Edit product' : 'Add product'}</h1>
      <form className="admin-form" onSubmit={submit}>
        <label>Name<input value={form.name} onChange={(e) => update('name', e.target.value)} required /></label>
        <label>Short description<textarea value={form.shortDescription} onChange={(e) => update('shortDescription', e.target.value)} required /></label>
        <label>Category
          <select value={form.category} onChange={(e) => update('category', e.target.value)} required>
            <option value="">Select</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </label>
        <label>Subcategory<input value={form.subcategory} onChange={(e) => update('subcategory', e.target.value)} /></label>
        <label>MOQ<input type="number" value={form.moq} onChange={(e) => update('moq', e.target.value)} min="1" /></label>
        <label>Price (optional)<input type="number" value={form.price} onChange={(e) => update('price', e.target.value)} /></label>
        <label>Price range<input value={form.priceRange} onChange={(e) => update('priceRange', e.target.value)} placeholder="e.g. ₹1,000 - ₹1,200" /></label>
        <label className="checkbox"><input type="checkbox" checked={form.isFeatured} onChange={(e) => update('isFeatured', e.target.checked)} /> Featured</label>
        <label className="checkbox"><input type="checkbox" checked={form.isActive} onChange={(e) => update('isActive', e.target.checked)} /> Active</label>
        <div className="specs-editor">
          <h3>Specs</h3>
          {specs.map((s, i) => (
            <div key={i} className="spec-row">
              <input placeholder="Label" value={s.label} onChange={(e) => { const n = [...specs]; n[i].label = e.target.value; setSpecs(n); }} />
              <input placeholder="Value" value={s.value} onChange={(e) => { const n = [...specs]; n[i].value = e.target.value; setSpecs(n); }} />
              <button type="button" onClick={() => setSpecs(specs.filter((_, j) => j !== i))}>x</button>
            </div>
          ))}
          <button type="button" onClick={() => setSpecs([...specs, { label: '', value: '' }])}>Add spec</button>
        </div>
        <label>Images<input type="file" multiple accept="image/*" onChange={(e) => setFiles(Array.from(e.target.files))} /></label>
        <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
      </form>
    </div>
  );
}