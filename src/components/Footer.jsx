import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSettings } from "../hooks/useSettings.js";
import { waLink, telLink } from "../utils/whatsapp.js";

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

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <h3>{settings?.shopName}</h3>
          <p>{settings?.address}</p>
          <p>{settings?.timings}</p>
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
            <li><Link to="/admin/login">Admin Login</Link></li>
          </ul>
        </div>
        <div>
          <h4>Contact</h4>
          <p>{settings?.phone && <a href={telLink(settings.phone)}>{settings.phone}</a>}</p>
          {settings?.whatsapp && (
            <p><a href={waLink(settings.whatsapp, "Hi")} target="_blank" rel="noreferrer">WhatsApp</a></p>
          )}
          {socials.facebook && <p><a href={socials.facebook} target="_blank" rel="noreferrer">Facebook</a></p>}
          {socials.instagram && <p><a href={socials.instagram} target="_blank" rel="noreferrer">Instagram</a></p>}
          {socials.youtube && <p><a href={socials.youtube} target="_blank" rel="noreferrer">YouTube</a></p>}
          <p className="footer-pay">Payment: Cash on Delivery</p>
        </div>
      </div>
      <div className="footer-bottom">
        © {new Date().getFullYear()} {settings?.shopName}. All rights reserved.
      </div>
    </footer>
  );
}
