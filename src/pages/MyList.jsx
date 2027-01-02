import { useState } from "react";
import { Link } from "react-router-dom";
import { useList } from "../context/ListContext.jsx";
import { useSettings } from "../hooks/useSettings.js";
import { waLink } from "../utils/whatsapp.js";
import { usePageTitle } from "../hooks/usePageTitle.js";

export default function MyList() {
  usePageTitle("My List");
  const { items, remove, setQty, clear, count } = useList();
  const { settings } = useSettings();
  const [name, setName] = useState("");

  const message = () => {
    const lines = ["Hi, I'd like to place a bulk order:", ""];
    items.forEach((it) => lines.push(`• ${it.name} — Qty: ${it.qty} (MOQ: ${it.moq || 1})`));
    lines.push("");
    if (name) lines.push(`Name: ${name}`);
    lines.push("Please share best wholesale rates.");
    return lines.join("\n");
  };

  return (
    <div className="container" style={{ padding: "clamp(32px, 6vw, 64px) clamp(16px, 4vw, 32px)" }}>
      <h1 className="font-display text-3xl mb-6">My Bulk List</h1>
      {items.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-muted mb-4">Your list is empty.</p>
          <Link to="/catalog" className="btn btn-primary">Browse Catalog</Link>
        </div>
      ) : (
        <>
          <div className="space-y-3 mb-6">
            {items.map((it) => (
              <div key={it._id} className="card p-4 flex flex-wrap items-center gap-4">
                <img src={it.image} alt={it.name} className="w-16 h-16 object-contain rounded" />
                <div className="flex-1">
                  <p className="font-display font-semibold">{it.name}</p>
                  <p className="text-sm text-muted">MOQ: {it.moq || 1}</p>
                </div>
                <input type="number" min="1" value={it.qty} onChange={(e) => setQty(it._id, e.target.value)} className="input w-20" />
                <button onClick={() => remove(it._id)} className="text-red-600 text-sm">Remove</button>
              </div>
            ))}
          </div>
          <div className="card p-4 mb-6">
            <input placeholder="Your name (optional)" value={name} onChange={(e) => setName(e.target.value)} className="input" />
          </div>
          <div className="flex gap-3 flex-wrap">
            <a href={waLink(settings?.whatsapp, message())} target="_blank" rel="noreferrer" className="btn btn-primary">Send List on WhatsApp</a>
            <button onClick={clear} className="btn btn-outline">Clear List</button>
          </div>
          <p className="text-sm text-muted mt-3">Total items: {count}</p>
        </>
      )}
    </div>
  );
}