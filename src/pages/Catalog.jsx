import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../services/api.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import ProductCard from "../components/ProductCard.jsx";
import Skeleton from "../components/Skeleton.jsx";

export default function Catalog() {
  usePageTitle("Catalog");
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [brands, setBrands] = useState([]);

  const category = params.get("category") || "";
  const search = params.get("search") || "";
  const sort = params.get("sort") || "newest";
  const page = parseInt(params.get("page") || "1");
  const minPrice = params.get("minPrice") || "";
  const maxPrice = params.get("maxPrice") || "";
  const brand = params.get("brand") || "";
  const availability = params.get("availability") || "all";

  useEffect(() => {
    api.get("/categories").then((r) => setCategories(r.data));
    api.get("/products?limit=100").then((r) => {
      const items = r.data.items || r.data;
      const bs = [...new Set(items.map((p) => p.brand).filter(Boolean))];
      setBrands(bs);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    const q = new URLSearchParams();
    if (category) q.set("category", category);
    if (search) q.set("search", search);
    q.set("sort", sort);
    q.set("page", page);
    q.set("limit", "12");
    if (minPrice) q.set("minPrice", minPrice);
    if (maxPrice) q.set("maxPrice", maxPrice);
    if (brand) q.set("brand", brand);
    if (availability && availability !== "all") q.set("availability", availability);
    api.get(`/products?${q.toString()}`)
      .then((r) => { setProducts(r.data.items); setTotal(r.data.total); setPages(r.data.pages); })
      .finally(() => setLoading(false));
  }, [category, search, sort, page, minPrice, maxPrice, brand, availability]);

  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    if (k !== "page") next.delete("page");
    setParams(next);
  };

  const clearFilters = () => {
    const next = new URLSearchParams();
    if (search) next.set("search", search);
    setParams(next);
  };

  return (
    <div className="catalog-page">
      <div className="container catalog-layout">
        <aside className="catalog-filters">
          <h3>Filters</h3>
          <div className="filter-group">
            <label>Category</label>
            <select value={category} onChange={(e) => setParam("category", e.target.value)}>
              <option value="">All</option>
              {categories.map((c) => <option key={c._id} value={c.slug}>{c.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>Price min</label>
            <input type="number" value={minPrice} onChange={(e) => setParam("minPrice", e.target.value)} placeholder="0" />
          </div>
          <div className="filter-group">
            <label>Price max</label>
            <input type="number" value={maxPrice} onChange={(e) => setParam("maxPrice", e.target.value)} placeholder="Any" />
          </div>
          <div className="filter-group">
            <label>Brand</label>
            <select value={brand} onChange={(e) => setParam("brand", e.target.value)}>
              <option value="">All</option>
              {brands.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>Availability</label>
            <select value={availability} onChange={(e) => setParam("availability", e.target.value)}>
              <option value="all">All</option>
              <option value="in-stock">In stock</option>
              <option value="out-of-stock">Out of stock</option>
            </select>
          </div>
          <button className="filter-clear" onClick={clearFilters}>Clear filters</button>
        </aside>

        <main className="catalog-main">
          <div className="catalog-top">
            <input
              placeholder="Search products..."
              value={search}
              onChange={(e) => setParam("search", e.target.value)}
              className="catalog-search"
            />
            <select value={sort} onChange={(e) => setParam("sort", e.target.value)} className="catalog-sort">
              <option value="newest">Newest</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>
          <p className="catalog-count">{total} products</p>

          {loading ? (
            <div className="product-grid">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-72" />)}</div>
          ) : products.length === 0 ? (
            <p className="text-center text-charcoal/60 py-12">No products found.</p>
          ) : (
            <div className="product-grid">
              {products.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          )}

          {pages > 1 && (
            <div className="pagination">
              {Array.from({ length: pages }).map((_, i) => (
                <button key={i} onClick={() => setParam("page", String(i + 1))} className={`page-btn ${page === i + 1 ? "active" : ""}`}>{i + 1}</button>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
