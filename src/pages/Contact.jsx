import { useState } from "react";
import api from "../services/api.js";
import { useSettings } from "../hooks/useSettings.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { telLink, waLink } from "../utils/whatsapp.js";

export default function Contact() {
  usePageTitle("Contact");
  const { settings } = useSettings();
  const [form, setForm] = useState({ name: "", phone: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try { await api.post("/enquiries", form); alert("Sent!"); setForm({ name: "", phone: "", message: "" }); }
    catch { alert("Failed"); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="container" style={{ padding: "clamp(32px, 6vw, 64px) clamp(16px, 4vw, 32px)" }}>
      <div style={{ marginBottom: 40, textAlign: "center" }}>
        <span className="eyebrow">Contact</span>
        <h1>Contact Us</h1>
      </div>
      <div className="grid md:grid-cols-2 gap-8">
        <div className="card p-6 space-y-3">
          <p><strong>Address:</strong> {settings?.address}</p>
          <p><strong>Timings:</strong> {settings?.timings}</p>
          <p><strong>Phone:</strong> {settings?.phone}</p>
          <div className="flex gap-3 flex-wrap">
            <a href={telLink(settings?.phone)} className="btn btn-primary">Call Now</a>
            <a href={waLink(settings?.whatsapp, "Hi, I'd like to enquire.")} target="_blank" rel="noreferrer" className="btn btn-outline">WhatsApp</a>
          </div>
          {settings?.address && (
            <div className="mt-4 card overflow-hidden">
              <iframe
                title="Shop location map"
                src={`https://www.google.com/maps?q=${encodeURIComponent(settings.address)}&output=embed`}
                width="100%"
                height="260"
                style={{ border: 0, display: "block" }}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="p-3 text-center">
                <a
                  href={settings.googleMapLink && settings.googleMapLink !== "https://maps.google.com"
                    ? settings.googleMapLink
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-terracotta"
                >
                  Open in Google Maps
                </a>
              </div>
            </div>
          )}
        </div>
        <form onSubmit={submit} className="card p-6 space-y-3">
          <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
          <input required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" />
          <textarea placeholder="Message" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input" rows={4} />
          <button disabled={submitting} className="btn btn-primary btn-block">{submitting ? "Sending..." : "Send"}</button>
        </form>
      </div>
    </div>
  );
}
