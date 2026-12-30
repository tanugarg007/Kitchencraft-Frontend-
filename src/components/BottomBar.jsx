import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { useSettings } from "../hooks/useSettings.js";
import { waLink } from "../utils/whatsapp.js";

export default function BottomBar() {
  const { count } = useCart();
  const { settings } = useSettings();
  return (
    <nav className="mobile-bottom-bar">
      <Link to="/" className="mbb-item"><span className="mbb-icon">⌂</span><span>Home</span></Link>
      <Link to="/catalog" className="mbb-item"><span className="mbb-icon">☰</span><span>Catalog</span></Link>
      <Link to="/checkout" className="mbb-item">
        <span className="mbb-icon">🛒</span><span>Cart</span>
        {count > 0 && <span className="mbb-badge">{count}</span>}
      </Link>
      <a href={waLink(settings?.whatsapp, "Hi, I'd like to enquire about your products.")} target="_blank" rel="noreferrer" className="mbb-item mbb-wa">
        <span className="mbb-icon">💬</span><span>WhatsApp</span>
      </a>
    </nav>
  );
}