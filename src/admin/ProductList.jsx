import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function ProductList() {
  const [items, setItems] = useState([]);
  const load = () => api.get('/products?includeInactive=true&limit=100').then((r) => setItems(r.data.items));
  useEffect(() => { load(); }, []);

  const remove = async (id) => {
    if (!confirm('Delete product?')) return;
    await api.delete(`/products/${id}`);
    load();
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <h1>Products</h1>
        <Link to="/admin/products/new" className="btn-primary">Add product</Link>
      </div>
      <table className="admin-table">
        <thead><tr><th>Name</th><th>Category</th><th>MOQ</th><th>Active</th><th></th></tr></thead>
        <tbody>
          {items.map((p) => (
            <tr key={p._id}>
              <td>{p.name}</td>
              <td>{p.category?.name}</td>
              <td>{p.moq}</td>
              <td>{p.isActive ? 'Yes' : 'No'}</td>
              <td>
                <Link to={`/admin/products/${p._id}/edit`}>Edit</Link>
                <button onClick={() => remove(p._id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}