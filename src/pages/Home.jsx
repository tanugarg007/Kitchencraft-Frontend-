import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Truck, Headphones } from "lucide-react";
import api from "../services/api.js";
import { useSettings } from "../hooks/useSettings.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import ProductCard from "../components/ProductCard.jsx";
import { buildWhatsAppUrl } from "../config/whatsapp.js";

export default function Home() {
  usePageTitle("Home");
  const { settings } = useSettings();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get("/categories"), api.get("/products?limit=100")])
      .then(([c, p]) => {
        setCategories(Array.isArray(c.data) ? c.data : []);
        setProducts(p.data.items || p.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const firstImageByCategory = (slug) => {
    const p = products.find((x) => x.category?.slug === slug);
    return p?.images?.[0];
  };

  const newArrivals = [...products]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);
  const newArrivalIds = new Set(newArrivals.map((p) => p._id));
  const bestSellers = products.filter((p) => p.isFeatured && !newArrivalIds.has(p._id)).slice(0, 8);
  const bestDeals = bestSellers.length
    ? bestSellers
    : products.filter((p) => !newArrivalIds.has(p._id)).slice(0, 8);

  const bannerImage = settings?.heroImage || products[0]?.images?.[0] || "/images/hero.jpg";
  const whatsappUrl = buildWhatsAppUrl("Hello KitchenCraft! I am interested in your products. Please share more details.");

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="container home-hero-inner">
          <div className="home-hero-copy">
            <span className="home-hero-label">Wholesale Kitchenware</span>
            <h1>Thok Rate te Best Quality</h1>
            <p className="home-hero-sub">Glassware, containers and appliances for your shop and home</p>
            <div className="home-hero-btns">
              <Link to="/catalog" className="home-hero-btn home-hero-btn-saffron">Shop Now</Link>
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="home-hero-btn home-hero-btn-outline">WhatsApp Us</a>
            </div>
          </div>
          <div className="home-hero-image">
            <img src={bannerImage} alt="Thok Rate te Best Quality" />
          </div>
        </div>
      </section>

      <section className="home-section home-section-light">
        <div className="container">
          <h2 className="home-sec-title">Shop by Category</h2>
          <div className="home-cat-grid">
            {categories.map((c) => (
              <Link key={c._id} to={`/catalog?category=${c.slug}`} className="home-cat-card">
                <div className="home-cat-img">
                  <img src={c.image || firstImageByCategory(c.slug) || "/images/cat-glassware.jpg"} alt={c.name} className="block h-full w-full object-cover object-center" />
                </div>
                <span className="home-cat-name">{c.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section home-section-warm">
        <div className="container">
          <div className="home-sec-head">
            <h2>Best Sellers</h2>
            <Link to="/catalog">View all</Link>
          </div>
          {loading ? <p>Loading...</p> : (
            <div className="product-grid">
              {bestDeals.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          )}
        </div>
      </section>

      <section className="home-section home-section-light">
        <div className="container">
          <div className="home-sec-head">
            <h2>New Arrivals</h2>
            <Link to="/catalog?sort=newest">View all</Link>
          </div>
          {loading ? <p>Loading...</p> : (
            <div className="product-grid">
              {newArrivals.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          )}
        </div>
      </section>

      <section className="home-trust">
        <div className="container home-trust-inner">
          <div className="home-trust-item"><ShieldCheck size={22} /><span>Secure Packing</span></div>
          <div className="home-trust-item"><Truck size={22} /><span>Cash on Delivery</span></div>
          <div className="home-trust-item"><Headphones size={22} /><span>Easy Support</span></div>
        </div>
      </section>
    </div>
  );
}
