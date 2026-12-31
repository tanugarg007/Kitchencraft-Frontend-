import { useEffect, useState } from "react";
import api from "../../services/api.js";
import toast from "react-hot-toast";

const PAYMENT_COLORS = {
  paid: "bg-emerald-100 text-emerald-700 border-emerald-200",
  pending: "bg-amber-100 text-amber-700 border-amber-200",
  failed: "bg-rose-100 text-rose-700 border-rose-200",
};

const METHOD_LABEL = {
  cod: "Cash on Delivery",
  razorpay: "Razorpay",
  paytm: "Paytm",
};

export default function PaymentsAdmin() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  const load = () => {
    setLoading(true);
    api.get("/orders")
      .then((r) => { setOrders(Array.isArray(r.data) ? r.data : []); setError(""); })
      .catch((e) => { setError(e.response?.data?.message || e.message || "Failed to load"); toast.error("Failed to load payments"); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const updatePayment = async (id, paymentStatus) => {
    try {
      await api.put(`/orders/${id}/payment-status`, { paymentStatus });
      toast.success("Payment status updated");
      load();
    } catch {
      toast.error("Update failed");
    }
  };

  const paid = orders.filter((o) => o.paymentStatus === "paid");
  const pending = orders.filter((o) => o.paymentStatus === "pending");
  const failed = orders.filter((o) => o.paymentStatus === "failed");
  const paidAmount = paid.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const pendingAmount = pending.reduce((s, o) => s + (Number(o.total) || 0), 0);

  const filtered = filter === "all" ? orders : orders.filter((o) => o.paymentStatus === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[30px] font-bold text-[#2E2118] tracking-tight">Payments</h1>
          <p className="text-sm text-[#2E2118]/60 mt-1">Track customer payments and status</p>
        </div>
        <button onClick={load} className="px-4 py-2 text-sm font-medium rounded-xl border border-[#EADFCE] bg-white hover:bg-[#F5EBDD] shadow-sm transition">
          ↻ Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Payments", value: orders.length, color: "from-[#7A4E2D] to-[#A0673A]" },
          { label: "Paid", value: `₹${paidAmount.toLocaleString("en-IN")}`, color: "from-emerald-500 to-emerald-600" },
          { label: "Pending", value: `₹${pendingAmount.toLocaleString("en-IN")}`, color: "from-amber-500 to-amber-600" },
          { label: "Failed", value: failed.length, color: "from-rose-500 to-rose-600" },
        ].map((c) => (
          <div key={c.label} className={`bg-gradient-to-br ${c.color} text-white rounded-2xl p-5 shadow-md`}>
            <p className="text-2xl font-bold">{c.value}</p>
            <p className="text-xs uppercase tracking-widest opacity-80 mt-2">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-2 flex-wrap">
        {["all", "paid", "pending", "failed"].map((s) => {
          const count = s === "all" ? orders.length : orders.filter((o) => o.paymentStatus === s).length;
          return (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-4 py-2 text-sm font-medium rounded-full border transition shadow-sm ${
                filter === s
                  ? "bg-[#7A4E2D] text-white border-[#7A4E2D]"
                  : "bg-white text-[#2E2118] border-[#EADFCE] hover:bg-[#F5EBDD]"
              }`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)} <span className="opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      {loading && (
        <div className="bg-white border border-[#EADFCE] rounded-2xl p-6 animate-pulse h-40" />
      )}
      {error && <p className="text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-4">{error}</p>}

      {!loading && !error && (
        <div className="bg-white border border-[#EADFCE] rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-[14px]">
              <thead className="bg-[#F8F5F0] text-[#2E2118]/70">
                <tr>
                  <th className="px-4 py-3 text-left">Order</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Customer</th>
                  <th className="px-4 py-3 text-left">Method</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Change</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length ? filtered.map((o) => (
                  <tr key={o._id} className="border-t border-[#EADFCE]/50">
                    <td className="px-4 py-3 font-semibold">#{String(o._id).slice(-8).toUpperCase()}</td>
                    <td className="px-4 py-3 text-[#2E2118]/70">
                      {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{o.user?.name || "Guest"}</p>
                      <p className="text-xs text-[#2E2118]/60">{o.user?.email}</p>
                    </td>
                    <td className="px-4 py-3">{METHOD_LABEL[o.paymentMethod] || o.paymentMethod}</td>
                    <td className="px-4 py-3 text-right font-bold text-[#7A4E2D]">₹{o.total}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${PAYMENT_COLORS[o.paymentStatus] || "bg-stone-100 text-stone-700 border-stone-200"}`}>
                        {o.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={o.paymentStatus}
                        onChange={(e) => updatePayment(o._id, e.target.value)}
                        className="border border-[#EADFCE] rounded-xl px-3 py-1.5 text-sm bg-white font-medium"
                      >
                        {["pending", "paid", "failed"].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-[#2E2118]/50">No payments found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
