import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import '../styles/products.css';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import { usePageTitle } from '../hooks/usePageTitle';

export default function Products() {
  usePageTitle('Catalog');
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'newest';

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data));
  }, []);

  useEffect(() => {
    setLoading(true);
    api.get('/products', { params: { q, category: category || undefined, sort, limit: 50 } })
      .then((r) => {
        setProducts(r.data.items);
        setTotal(r.data.total);
      })
      .finally(() => setLoading(false));
  }, [q, category, sort]);

  const update = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    setSearchParams(next);
  };

  return (
    <>
      <Helmet><title>Catalog | KitchenCraft Wholesale</title></Helmet>
      <section className="section">
        <div className="container">
          <div className="section-head page-head">
            <div>
              <span className="eyebrow">Catalog</span>
              <h1>Wholesale catalog</h1>
              <p>{total} products available</p>
            </div>
          </div>

          <div className="category-tabs">
            <button className={!category ? 'active' : ''} onClick={() => update('category', '')}>All</button>
            {categories.map((c) => (
              <button key={c._id} className={category === c.slug ? 'active' : ''} onClick={() => update('category', c.slug)}>
                {c.name}
              </button>
            ))}
          </div>

          <div className="filters">
            <input
              type="search"
              placeholder="Search products…"
              value={q}
              onChange={(e) => update('q', e.target.value)}
              className="input"
            />
            <select className="input" value={sort} onChange={(e) => update('sort', e.target.value)}>
              <option value="newest">Newest</option>
              <option value="name_asc">Name A-Z</option>
              <option value="name_desc">Name Z-A</option>
              <option value="featured">Featured first</option>
            </select>
          </div>

          {loading ? (
            <div className="product-grid">
              {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton-card" />)}
            </div>
          ) : products.length === 0 ? (
            <div className="empty">No products found. Try different filters.</div>
          ) : (
            <div className="product-grid">
              {products.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          )}
        </div>
      </section>
    </>
  );
}