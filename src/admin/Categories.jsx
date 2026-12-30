import { useEffect, useState } from 'react';
import api from '../services/api';

export default function Categories() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const load = () => api.get('/categories').then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    await api.post('/categories', { name, description });
    setName(''); setDescription('');
    load();
  };

  const remove = async (id) => {
    if (!confirm('Delete category?')) return;
    await api.delete(`/categories/${id}`);
    load();
  };

  return (
    <div className="admin-page">
      <h1>Categories</h1>
      <form className="admin-form-inline" onSubmit={create}>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <button type="submit">Add</button>
      </form>
      <ul className="admin-list">
        {items.map((c) => (
          <li key={c._id}>
            <span>{c.name} ({c.slug})</span>
            <button onClick={() => remove(c._id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}