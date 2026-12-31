import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSettings } from "../hooks/useSettings.js";
import { waLink, telLink } from "../utils/whatsapp.js";

const PAYMENT_METHODS = [
  {
    name: "Cash on Delivery",
    label: "Cash on Delivery (COD)",
    available: true,
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <circle cx="12" cy="12" r="2.5" />
        <path d="M6 12h.01M18 12h.01" />
      </svg>
    ),
  },
  {
    name: "UPI",
    label: "UPI",
    available: false,
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="6" y="2" width="12" height="20" rx="2" />
        <path d="M10 18h4" />
        <path d="M9 9l3-3 3 3M9 12l3 3 3-3" />
      </svg>
    ),
  },
  {
    name: "Paytm",
    label: "Paytm",
    available: false,
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M19 7V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-2" />
        <path d="M21 12H9" />
        <path d="M16 9l3 3-3 3" />
      </svg>
    ),
  },
  {
    name: "Credit Cards",
    label: "Credit Cards",
    available: false,
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
        <path d="M6 15h4" />
      </svg>
    ),
  },
  {
    name: "Debit Cards",
    label: "Debit Cards",
    available: false,
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
        <rect x="5" y="13.5" width="5" height="2.5" rx="0.5" />
      </svg>
    ),
  },
  {
    name: "Net Banking",
    label: "Net Banking",
    available: false,
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10l9-6 9 6" />
        <path d="M5 10v8M9 10v8M15 10v8M19 10v8" />
        <path d="M3 20h18" />
      </svg>
    ),
  },
];

export default function Footer() {
  const { settings } = useSettings();
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
    const origin = apiUrl.endsWith("/api") ? apiUrl.slice(0, -4) : apiUrl;
    fetch(origin + "/api/categories")
      .then((r) => r.json())
      .then((d) => setCategories(Array.isArray(d) ? d : []))
      .catch(() => setCategories([]));
  }, []);

  const socials = settings?.socialLinks || {};
  const facebookUrl = socials.facebook || "https://www.facebook.com/";
  const instagramUrl = socials.instagram || "https://www.instagram.com/";
  const whatsappUrl = settings?.whatsapp ? waLink(settings.whatsapp, "Hi") : "https://wa.me/";

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <h3>{settings?.shopName}</h3>
          <p>{settings?.address}</p>
          <p>{settings?.timings}</p>
          <div className="footer-socials">
            <a href={facebookUrl} target="_blank" rel="noreferrer" aria-label="Facebook" title="Facebook" className="footer-social footer-social-fb">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </a>
            <a href={instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram" title="Instagram" className="footer-social footer-social-ig">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
              </svg>
            </a>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" aria-label="WhatsApp" title="WhatsApp" className="footer-social footer-social-wa">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 9.108h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.465 3.19" />
              </svg>
            </a>
          </div>
        </div>
        <div>
          <h4>Policies</h4>
          <ul>
            <li>Cash on Delivery</li>
            <li>Shipping confirmed with order</li>
            <li>Returns confirmed with order</li>
          </ul>
        </div>
        <div>
          <h4>Categories</h4>
          <ul>
            <li><Link to="/catalog">All Products</Link></li>
            {categories.map((c) => (
              <li key={c._id}><Link to={`/catalog?category=${c.slug}`}>{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Customer Care</h4>
          <ul>
            <li><Link to="/account">My Account</Link></li>
            <li><Link to="/my-list">Wishlist</Link></li>
            <li><Link to="/contact">Contact Us</Link></li>
            <li><Link to="/about">About Us</Link></li>
            <li><Link to="/admin/login">Login</Link></li>
          </ul>
        </div>
        <div>
          <h4>Contact</h4>
          <p>{settings?.phone && <a href={telLink(settings.phone)}>{settings.phone}</a>}</p>
          {socials.youtube && <p><a href={socials.youtube} target="_blank" rel="noreferrer">YouTube</a></p>}
          <div className="footer-pay">
            <p className="footer-pay-title">Payment Methods</p>
            <ul className="footer-pay-list" aria-label="Payment methods">
              {PAYMENT_METHODS.map((m) => (
                <li
                  key={m.name}
                  className={`footer-pay-item${m.available ? " footer-pay-item-active" : ""}`}
                  title={m.available ? `${m.label} - available now` : `${m.label} - coming soon`}
                >
                  <span className="footer-pay-icon">{m.icon}</span>
                  <span>{m.label}</span>
                  {m.available ? (
                    <span className="footer-pay-badge">Available</span>
                  ) : (
                    <span className="footer-pay-badge footer-pay-badge-soon">Coming soon</span>
                  )}
                </li>
              ))}
            </ul>
            <p className="footer-pay-note">Cash on Delivery is available now. Other methods are coming soon.</p>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        © {new Date().getFullYear()} {settings?.shopName}. All rights reserved.
      </div>
    </footer>
  );
}
