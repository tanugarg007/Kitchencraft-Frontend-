import { useEffect, useState } from "react";
import api from "../../services/api.js";
import toast from "react-hot-toast";
import { Trash2, Plus, Shield } from "lucide-react";

export default function AdminsAdmin() {
  const [admins, setAdmins] = useState([]);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/admins");
      setAdmins(data);
    } catch {
      toast.error("Failed to load admins");
    }
  };

  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/admins", form);
      toast.success("Admin created");
      setForm({ name: "", email: "", password: "" });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
    } finally {
      setLoading(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this admin?")) return;
    try {
      await api.delete(`/admins/${id}`);
      toast.success("Admin deleted");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold text-[#2E2118]">Admins</h1>
        <p className="text-[14px] text-[#2E2118]/60 mt-1">Manage admin login accounts. These are stored separately from regular users.</p>
      </div>

      <form onSubmit={create} className="bg-white border border-[#EADFCE] rounded-xl p-5 shadow-sm space-y-3 max-w-2xl">
        <p className="text-[14px] font-semibold text-[#2E2118] flex items-center gap-2"><Plus size={16} /> Add admin</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-xl border border-[#EADFCE] px-3 py-2 text-[14px]" required />
          <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-xl border border-[#EADFCE] px-3 py-2 text-[14px]" required />
          <input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="rounded-xl border border-[#EADFCE] px-3 py-2 text-[14px]" required />
        </div>
        <button disabled={loading} className="flex items-center gap-2 px-5 py-2 rounded-xl bg-[#7A4E2D] text-white text-[14px] font-medium shadow-sm">
          <Plus size={16} /> {loading ? "Creating..." : "Create admin"}
        </button>
      </form>

      <div className="bg-white border border-[#EADFCE] rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-[14px]">
          <thead className="bg-[#F8F5F0] text-[#2E2118]/70">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Name</th>
              <th className="text-left px-4 py-3 font-semibold">Email</th>
              <th className="text-left px-4 py-3 font-semibold">Created</th>
              <th className="text-right px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((a) => (
              <tr key={a._id} className="border-t border-[#EADFCE]">
                <td className="px-4 py-3 flex items-center gap-2"><Shield size={14} className="text-[#7A4E2D]" /> {a.name}</td>
                <td className="px-4 py-3">{a.email}</td>
                <td className="px-4 py-3">{new Date(a.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => remove(a._id)} className="text-red-700 hover:text-red-900"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
            {admins.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-[#2E2118]/50">No admins</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}