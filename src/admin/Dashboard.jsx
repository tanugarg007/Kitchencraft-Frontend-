import { useEffect, useState } from 'react';
import api from '../services/api';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    api.get('/admin/stats').then((r) => setStats(r.data)).catch(() => {});
  }, []);
  return (
    <div className="admin-page">
      <h1>Dashboard</h1>
      {stats ? (
        <div className="admin-stats">
          <div><span>Products</span><strong>{stats.products}</strong></div>
          <div><span>Categories</span><strong>{stats.categories}</strong></div>
          <div><span>Featured</span><strong>{stats.featured}</strong></div>
          <div><span>Reviews</span><strong>{stats.reviews}</strong></div>
        </div>
      ) : <p>Loading...</p>}
    </div>
  );
}