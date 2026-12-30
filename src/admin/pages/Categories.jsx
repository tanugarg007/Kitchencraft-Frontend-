import { useContext, useEffect, useState } from "react";
import { AdminSearchContext } from "../layout/AdminLayout.jsx";
import api from "../../services/api.js";
import toast from "react-hot-toast";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import { Plus, Pencil, Trash2, ImageIcon, AlertTriangle, Folder, Upload } from "lucide-react";

export default function CategoriesAdmin() {
  const { query } = useContext(AdminSearchContext);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ name: "", image: "", description: "" });
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [uploadingId, setUploadingId] = useState(null);

  const load = async () => {
    const [cRes, pRes] = await Promise.all([
      api.get("/categories"),
      api.get("/products?all=true&limit=1000"),
    ]);
    setCategories(cRes.data);
    setProducts(pRes.data.items || []);
  };
  useEffect(() => { load(); }, []);

  const productCount = (catId) => products.filter((p) => (p.category?._id || p.category) === catId).length;

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing) await api.put(`/categories/${editing}`, form);
      else await api.post("/categories", form);
      toast.success("Saved");
      setForm({ name: "", image: "", description: "" });
      setEditing(null);
      setShowForm(false);
      load();
    } catch { toast.error("Failed"); }
  };

  const edit = (c) => {
    setEditing(c._id);
    setForm({ name: c.name, image: c.image || "", description: c.description || "" });
    setShowForm(true);
  };

  const uploadCategoryImage = async (cat, file) => {
    if (!file) return;
    setUploadingId(cat._id);
    try {
      const fd = new FormData();
      fd.append("images", file);
      const { data } = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      const url = (data.urls && data.urls[0]) || "";
      if (!url) throw new Error("No url");
      await api.put(`/categories/${cat._id}`, { name: cat.name, image: url, description: cat.description });
      toast.success("Image updated");
      load();
    } catch { toast.error("Upload failed"); }
    finally { setUploadingId(null); }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/categories/${toDelete}`);
      toast.success("Deleted");
      setToDelete(null);
      load();
    } catch { toast.error("Failed"); setToDelete(null); }
  };

  const filtered = categories.filter((c) => c.name.toLowerCase().includes(query.toLowerCase()));

  const deleteTarget = categories.find((c) => c._id === toDelete);
  const deleteCount = deleteTarget ? productCount(deleteTarget._id) : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold text-[#2E2118]">Categories</h1>
          <p className="text-[14px] text-[#2E2118]/60 mt-1">Manage product categories.</p>
        </div>
        <button
          onClick={() => { setEditing(null); setForm({ name: "", image: "", description: "" }); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7A4E2D] text-white text-[14px] font-medium shadow-sm"
        >
          <Plus size={16} /> Add Category
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="bg-white border border-[#EADFCE] rounded-xl p-5 shadow-sm space-y-3 max-w-2xl">
          <h2 className="text-[18px] font-semibold">{editing ? "Edit Category" : "New Category"}</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-[#EADFCE] bg-white px-3 py-2 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#B8893E]" />
            <input placeholder="Image URL" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })}
              className="w-full rounded-xl border border-[#EADFCE] bg-white px-3 py-2 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#B8893E]" />
          </div>
          <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-[#EADFCE] bg-white px-3 py-2 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#B8893E]" rows={3} />
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#7A4E2D] text-white text-[14px] font-medium">
              {editing ? "Update" : "Add"}
            </button>
            <button type="button" onClick={() => { setShowForm(false); setEditing(null); setForm({ name: "", image: "", description: "" }); }}
              className="px-4 py-2 rounded-xl border border-[#EADFCE] text-[#2E2118] text-[14px] hover:bg-[#F8F5F0]">
              Cancel
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#EADFCE] rounded-xl p-8 text-center text-[#2E2118]/50">
          No categories found.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <div key={c._id} className="bg-white border border-[#EADFCE] rounded-xl overflow-hidden shadow-sm">
              {c.image ? (
                <img src={c.image} alt={c.name} className="w-full h-36 object-cover" />
              ) : (
                <div className="w-full h-36 bg-[#F8F5F0] flex items-center justify-center text-[#2E2118]/40">
                  <ImageIcon size={24} />
                </div>
              )}
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[16px] font-semibold text-[#2E2118]">{c.name}</h3>
                  <span className="text-[12px] px-2 py-0.5 rounded-full bg-[#B8893E]/15 text-[#7A4E2D]">
                    {productCount(c._id)} products
                  </span>
                </div>
                {c.description && <p className="text-[13px] text-[#2E2118]/60 mt-1 line-clamp-2">{c.description}</p>}
                <div className="flex gap-3 mt-3 flex-wrap">
                  <label className="flex items-center gap-1 text-[13px] text-[#7A4E2D] hover:underline cursor-pointer">
                    <Upload size={14} /> {uploadingId === c._id ? "Uploading..." : "Upload"}
                    <input type="file" accept="image/*" className="hidden" disabled={uploadingId === c._id}
                      onChange={(e) => { uploadCategoryImage(c, e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                  <button onClick={() => edit(c)} className="flex items-center gap-1 text-[13px] text-[#7A4E2D] hover:underline">
                    <Pencil size={14} /> Edit
                  </button>
                  <button onClick={() => setToDelete(c._id)} className="flex items-center gap-1 text-[13px] text-red-700 hover:underline">
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete category?"
        message={
          deleteCount > 0
            ? `This category has ${deleteCount} product(s). Deleting it may affect those products. Continue?`
            : "This cannot be undone."
        }
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}