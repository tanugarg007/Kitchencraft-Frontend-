import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";
import { usePageTitle } from "../hooks/usePageTitle.js";

const STATUS_COLORS = {
  placed: "bg-sky-100 text-sky-700",
  confirmed: "bg-indigo-100 text-indigo-700",
  shipped: "bg-amber-100 text-amber-700",
  delivered: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-rose-100 text-rose-700",
};

const STATUS_DOT = {
  placed: "bg-sky-500",
  confirmed: "bg-indigo-500",
  shipped: "bg-amber-500",
  delivered: "bg-emerald-500",
  cancelled: "bg-rose-500",
};

const STEPS = ["placed", "confirmed", "shipped", "delivered"];

export default function Orders() {
  usePageTitle("My Orders");
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trackingMap, setTrackingMap] = useState({});
  const [trackingLoading, setTrackingLoading] = useState({});

  useEffect(() => {
    if (!user) { navigate("/login", { replace: true }); return; }
    api.get("/orders/mine")
      .then((r) => setOrders(Array.isArray(r.data) ? r.data : []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [user, navigate]);

  const pending = orders.filter((o) => o.orderStatus !== "delivered" && o.orderStatus !== "cancelled").length;
  const completed = orders.filter((o) => o.orderStatus === "delivered").length;
  const stepIndex = (s) => { const i = STEPS.indexOf(s); return i === -1 ? 0 : i; };

  const trackOrder = async (id) => {
    setTrackingLoading((prev) => ({ ...prev, [id]: true }));
    try {
      const { data } = await api.get(`/orders/${id}/shipping/track`);
      setTrackingMap((prev) => ({ ...prev, [id]: data }));
      const url = data?.order?.shipment?.trackingUrl;
      if (url) window.open(url, "_blank");
    } catch (e) {
      setTrackingMap((prev) => ({ ...prev, [id]: { error: e.response?.data?.message || "Tracking unavailable" } }));
    } finally {
      setTrackingLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <div className="container" style={{ padding: "40px 24px" }}>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[#2E2118]">My Orders</h1>
        <p className="text-sm text-text-muted mt-1">Track and manage your orders</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6 max-w-xl">
        {[
          { label: "Total", value: orders.length, color: "text-[#2E2118]" },
          { label: "Pending", value: pending, color: "text-amber-600" },
          { label: "Completed", value: completed, color: "text-emerald-600" },
        ].map((c) => (
          <div key={c.label} className="card p-4 text-center shadow-sm">
            <p className={`text-2xl font-bold ${c.color}`}>{c.value}</p>
            <p className="text-xs text-text-muted uppercase tracking-wide mt-1">{c.label}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <p className="text-text-muted">Loading...</p>
      ) : orders.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-4xl mb-3">🛒</p>
          <p className="text-text-muted">You have no orders yet.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((o) => {
            const currentStep = stepIndex(o.orderStatus);
            return (
              <div key={o._id} className="card overflow-hidden shadow-sm hover:shadow-md transition">
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-gradient-to-r from-bg-alt to-white border-b border-border">
                  <div className="flex flex-wrap items-center gap-6">
                    <div>
                      <p className="text-[10px] text-text-muted uppercase tracking-widest">Order</p>
                      <p className="font-bold">#{String(o._id).slice(-8).toUpperCase()}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-text-muted uppercase tracking-widest">Date</p>
                      <p className="text-sm font-medium">{new Date(o.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</p>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${STATUS_COLORS[o.orderStatus] || "bg-gray-100 text-gray-700"}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[o.orderStatus] || "bg-gray-500"}`} />
                    {o.orderStatus}
                  </span>
                </div>

                {o.orderStatus !== "cancelled" && (
                  <div className="px-5 py-3 border-b border-border bg-white">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-text-muted mb-2">
                      {STEPS.map((s) => (
                        <span key={s} className={currentStep >= STEPS.indexOf(s) ? "text-primary font-semibold" : ""}>{s}</span>
                      ))}
                    </div>
                    <div className="h-1.5 bg-border rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-[#A0673A] rounded-full transition-all duration-500"
                        style={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
                      />
                    </div>
                  </div>
                )}

                {o.shipment && (o.shipment.awbCode || o.shipment.shipmentId) && (
                  <div className="px-5 py-4 border-b border-border bg-white space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-widest text-text-muted">Shipment Tracking</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      <div>
                        <p className="text-[10px] text-text-muted uppercase tracking-widest">Courier</p>
                        <p className="font-medium">{o.shipment.courierName || "-"}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-text-muted uppercase tracking-widest">AWB / Tracking ID</p>
                        <p className="font-medium">{o.shipment.awbCode || "-"}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-text-muted uppercase tracking-widest">Booked On</p>
                        <p className="font-medium">{o.shipment.bookingDate ? new Date(o.shipment.bookingDate).toLocaleDateString("en-IN") : "-"}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-text-muted uppercase tracking-widest">Estimated Delivery</p>
                        <p className="font-medium">{o.shipment.estimatedDeliveryDate ? new Date(o.shipment.estimatedDeliveryDate).toLocaleDateString("en-IN") : "-"}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-700">{o.shipment.shipmentStatus || o.orderStatus}</span>
                      <button
                        onClick={() => trackOrder(o._id)}
                        disabled={trackingLoading[o._id]}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-primary text-white hover:opacity-90 disabled:opacity-60 transition"
                      >
                        {trackingLoading[o._id] ? "Tracking..." : "Track Shipment"}
                      </button>
                      {o.shipment.trackingUrl && (
                        <a href={o.shipment.trackingUrl} target="_blank" rel="noreferrer" className="text-xs text-primary underline">Open tracking page</a>
                      )}
                    </div>
                    {trackingMap[o._id]?.error && (
                      <p className="text-xs text-rose-600">{trackingMap[o._id].error}</p>
                    )}
                  </div>
                )}

                <div className="px-5 py-4 space-y-3">
                  {(o.items || []).map((it, idx) => (
                    <div key={idx} className="flex items-center gap-4">
                      {it.image ? (
                        <img src={it.image} alt={it.name} className="w-16 h-16 object-contain rounded-xl border border-border bg-white" />
                      ) : (
                        <div className="w-16 h-16 rounded-xl border border-border bg-bg-alt flex items-center justify-center text-text-muted text-xs">No img</div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{it.name}</p>
                        <p className="text-xs text-text-muted mt-0.5">Qty: {it.qty} × ₹{it.price}</p>
                      </div>
                      <p className="font-bold">₹{(parseFloat((String(it.price ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/) || ["0"])[0]) || 0) * (it.qty || 1)}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 bg-bg-alt border-t border-border">
                  <div className="flex flex-wrap gap-6 text-sm">
                    <div>
                      <p className="text-[10px] text-text-muted uppercase tracking-widest">Payment</p>
                      <p className="font-semibold capitalize">{o.paymentMethod}</p>
                      <p className="text-xs font-bold capitalize">{o.paymentStatus}</p>
                    </div>
                    {o.shippingAddress && (
                      <div>
                        <p className="text-[10px] text-text-muted uppercase tracking-widest">Ship to</p>
                        <p className="text-sm">{o.shippingAddress.name}</p>
                        <p className="text-xs text-text-muted">{o.shippingAddress.city}, {o.shippingAddress.pincode}</p>
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-text-muted uppercase tracking-widest">Total</p>
                    <p className="text-2xl font-extrabold text-primary">₹{o.total}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}