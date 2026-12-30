import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminSearchContext } from "../layout/AdminLayout.jsx";
import api from "../../services/api.js";
import toast from "react-hot-toast";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import { Plus, Pencil, Trash2, Star, Eye, EyeOff, Package } from "lucide-react";

export default function ProductsAdmin() {
  const { query } = useContext(AdminSearchContext);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [toDelete, setToDelete] = useState(null);

  const load = () => {
    const q = new URLSearchParams({ all: "true", page: String(page), limit: "10", search: query });
    api.get(`/products?${q}`).then((r) => { setProducts(r.data.items); setTotal(r.data.total); });
  };
  useEffect(() => { setPage(1); }, [query]);
  useEffect(load, [page, query]);

  const toggle = async (p, field) => {
    await api.put(`/products/${p._id}`, { [field]: !p[field] });
    load();
  };

  const remove = async (id) => {
    await api.delete(`/products/${id}`);
    toast.success("Deleted");
    setToDelete(null);
    load();
  };

  const bulkDelete = async () => {
    if (!selected.length) return;
    if (!confirm("Delete selected products?")) return;
    await api.post("/products/bulk-delete", { ids: selected });
    toast.success("Deleted");
    setSelected([]);
    load();
  };

  const toggleSelect = (id) => setSelected((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);
  const allSelected = products.length > 0 && selected.length === products.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold text-[#2E2118]">Products</h1>
          <p className="text-[14px] text-[#2E2118]/60 mt-1">Manage your product catalog.</p>
        </div>
        <div className="flex gap-2">
          {selected.length > 0 && (
            <button onClick={bulkDelete} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-red-300 text-red-700 text-[14px] hover:bg-red-50">
              <Trash2 size={16} /> Delete ({selected.length})
            </button>
          )}
          <Link to="/admin/products/new" className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7A4E2D] text-white text-[14px] font-medium shadow-sm">
            <Plus size={16} /> Add Product
          </Link>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="bg-white border border-[#EADFCE] rounded-xl p-8 text-center text-[#2E2118]/50">
          No products found.
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block bg-white border border-[#EADFCE] rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-[14px]">
                <thead className="bg-[#F8F5F0]">
                  <tr>
                    <th className="px-4 py-3">
                      <input type="checkbox" checked={allSelected} onChange={(e) => setSelected(e.target.checked ? products.map((p) => p._id) : [])} />
                    </th>
                    <th className="px-4 py-3 text-left">Photo</th>
                    <th className="px-4 py-3 text-left">Name</th>
                    <th className="px-4 py-3 text-left">Category</th>
                    <th className="px-4 py-3 text-center">Featured</th>
                    <th className="px-4 py-3 text-center">Active</th>
                    <th className="px-4 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id} className="border-t border-[#EADFCE]/50 hover:bg-[#F8F5F0]/40">
                      <td className="px-4 py-3">
                        <input type="checkbox" checked={selected.includes(p._id)} onChange={() => toggleSelect(p._id)} />
                      </td>
                      <td className="px-4 py-3">
                        {p.images?.[0] ? (
                          <img src={p.images[0]} alt={p.name} className="w-10 h-10 rounded-lg object-contain border border-[#EADFCE]" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-[#F8F5F0] flex items-center justify-center text-[#2E2118]/40">
                            <Package size={16} />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium">{p.name}</td>
                      <td className="px-4 py-3 text-[#2E2118]/70">{p.category?.name || "-"}</td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => toggle(p, "isFeatured")} className="p-1 rounded hover:bg-[#F8F5F0]">
                          <Star size={16} className={p.isFeatured ? "text-[#B8893E] fill-[#B8893E]" : "text-[#2E2118]/40"} />
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => toggle(p, "isActive")} className="p-1 rounded hover:bg-[#F8F5F0]">
                          {p.isActive ? <Eye size={16} className="text-green-700" /> : <EyeOff size={16} className="text-red-700" />}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex justify-center gap-2">
                          <Link to={`/admin/products/${p._id}/edit`} className="p-1.5 rounded-lg hover:bg-[#F8F5F0] text-[#7A4E2D]" title="Edit">
                            <Pencil size={14} />
                          </Link>
                          <button onClick={() => setToDelete(p._id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-700" title="Delete">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {products.map((p) => (
              <div key={p._id} className="bg-white border border-[#EADFCE] rounded-xl p-4 shadow-sm">
                <div className="flex gap-3">
                  {p.images?.[0] ? (
                    <img src={p.images[0]} alt={p.name} className="w-14 h-14 rounded-lg object-contain border border-[#EADFCE]" />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-[#F8F5F0] flex items-center justify-center text-[#2E2118]/40">
                      <Package size={18} />
                    </div>
                  )}
                  <div className="flex-1">
                    <p className="font-medium text-[#2E2118]">{p.name}</p>
                    <p className="text-[13px] text-[#2E2118]/60">{p.category?.name || "-"}</p>
                  </div>
                </div>
                <div className="flex justify-between items-center mt-3">
                  <div className="flex gap-2">
                    <button onClick={() => toggle(p, "isFeatured")} className="p-1.5 rounded-lg hover:bg-[#F8F5F0]">
                      <Star size={16} className={p.isFeatured ? "text-[#B8893E] fill-[#B8893E]" : "text-[#2E2118]/40"} />
                    </button>
                    <button onClick={() => toggle(p, "isActive")} className="p-1.5 rounded-lg hover:bg-[#F8F5F0]">
                      {p.isActive ? <Eye size={16} className="text-green-700" /> : <EyeOff size={16} className="text-red-700" />}
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <Link to={`/admin/products/${p._id}/edit`} className="p-1.5 rounded-lg hover:bg-[#F8F5F0] text-[#7A4E2D]">
                      <Pencil size={14} />
                    </Link>
                    <button onClick={() => setToDelete(p._id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-700">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex justify-center gap-2">
            {Array.from({ length: Math.ceil(total / 10) }).map((_, i) => (
              <button key={i} onClick={() => setPage(i + 1)}
                className={`px-3 py-1.5 rounded-xl border text-[13px] ${page === i + 1 ? "bg-[#7A4E2D] text-white border-[#7A4E2D]" : "bg-white border-[#EADFCE] hover:bg-[#F8F5F0]"}`}>
                {i + 1}
              </button>
            ))}
          </div>
        </>
      )}

      <ConfirmDialog open={!!toDelete} title="Delete product?" message="This cannot be undone." onConfirm={() => remove(toDelete)} onCancel={() => setToDelete(null)} />
    </div>
  );
}