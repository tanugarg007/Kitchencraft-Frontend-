import { useContext, useEffect, useState } from "react";
import { AdminSearchContext } from "../layout/AdminLayout.jsx";
import api from "../../services/api.js";
import { useSettings } from "../../hooks/useSettings.js";
import { waLink } from "../../utils/whatsapp.js";
import toast from "react-hot-toast";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import { Phone, MessageCircle, Trash2, X, Inbox } from "lucide-react";

const statusStyles = {
  new: "bg-orange-100 text-orange-700",
  contacted: "bg-blue-100 text-blue-700",
  done: "bg-green-100 text-green-700",
};

const filters = ["All", "New", "Contacted", "Done"];
const steps = ["new", "contacted", "done"];

export default function EnquiriesAdmin() {
  const { query } = useContext(AdminSearchContext);
  const { settings } = useSettings();
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/enquiries");
      setEnquiries(Array.isArray(res?.data?.items) ? res.data.items : []);
    } catch (e) {
      setError(e?.response?.data?.message || "Failed to load enquiries.");
      setEnquiries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/enquiries/${id}`, { status });
      await load();
      if (selected?._id === id) setSelected((s) => (s ? { ...s, status } : s));
    } catch {
      toast.error("Failed to update status");
    }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/enquiries/${toDelete}`);
      toast.success("Deleted");
      setToDelete(null);
      setSelected(null);
      await load();
    } catch {
      toast.error("Failed to delete");
      setToDelete(null);
    }
  };

  const filtered = enquiries.filter((e) => {
    const q = (query || "").toLowerCase();
    const matchesQuery =
      !q ||
      (e?.name || "").toLowerCase().includes(q) ||
      (e?.phone || "").toLowerCase().includes(q) ||
      (e?.message || "").toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === "All" || (e?.status || "").toLowerCase() === statusFilter.toLowerCase();
    return matchesQuery && matchesStatus;
  });

  const total = enquiries.length;
  const countNew = enquiries.filter((e) => e?.status === "new").length;
  const countContacted = enquiries.filter((e) => e?.status === "contacted").length;
  const countDone = enquiries.filter((e) => e?.status === "done").length;

  const stats = [
    { label: "Total", value: total, color: "#7A4E2D" },
    { label: "New", value: countNew, color: "#EA580C" },
    { label: "Contacted", value: countContacted, color: "#2563EB" },
    { label: "Done", value: countDone, color: "#16A34A" },
  ];

  const stepIndex = steps.indexOf(selected?.status);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[14px] text-[#2E2118]/60">Manage customer enquiries.</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="bg-white border border-[#EADFCE] rounded-[12px] p-4 shadow-sm">
            <p className="text-[12px] uppercase tracking-wide text-[#2E2118]/60">{s.label}</p>
            <p className="text-[22px] font-semibold mt-1" style={{ color: s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex gap-2 flex-wrap">
          {filters.map((f) => {
            const count = f === "All" ? enquiries.length : enquiries.filter((e) => e?.status === f.toLowerCase()).length;
            return (
              <button
                key={f}
                onClick={() => setStatusFilter(f)}
                className={`px-3 py-1.5 rounded-[12px] text-[13px] font-medium border flex items-center gap-2 ${
                  statusFilter === f
                    ? "bg-[#7A4E2D] text-white border-[#7A4E2D]"
                    : "bg-white text-[#2E2118] border-[#EADFCE] hover:bg-[#F8F5F0]"
                }`}
              >
                {f}
                <span className={`text-[11px] px-1.5 py-0.5 rounded-[12px] ${statusFilter === f ? "bg-white/20" : "bg-[#F8F5F0]"}`}>{count}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[13px] text-[#2E2118]/60">{filtered.length} shown</p>
      </div>

      {loading && (
        <div className="bg-white border border-[#EADFCE] rounded-[12px] p-8 text-center text-[#2E2118]/60">
          Loading enquiries...
        </div>
      )}

      {!loading && error && (
        <div className="bg-red-50 border border-red-200 rounded-[12px] p-4 text-red-700 text-[14px]">
          {error}
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="bg-white border border-[#EADFCE] rounded-[12px] p-8 text-center text-[#2E2118]/50">
          <Inbox size={28} className="mx-auto mb-2 opacity-50" />
          No enquiries yet.
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <>
          {/* Desktop table */}
          <div className="hidden md:block bg-white border border-[#EADFCE] rounded-[12px] overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-[14px]">
                <thead className="bg-[#F8F5F0]">
                  <tr>
                    <th className="px-4 py-3 text-left">Name</th>
                    <th className="px-4 py-3 text-left">Phone</th>
                    <th className="px-4 py-3 text-left">Message / Product</th>
                    <th className="px-4 py-3 text-left">Date</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((e) => (
                    <tr
                      key={e?._id}
                      onClick={() => setSelected(e)}
                      className="border-t border-[#EADFCE]/50 hover:bg-[#F8F5F0]/50 cursor-pointer"
                    >
                      <td className="px-4 py-3 font-medium">{e?.name || "-"}</td>
                      <td className="px-4 py-3 text-[#2E2118]/70">{e?.phone || "-"}</td>
                      <td className="px-4 py-3 text-[#2E2118]/70 max-w-xs truncate">
                        {e?.product?.name || e?.message || "-"}
                      </td>
                      <td className="px-4 py-3 text-[#2E2118]/60 text-[12px]">
                        {e?.createdAt ? new Date(e.createdAt).toLocaleDateString() : "-"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-[12px] text-[12px] font-medium ${statusStyles[e?.status] || "bg-stone text-[#2E2118]"}`}>
                          {e?.status || "-"}
                        </span>
                      </td>
                      <td className="px-4 py-3" onClick={(ev) => ev.stopPropagation()}>
                        <div className="flex gap-1">
                          <a href={`tel:${e?.phone || ""}`} className="p-1.5 rounded-[12px] hover:bg-[#F8F5F0]" title="Call">
                            <Phone size={14} />
                          </a>
                          <a href={waLink(settings?.whatsapp, `Hi ${e?.name || ""}, regarding your enquiry.`)} target="_blank" rel="noreferrer"
                            className="p-1.5 rounded-[12px] hover:bg-green-50 text-green-700" title="WhatsApp">
                            <MessageCircle size={14} />
                          </a>
                          <button onClick={() => setToDelete(e?._id)} className="p-1.5 rounded-[12px] hover:bg-red-50 text-red-700" title="Delete">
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
            {filtered.map((e) => (
              <div key={e?._id} onClick={() => setSelected(e)} className="bg-white border border-[#EADFCE] rounded-[12px] p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-[#2E2118]">{e?.name || "-"}</p>
                    <p className="text-[13px] text-[#2E2118]/70">{e?.phone || "-"}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-[12px] text-[12px] font-medium ${statusStyles[e?.status] || "bg-stone text-[#2E2118]"}`}>
                    {e?.status || "-"}
                  </span>
                </div>
                <p className="text-[13px] text-[#2E2118]/60 mt-2 line-clamp-2">{e?.product?.name || e?.message || "-"}</p>
                <div className="flex gap-2 mt-3" onClick={(ev) => ev.stopPropagation()}>
                  <a href={`tel:${e?.phone || ""}`} className="px-2 py-1 rounded-[12px] bg-[#F8F5F0] text-[12px]">Call</a>
                  <a href={waLink(settings?.whatsapp, `Hi ${e?.name || ""}, regarding your enquiry.`)} target="_blank" rel="noreferrer"
                    className="px-2 py-1 rounded-[12px] bg-green-100 text-green-700 text-[12px]">WhatsApp</a>
                  <button onClick={() => setToDelete(e?._id)} className="px-2 py-1 rounded-[12px] bg-red-100 text-red-700 text-[12px]">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Detail popup */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="relative w-full md:max-w-[640px] bg-white rounded-t-[12px] md:rounded-[12px] shadow-2xl overflow-hidden max-h-[90vh] md:max-h-[85vh] flex flex-col">
            {/* Header */}
            <div className="bg-[#4A3124] text-[#F5EBDD] px-5 py-4 flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#7A4E2D] flex items-center justify-center font-semibold text-[15px] shrink-0">
                {(selected?.name || "?").slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[16px] truncate">{selected?.name || "-"}</p>
                <p className="text-[13px] text-[#F5EBDD]/80 truncate">{selected?.phone || "-"}</p>
                <p className="text-[11px] text-[#F5EBDD]/60 mt-0.5">
                  {selected?.createdAt ? new Date(selected.createdAt).toLocaleString() : ""}
                </p>
              </div>
              <span className={`px-2 py-1 rounded-[12px] text-[12px] font-medium bg-white/15 text-white shrink-0`}>
                {selected?.status || "-"}
              </span>
              <button onClick={() => setSelected(null)} className="p-2 rounded-[12px] hover:bg-white/10 text-[#F5EBDD] shrink-0">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              {/* Progress line */}
              <div className="flex items-center gap-2">
                {steps.map((s, i) => (
                  <div key={s} className="flex items-center flex-1">
                    <button
                      onClick={() => updateStatus(selected._id, s)}
                      className={`flex-1 py-2 text-[13px] font-medium rounded-[12px] border transition ${
                        i <= stepIndex
                          ? "bg-[#7A4E2D] text-white border-[#7A4E2D]"
                          : "bg-white text-[#2E2118] border-[#EADFCE] hover:bg-[#F8F5F0]"
                      }`}
                    >
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </button>
                    {i < steps.length - 1 && (
                      <div className={`w-6 h-0.5 mx-1 ${i < stepIndex ? "bg-[#7A4E2D]" : "bg-[#EADFCE]"}`} />
                    )}
                  </div>
                ))}
              </div>

              {/* Product row */}
              {selected?.product?.name && (
                <div className="flex items-center gap-3 bg-[#F8F5F0] rounded-[12px] p-3">
                  {selected?.product?.images?.[0] ? (
                    <img src={selected.product.images[0]} alt={selected.product.name} className="w-14 h-14 rounded-[12px] object-contain border border-[#EADFCE] shrink-0" />
                  ) : (
                    <div className="w-14 h-14 rounded-[12px] bg-white border border-[#EADFCE] flex items-center justify-center text-[#2E2118]/40 text-[10px] shrink-0">No image</div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] uppercase tracking-wide text-[#2E2118]/50">Product</p>
                    <p className="font-medium text-[#2E2118] truncate">{selected.product.name}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[11px] uppercase tracking-wide text-[#2E2118]/50">Qty</p>
                    <p className="font-semibold text-[#2E2118]">{selected?.quantity || 1}</p>
                  </div>
                </div>
              )}

              {/* Message */}
              {selected?.message && (
                <div className="bg-[#F5EBDD] rounded-[12px] p-4">
                  <p className="text-[11px] uppercase tracking-wide text-[#2E2118]/50 mb-1">Message</p>
                  <p className="text-[#2E2118] whitespace-pre-wrap">{selected.message}</p>
                </div>
              )}

              {!selected?.product?.name && !selected?.message && (
                <div className="bg-[#F8F5F0] rounded-[12px] p-4 text-[#2E2118]/50 text-[14px]">
                  No additional details.
                </div>
              )}
            </div>

            {/* Bottom bar */}
            <div className="border-t border-[#EADFCE] px-5 py-3 flex items-center gap-2 bg-white">
              <a
                href={waLink(settings?.whatsapp, `Hi ${selected?.name || ""}, regarding your enquiry.`)}
                target="_blank"
                rel="noreferrer"
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] bg-green-600 text-white text-[14px] font-medium hover:bg-green-700"
              >
                <MessageCircle size={16} /> WhatsApp
              </a>
              <a
                href={`tel:${selected?.phone || ""}`}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] bg-[#F8F5F0] text-[#2E2118] text-[14px] font-medium hover:bg-[#EADFCE]"
              >
                <Phone size={16} /> Call
              </a>
              <button
                onClick={() => setToDelete(selected._id)}
                className="p-2.5 rounded-[12px] bg-red-50 text-red-700 hover:bg-red-100"
                title="Delete"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete enquiry?"
        message="This cannot be undone."
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}