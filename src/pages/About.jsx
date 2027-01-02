import { usePageTitle } from "../hooks/usePageTitle.js";
import { useSettings } from "../hooks/useSettings.js";

export default function About() {
  usePageTitle("About");
  const { settings } = useSettings();
  return (
    <div className="container" style={{ padding: "clamp(32px, 6vw, 64px) clamp(16px, 4vw, 32px)" }}>
      <div className="hero-grid">
        <div className="hero-copy">
          <span className="eyebrow">About Us</span>
          <h1>About {settings?.shopName}</h1>
          <p className="lead">
            We are a trusted wholesale showroom serving retailers and businesses across Punjab. From induction cooktops to premium glassware and crockery, we supply quality products at the best thok rates.
          </p>
          <p className="text-muted">Quality checked stock, ready to dispatch. Visit our showroom or send a WhatsApp message to enquire.</p>
        </div>
        <div>
          <img src="/images/about.jpg" alt="Our showroom" className="hero-image" />
        </div>
      </div>
    </div>
  );
}
