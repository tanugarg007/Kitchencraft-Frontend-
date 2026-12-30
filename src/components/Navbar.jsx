import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { Search, User, ShoppingCart, Menu, X, Phone } from "lucide-react";
import { useSettings } from "../hooks/useSettings.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";

export default function Navbar() {
  const { settings } = useSettings();
  const { user, logout } = useAuth();
  const { count: cartCount } = useCart();
  const shopName = settings?.shopName || "KitchenCraft Wholesale";
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [categories, setCategories] = useState([]);
  const navigate = useNavigate();
  const location = useLocation();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => { setUserMenuOpen(false); }, [location.pathname]);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
    const origin = apiUrl.endsWith("/api") ? apiUrl.slice(0, -4) : apiUrl;
    fetch(origin + "/api/categories")
      .then((r) => r.json())
      .then((d) => setCategories(Array.isArray(d) ? d : []))
      .catch(() => setCategories([]));
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `/catalog?search=${encodeURIComponent(term)}` : "/catalog");
    setOpen(false);
  };

  const offerText = (settings?.offerBanner || "").trim();
  const phone = (settings?.phone || "").trim();

  return (
    <header className="navbar">
      {(offerText || phone) && (
        <div className="top-strip">
          <div className="container top-strip-inner">
            <span className="top-strip-offer">{offerText || shopName}</span>
            {phone && (
                              <a href={`tel:${phone.replace(/\s/g, "")}`} className="top-strip-phone">
                <Phone size={14} /> {phone}
              </a>
            )}
          </div>
        </div>
      )}
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark">{shopName.charAt(0)}</span>
          <span className="brand-name">{shopName}</span>
        </Link>
        <form onSubmit={submitSearch} className="nav-search">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products..."
            className="nav-search-input"
          />
          <button type="submit" className="nav-search-btn" aria-label="Search">
            <Search size={18} />
          </button>
        </form>
        <div className="nav-actions">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button onClick={() => setUserMenuOpen((v) => !v)} className="nav-icon" aria-label="Account">
                <User size={20} />
                <span className="nav-icon-label">{user.name || "Account"}</span>
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-44 bg-white border border-stone-200 rounded-lg shadow-lg py-1 z-50">
                  <Link to="/account" className="block px-4 py-2 text-sm text-charcoal hover:bg-stone-100" onClick={() => setUserMenuOpen(false)}>My Account</Link>
                  <Link to="/orders" className="block px-4 py-2 text-sm text-charcoal hover:bg-stone-100" onClick={() => setUserMenuOpen(false)}>My Orders</Link>
                  <Link to="/my-list" className="block px-4 py-2 text-sm text-charcoal hover:bg-stone-100" onClick={() => setUserMenuOpen(false)}>Wishlist</Link>
                  {user.role === "admin" && (
                    <Link to="/admin" className="block px-4 py-2 text-sm text-charcoal hover:bg-stone-100" onClick={() => setUserMenuOpen(false)}>Admin Panel</Link>
                  )}
                  <button onClick={() => { logout(); setUserMenuOpen(false); navigate("/", { replace: true }); }} className="block w-full text-left px-4 py-2 text-sm text-charcoal hover:bg-stone-100">Logout</button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" state={{ from: location.pathname + location.search }} className="nav-icon" aria-label="Login">
              <User size={20} />
              <span className="nav-icon-label">Login</span>
            </Link>
          )}
          <Link to="/cart" className="nav-icon" aria-label="Cart">
            <ShoppingCart size={20} />
            {cartCount > 0 && <span className="nav-badge">{cartCount}</span>}
            <span className="nav-icon-label">Cart</span>
          </Link>
          <button className="nav-toggle" aria-label="Menu" onClick={() => setOpen((v) => !v)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="nav-mobile">
          <NavLink to="/" onClick={() => setOpen(false)}>Home</NavLink>
          <NavLink to="/catalog" onClick={() => setOpen(false)}>Catalog</NavLink>
          <NavLink to="/my-list" onClick={() => setOpen(false)}>My List</NavLink>
          <NavLink to="/about" onClick={() => setOpen(false)}>About</NavLink>
          <NavLink to="/contact" onClick={() => setOpen(false)}>Contact</NavLink>
          {user ? (
            <>
              <NavLink to="/account" onClick={() => setOpen(false)}>My Account</NavLink>
              <NavLink to="/my-list" onClick={() => setOpen(false)}>Wishlist</NavLink>
              {user.role === "admin" && <NavLink to="/admin" onClick={() => setOpen(false)}>Admin Panel</NavLink>}
              <button onClick={() => { logout(); navigate("/", { replace: true }); setOpen(false); }} className="text-left py-2 text-charcoal">Logout</button>
            </>
          ) : (
            <NavLink to="/login" state={{ from: location.pathname + location.search }} onClick={() => setOpen(false)}>Login</NavLink>
          )}
        </div>
      )}
      <div className="category-bar">
        <div className="container category-bar-inner">
          <Link to="/catalog" className="cat-bar-link">All</Link>
          {categories.map((c) => (
            <Link key={c._id} to={`/catalog?category=${c.slug}`} className="cat-bar-link">{c.name}</Link>
          ))}
        </div>
      </div>
    </header>
  );
}
