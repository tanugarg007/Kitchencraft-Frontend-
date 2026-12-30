import { useEffect, useState } from 'react';
import api from '../services/api';

export default function AdminReviews() {
  const [items, setItems] = useState([]);
  const load = () => api.get('/reviews').then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);
  const remove = async (id) => {
    if (!confirm('Delete review?')) return;
    await api.delete(`/reviews/${id}`);
    load();
  };
  return (
    <div className="admin-page">
      <h1>Reviews</h1>
      <ul className="admin-list">
        {items.map((r) => (
          <li key={r._id}>
            <div>
              <strong>{r.name}</strong> on {r.product?.name} — {r.rating}/5
              <p>{r.comment}</p>
            </div>
            <button onClick={() => remove(r._id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}