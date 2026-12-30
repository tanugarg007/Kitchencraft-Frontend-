import { Link, useNavigate } from "react-router-dom";
import { Heart, ShoppingCart, Zap } from "lucide-react";
import { useList } from "../context/ListContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, add: addToList, remove: removeFromList } = useList();
  const { add: addToCart } = useCart();
  const img = product.images?.[0];
  const inList = items.some((x) => x._id === product._id);
  const price = product.price && String(product.price).trim();
  const mrp = product.mrp && String(product.mrp).trim();

  let discount = null;
  if (price && mrp) {
    const p = parseFloat(String(price).replace(/[^\\d.]/g, ""));
    const m = parseFloat(String(mrp).replace(/[^\\d.]/g, ""));
    if (!isNaN(p) && !isNaN(m) && m > p) {
      discount = Math.round(((m - p) / m) * 100);
    }
  }

  const toggleList = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (inList) removeFromList(product._id);
    else addToList(product, 1);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
  };

  const handleBuy = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
    if (!user) {
      navigate("/login", { state: { from: `/buy-now/${product.slug}?qty=1` } });
      return;
    }
    navigate(`/buy-now/${product.slug}?qty=1`);
  };

  return (
    <div className="product-card" onClick={() => navigate(`/product/${product.slug}`)} style={{ cursor: "pointer" }}>
      <div className="product-image">
        <Link to={`/product/${product.slug}`} onClick={(e) => e.stopPropagation()} className="product-image-link">
          {img ? (
            <img src={img} alt={product.name} loading="lazy" />
          ) : (
            <div className="product-noimg">No photo</div>
          )}
        </Link>
        <button
          type="button"
          className={`product-wish ${inList ? "active" : ""}`}
          onClick={toggleList}
          aria-label="Wishlist"
        >
          <Heart size={16} fill={inList ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="product-body">
        {product.category?.name && <p className="product-cat">{product.category.name}</p>}
        <Link to={`/product/${product.slug}`} onClick={(e) => e.stopPropagation()} className="product-name">{product.name}</Link>
        <div className="product-price-row">
          {price && <span className="product-price">{price}</span>}
          {mrp && <span className="product-mrp">{mrp}</span>}
          {discount !== null && <span className="product-discount">{discount}% off</span>}
        </div>
        <div className="product-btn-row">
          <button type="button" className="product-addbtn" onClick={handleAdd}>
            <ShoppingCart size={14} /> Add to Cart
          </button>
          <button type="button" className="product-buybtn" onClick={handleBuy}>
            <Zap size={14} /> Buy Now
          </button>
        </div>
      </div>
    </div>
  );
}
