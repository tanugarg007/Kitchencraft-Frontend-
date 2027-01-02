import { Fragment, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../../services/api.js";
import toast from "react-hot-toast";

const STATUS_COLORS = {
  placed: "bg-sky-100 text-sky-700 border-sky-200",
  confirmed: "bg-indigo-100 text-indigo-700 border-indigo-200",
  shipped: "bg-amber-100 text-amber-700 border-amber-200",
  delivered: "bg-emerald-100 text-emerald-700 border-emerald-200",
  cancelled: "bg-rose-100 text-rose-700 border-rose-200",
};

const STATUS_DOT = {
  placed: "bg-sky-500",
  confirmed: "bg-indigo-500",
  shipped: "bg-amber-500",
  delivered: "bg-emerald-500",
  cancelled: "bg-rose-500",
};

const PAYMENT_COLORS = {
  pending: "text-amber-600",
  paid: "text-emerald-600",
  failed: "text-rose-600",
};

const STEPS = ["placed", "confirmed", "shipped", "delivered"];

const NOTIFY_COLORS = {
  sent: "bg-emerald-100 text-emerald-700 border-emerald-200",
  failed: "bg-rose-100 text-rose-700 border-rose-200",
  pending: "bg-sky-100 text-sky-700 border-sky-200",
  sending: "bg-sky-100 text-sky-700 border-sky-200",
  skipped: "bg-stone-100 text-stone-600 border-stone-200",
};

const fmtTime = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

export default function OrdersAdmin() {
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState(searchParams.get("order") || null);
  const [retrying, setRetrying] = useState(false);
  const [shipOrder, setShipOrder] = useState(null);
  const [shipForm, setShipForm] = useState({
    customerName: "", phone: "", address: "", city: "", pincode: "", state: "",
    productName: "", qty: 1, weight: 0.5, length: 10, width: 10, height: 10,
    pickupAddress: "", paymentType: "Prepaid", shippingCharges: 0, total: 0,
    awbCode: "", courierName: "", trackingUrl: "",
  });
  const [couriers, setCouriers] = useState([]);
  const [shipLoading, setShipLoading] = useState(false);
  const [manualMode, setManualMode] = useState(false);

  const load = () => {
    setLoading(true);
    api.get("/orders")
      .then((r) => { setOrders(Array.isArray(r.data) ? r.data : []); setError(""); })
      .catch((e) => { setError(e.response?.data?.message || e.message || "Failed to load"); toast.error("Failed to load orders"); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  // Open the order passed in the URL (from the dashboard) and scroll to it.
  useEffect(() => {
    const target = searchParams.get("order");
    if (target) setExpanded(target);
  }, [searchParams]);

  useEffect(() => {
    if (!expanded) return;
    const el = document.getElementById(`order-row-${expanded}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [expanded, loading]);

  const retryNotifications = async (id) => {
    setRetrying(true);
    try {
      await api.post(`/orders/${id}/notifications/retry`);
      toast.success("Notifications retried");
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || "Retry failed");
    } finally {
      setRetrying(false);
    }
  };

  const update = async (id, status) => {
    try { await api.put(`/orders/${id}/status`, { status }); toast.success("Status updated"); load(); }
    catch { toast.error("Update failed"); }
  };

  const openShipModal = (o) => {
    const items = o.items || [];
    setShipOrder(o);
    setManualMode(false);
    setCouriers([]);
    setShipForm({
      customerName: o.shippingAddress?.name || "",
      phone: o.shippingAddress?.phone || "",
      address: o.shippingAddress?.address || "",
      city: o.shippingAddress?.city || "",
      pincode: o.shippingAddress?.pincode || "",
      state: "",
      productName: items.map((i) => i.name).join(", "),
      qty: items.reduce((s, i) => s + (i.qty || 1), 0) || 1,
      weight: 0.5,
      length: 10,
      width: 10,
      height: 10,
      pickupAddress: "",
      paymentType: o.paymentMethod === "cod" ? "COD" : "Prepaid",
      shippingCharges: 0,
      total: o.total || 0,
    });
  };

  const checkServiceability = async () => {
    if (!shipOrder) return;
    setShipLoading(true);
    try {
      const { data } = await api.post(`/orders/${shipOrder._id}/shipping/serviceability`, {
        weight: Number(shipForm.weight),
        cod: shipForm.paymentType === "COD",
      });
      const list = data?.data?.available_courier_companies || data?.available_courier_companies || [];
      setCouriers(Array.isArray(list) ? list : []);
      if (!list?.length) toast.error("No couriers available for this PIN code");
      else toast.success("Courier services loaded");
    } catch (e) {
      toast.error(e.response?.data?.message || "Serviceability check failed");
    } finally {
      setShipLoading(false);
    }
  };

  const bookShipment = async (courier) => {
    if (!shipOrder) return;
    setShipLoading(true);
    try {
      const { data } = await api.post(`/orders/${shipOrder._id}/shipping/book`, {
        weight: Number(shipForm.weight),
        length: Number(shipForm.length),
        width: Number(shipForm.width),
        height: Number(shipForm.height),
        paymentType: shipForm.paymentType,
        shippingCharges: Number(shipForm.shippingCharges),
        deliveryState: shipForm.state,
        pickupAddress: shipForm.pickupAddress,
        courierId: courier?.courier_company_id || courier?.id,
        estimatedDeliveryDate: courier?.etd,
      });
      toast.success("Shipment booked successfully");
      setShipOrder(null);
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || "Booking failed");
    } finally {
      setShipLoading(false);
    }
  };

  const saveManualShipment = async () => {
    if (!shipOrder) return;
    setShipLoading(true);
    try {
      await api.post(`/orders/${shipOrder._id}/shipping/manual`, {
        awbCode: shipForm.awbCode,
        courierName: shipForm.courierName,
        trackingUrl: shipForm.trackingUrl,
        pickupAddress: shipForm.pickupAddress,
        weight: Number(shipForm.weight),
        length: Number(shipForm.length),
        width: Number(shipForm.width),
        height: Number(shipForm.height),
        shippingCharges: Number(shipForm.shippingCharges),
        paymentType: shipForm.paymentType,
        status: "Shipped",
      });
      toast.success("Manual shipment saved");
      setShipOrder(null);
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || "Save failed");
    } finally {
      setShipLoading(false);
    }
  };

  const cancelShipment = async (id) => {
    try { await api.post(`/orders/${id}/shipping/cancel`); toast.success("Shipment cancelled"); load(); }
    catch { toast.error("Cancel failed"); }
  };

  const pending = orders.filter((o) => o.orderStatus !== "delivered" && o.orderStatus !== "cancelled").length;
  const completed = orders.filter((o) => o.orderStatus === "delivered").length;
  const cancelled = orders.filter((o) => o.orderStatus === "cancelled").length;
  const revenue = orders.filter((o) => o.orderStatus === "delivered").reduce((s, o) => s + (Number(o.total) || 0), 0);

  const filtered = filter === "all" ? orders : orders.filter((o) => o.orderStatus === filter);

  const stepIndex = (status) => {
    const i = STEPS.indexOf(status);
    return i === -1 ? 0 : i;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[30px] font-bold text-[#2E2118] tracking-tight">Orders</h1>
          <p className="text-sm text-[#2E2118]/60 mt-1">Manage and track customer orders</p>
        </div>
        <button onClick={load} className="px-4 py-2 text-sm font-medium rounded-xl border border-[#EADFCE] bg-white hover:bg-[#F5EBDD] shadow-sm transition">
          ↻ Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Orders", value: orders.length, color: "from-[#7A4E2D] to-[#A0673A]", icon: "📦" },
          { label: "Pending", value: pending, color: "from-amber-500 to-amber-600", icon: "⏳" },
          { label: "Completed", value: completed, color: "from-emerald-500 to-emerald-600", icon: "✅" },
          { label: "Revenue", value: `₹${revenue.toLocaleString("en-IN")}`, color: "from-indigo-500 to-indigo-600", icon: "💰" },
        ].map((c) => (
          <div key={c.label} className={`bg-gradient-to-br ${c.color} text-white rounded-2xl p-5 shadow-md`}>
            <div className="flex items-center justify-between">
              <p className="text-3xl font-bold">{c.value}</p>
              <span className="text-2xl opacity-80">{c.icon}</span>
            </div>
            <p className="text-xs uppercase tracking-widest opacity-80 mt-2">{c.label}</p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {["all", "placed", "confirmed", "shipped", "delivered", "cancelled"].map((s) => {
          const count = s === "all" ? orders.length : orders.filter((o) => o.orderStatus === s).length;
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
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white border border-[#EADFCE] rounded-2xl p-6 animate-pulse h-40" />
          ))}
        </div>
      )}
      {error && <p className="text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-4">{error}</p>}

      {!loading && !error && filtered.length === 0 && (
        <div className="bg-white border border-[#EADFCE] rounded-2xl p-12 text-center">
          <p className="text-4xl mb-3">🛒</p>
          <p className="text-[#2E2118]/60">No orders found for this filter.</p>
        </div>
      )}

      <div className="bg-white border border-[#EADFCE] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-[14px]">
            <thead className="bg-[#F8F5F0] text-[#2E2118]/70">
              <tr>
                <th className="px-4 py-3 text-left">Order</th>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-left">Customer</th>
                <th className="px-4 py-3 text-left">Payment</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length ? filtered.map((o) => {
                const isExpanded = expanded === o._id;
                const currentStep = stepIndex(o.orderStatus);
                const itemCount = (o.items || []).reduce((s, i) => s + (i.qty || 1), 0);
                return (
                  <Fragment key={o._id}>
                    <tr key={o._id} id={`order-row-${o._id}`} className="border-t border-[#EADFCE]/50">
                      <td className="px-4 py-3 font-semibold">#{String(o._id).slice(-8).toUpperCase()}</td>
                      <td className="px-4 py-3 text-[#2E2118]/70">
                        {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{o.user?.name || "Guest"}</p>
                        <p className="text-xs text-[#2E2118]/60">{o.user?.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="capitalize font-medium">{o.paymentMethod}</p>
                        <p className={`text-xs font-bold capitalize ${PAYMENT_COLORS[o.paymentStatus] || ""}`}>{o.paymentStatus}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#7A4E2D]">₹{o.total}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${STATUS_COLORS[o.orderStatus] || "bg-gray-100 text-gray-700 border-gray-200"}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[o.orderStatus] || "bg-gray-500"}`} />
                            {o.orderStatus}
                          </span>
                          <select
                            value={o.orderStatus}
                            onChange={(e) => update(o._id, e.target.value)}
                            className="border border-[#EADFCE] rounded-xl px-2 py-1 text-xs bg-white font-medium"
                          >
                            {["placed", "confirmed", "shipped", "delivered", "cancelled"].map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2 items-center">
                          <button
                            onClick={() => setExpanded(isExpanded ? null : o._id)}
                            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#EADFCE] bg-white hover:bg-[#F5EBDD] transition"
                          >
                            {isExpanded ? "Hide" : `View (${itemCount})`}
                          </button>
                          {o.orderStatus === "confirmed" && !(o.shipment?.awbCode || o.shipment?.shipmentId) && (
                            <button onClick={() => openShipModal(o)} className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#7A4E2D] text-white hover:bg-[#5e3a20] transition shadow-sm">
                              🚚 Ship Order
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr key={`${o._id}-details`} className="border-t border-[#EADFCE]/50 bg-[#FBF6EE]">
                        <td colSpan={7} className="px-4 py-4 space-y-4">
                          {o.orderStatus !== "cancelled" && (
                            <div>
                              <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-[#2E2118]/50 mb-2">
                                {STEPS.map((s) => (
                                  <span key={s} className={currentStep >= STEPS.indexOf(s) ? "text-[#7A4E2D] font-semibold" : ""}>{s}</span>
                                ))}
                              </div>
                              <div className="h-1.5 bg-[#EADFCE] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-[#7A4E2D] to-[#A0673A] rounded-full transition-all duration-500"
                                  style={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
                                />
                              </div>
                            </div>
                          )}

                          <div className="space-y-3">
                            {(o.items || []).map((it, idx) => (
                              <div key={idx} className="flex items-center gap-4">
                                {it.image ? (
                                  <img src={it.image} alt={it.name} className="w-12 h-12 object-contain rounded-xl border border-[#EADFCE] bg-white" />
                                ) : (
                                  <div className="w-12 h-12 rounded-xl border border-[#EADFCE] bg-[#F5EBDD] flex items-center justify-center text-[#2E2118]/40 text-xs">No img</div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-[#2E2118] truncate">{it.name}</p>
                                  <p className="text-xs text-[#2E2118]/60 mt-0.5">Qty: {it.qty} × ₹{it.price}</p>
                                </div>
                                <p className="font-bold text-[#2E2118]">
                                  ₹{(parseFloat((String(it.price ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/) || ["0"])[0]) || 0) * (it.qty || 1)}
                                </p>
                              </div>
                            ))}
                          </div>

                          <div>
                            <div className="flex items-center justify-between gap-3 mb-2">
                              <p className="text-[10px] text-[#2E2118]/50 uppercase tracking-widest">Shopkeeper notifications</p>
                              <button
                                onClick={() => retryNotifications(o._id)}
                                disabled={retrying}
                                className="px-3 py-1 text-xs font-medium rounded-lg border border-[#EADFCE] bg-white hover:bg-[#F5EBDD] disabled:opacity-60 transition"
                              >
                                {retrying ? "Retrying..." : "Retry notifications"}
                              </button>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-2">
                              {[["Email", o.notifications?.email], ["WhatsApp", o.notifications?.whatsapp]].map(([label, n]) => (
                                <div key={label} className="rounded-xl border border-[#EADFCE] bg-white px-3 py-2 text-xs">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-[#2E2118]">{label}</span>
                                    <span className={`px-2 py-0.5 rounded-full font-semibold border ${NOTIFY_COLORS[n?.status] || "bg-stone-100 text-stone-600 border-stone-200"}`}>
                                      {n?.status || "not started"}
                                    </span>
                                  </div>
                                  <div className="mt-1 text-[11px] text-[#2E2118]/60 space-y-0.5">
                                    {n?.sentAt && <p>Sent: {fmtTime(n.sentAt)}</p>}
                                    {n?.lastAttemptAt && !n?.sentAt && <p>Last try: {fmtTime(n.lastAttemptAt)}</p>}
                                    {n?.nextRetryAt && n?.status === "failed" && <p>Next retry: {fmtTime(n.nextRetryAt)}</p>}
                                    {n?.attempts > 0 && <p>Tries: {n.attempts}</p>}
                                    {n?.lastError && <p className="text-rose-600 break-words">{n.lastError}</p>}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-6 text-sm">
                            {o.shippingAddress && (
                              <div>
                                <p className="text-[10px] text-[#2E2118]/50 uppercase tracking-widest">Ship to</p>
                                <p className="text-sm text-[#2E2118]">{o.shippingAddress.name}</p>
                                <p className="text-xs text-[#2E2118]/60">{o.shippingAddress.address}, {o.shippingAddress.city} - {o.shippingAddress.pincode}</p>
                              </div>
                            )}
                            {o.needsConfirmation && (
                              <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-100 text-amber-700 self-center">Needs confirmation</span>
                            )}
                            {o.shipment?.awbCode && (
                              <>
                                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 self-center">AWB: {o.shipment.awbCode}</span>
                                <button onClick={() => cancelShipment(o._id)} className="px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 transition self-center">Cancel Shipment</button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              }) : (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-[#2E2118]/50">No orders found for this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {shipOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-[#EADFCE] p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#2E2118]">Ship Order #{String(shipOrder._id).slice(-8).toUpperCase()}</h3>
              <button onClick={() => setShipOrder(null)} className="text-[#2E2118]/60 hover:text-[#2E2118]">✕</button>
            </div>

            <div className="flex gap-2 mb-4">
              <button onClick={() => setManualMode(false)} className={`px-3 py-1.5 text-sm rounded-lg border ${!manualMode ? "bg-[#7A4E2D] text-white border-[#7A4E2D]" : "bg-white text-[#2E2118] border-[#EADFCE]"}`}>Shiprocket</button>
              <button onClick={() => setManualMode(true)} className={`px-3 py-1.5 text-sm rounded-lg border ${manualMode ? "bg-[#7A4E2D] text-white border-[#7A4E2D]" : "bg-white text-[#2E2118] border-[#EADFCE]"}`}>Manual Entry</button>
            </div>

            {!manualMode ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Customer Name</label>
                    <input value={shipForm.customerName} readOnly className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] bg-[#FBF6EE] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Phone</label>
                    <input value={shipForm.phone} readOnly className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] bg-[#FBF6EE] text-sm" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-semibold text-[#2E2118]/60">Delivery Address</label>
                    <input value={`${shipForm.address}, ${shipForm.city} - ${shipForm.pincode}`} readOnly className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] bg-[#FBF6EE] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Destination State</label>
                    <input value={shipForm.state} onChange={(e) => setShipForm({ ...shipForm, state: e.target.value })} placeholder="State" className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Product</label>
                    <input value={shipForm.productName} readOnly className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] bg-[#FBF6EE] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Qty</label>
                    <input value={shipForm.qty} readOnly className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] bg-[#FBF6EE] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Weight (kg)</label>
                    <input type="number" step="0.1" value={shipForm.weight} onChange={(e) => setShipForm({ ...shipForm, weight: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Length (cm)</label>
                    <input type="number" value={shipForm.length} onChange={(e) => setShipForm({ ...shipForm, length: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Width (cm)</label>
                    <input type="number" value={shipForm.width} onChange={(e) => setShipForm({ ...shipForm, width: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Height (cm)</label>
                    <input type="number" value={shipForm.height} onChange={(e) => setShipForm({ ...shipForm, height: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Payment Type</label>
                    <select value={shipForm.paymentType} onChange={(e) => setShipForm({ ...shipForm, paymentType: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] text-sm">
                      <option value="Prepaid">Prepaid</option>
                      <option value="COD">COD</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Shipping Charges</label>
                    <input type="number" value={shipForm.shippingCharges} onChange={(e) => setShipForm({ ...shipForm, shippingCharges: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Order Amount</label>
                    <input value={shipForm.total} readOnly className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] bg-[#FBF6EE] text-sm" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-semibold text-[#2E2118]/60">Pickup Address</label>
                    <input value={shipForm.pickupAddress} onChange={(e) => setShipForm({ ...shipForm, pickupAddress: e.target.value })} placeholder="Shop pickup address" className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] text-sm" />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button onClick={checkServiceability} disabled={shipLoading} className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#7A4E2D] text-white hover:bg-[#5e3a20] disabled:opacity-60 transition">
                    {shipLoading ? "Checking..." : "Check Serviceability"}
                  </button>
                </div>

                {couriers.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-[#2E2118]">Available Couriers</p>
                    {couriers.map((c, idx) => (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[#EADFCE] bg-[#FBF6EE]">
                        <div>
                          <p className="font-semibold text-[#2E2118] text-sm">{c.courier_name}</p>
                          <p className="text-xs text-[#2E2118]/60">ETD: {c.etd || "-"} • Rating: {c.rating || "-"}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <p className="font-bold text-[#7A4E2D]">₹{c.rate || c.freight_charge || 0}</p>
                          <button onClick={() => bookShipment(c)} disabled={shipLoading} className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition">
                            Book
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Courier Name</label>
                    <input value={shipForm.courierName} onChange={(e) => setShipForm({ ...shipForm, courierName: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">AWB / Tracking ID</label>
                    <input value={shipForm.awbCode} onChange={(e) => setShipForm({ ...shipForm, awbCode: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] text-sm" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-semibold text-[#2E2118]/60">Tracking URL</label>
                    <input value={shipForm.trackingUrl} onChange={(e) => setShipForm({ ...shipForm, trackingUrl: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Weight (kg)</label>
                    <input type="number" step="0.1" value={shipForm.weight} onChange={(e) => setShipForm({ ...shipForm, weight: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#2E2118]/60">Shipping Charges</label>
                    <input type="number" value={shipForm.shippingCharges} onChange={(e) => setShipForm({ ...shipForm, shippingCharges: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-lg border border-[#EADFCE] text-sm" />
                  </div>
                </div>
                <button onClick={saveManualShipment} disabled={shipLoading} className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition">
                  {shipLoading ? "Saving..." : "Save Manual Shipment"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}