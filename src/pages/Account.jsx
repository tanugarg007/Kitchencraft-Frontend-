import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";
import { usePageTitle } from "../hooks/usePageTitle.js";

export default function Account() {
  usePageTitle("My Account");
  const { user, logout, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setName(user?.name || "");
    setPhone(user?.phone || "");
  }, [user]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg("");
    try {
      await updateProfile({ name, phone });
      setMsg("Saved");
    } catch {
      setMsg("Failed to save");
    } finally { setSaving(false); }
  };

  return (
    <div className="container" style={{ padding: "40px 24px" }}>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-xl">My Account</h1>
        <button onClick={() => { logout(); navigate("/", { replace: true }); }} className="btn btn-outline">Logout</button>
      </div>

      <div className="max-w-xl">
        <form onSubmit={save} className="card p-6 space-y-4">
          <h2 className="font-display text-lg">Profile</h2>
          <div>
            <label className="block text-xs font-semibold text-text-muted mb-1 uppercase tracking-wide">Name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-muted mb-1 uppercase tracking-wide">Phone</label>
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-muted mb-1 uppercase tracking-wide">Email</label>
            <input className="input" value={user?.email || ""} disabled />
          </div>
          {msg && <p className="text-sm text-text-muted">{msg}</p>}
          <button disabled={saving} className="btn btn-primary">{saving ? "Saving..." : "Save"}</button>
        </form>
      </div>
    </div>
  );
}