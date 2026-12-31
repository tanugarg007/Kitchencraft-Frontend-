import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api.js";
import { useCart } from "../context/CartContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSettings } from "../hooks/useSettings.js";
import toast from "react-hot-toast";

const steps = ["Address", "Payment"];

export default function Checkout() {
  const { items, total, clear } = useCart();
  const { user } = useAuth();
  const { settings } = useSettings();
  const freeShipThreshold = parseFloat(String(settings?.freeShippingThreshold || "999")) || 999;
  const deliveryCharge = parseFloat(String(settings?.deliveryCharge || "50")) || 0;
  const shippingCharge = items.length === 0 ? 0 : (total < freeShipThreshold ? deliveryCharge : 0);
  const grandTotal = total + shippingCharge;
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [method, setMethod] = useState("cod");
  const [address, setAddress] = useState({ name: user?.name || "", phone: user?.phone || "", address: "", city: "", pincode: "" });
  const [loading, setLoading] = useState(false);

  const needsConfirmation = items.some((i) => {
    const sq = Number(i.stockQty);
    return sq > 0 && Number(i.qty) > sq;
  });
  useEffect(() => { if (needsConfirmation) setMethod("cod"); }, [needsConfirmation]);

  useEffect(() => {
    try {
      const cached = JSON.parse(localStorage.getItem("kk_address") || "null");
      if (cached) setAddress((a) => ({ ...a, ...cached, name: a.name || cached.name || "", phone: a.phone || cached.phone || "" }));
    } catch {}
  }, []);
  useEffect(() => {
    if (!user) return;
    api.get("/orders/mine").then((r) => {
      const orders = Array.isArray(r.data) ? r.data : [];
      const latest = orders[0]?.shippingAddress;
      if (latest && (latest.name || latest.address)) {
        setAddress((a) => ({
          name: a.name || latest.name || "",
          phone: a.phone || latest.phone || "",
          address: a.address || latest.address || "",
          city: a.city || latest.city || "",
          pincode: a.pincode || latest.pincode || "",
        }));
      }
    }).catch(() => {});
  }, [user]);

  const loadRazorpay = () => new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

  const goToPayment = () => {
    if (!address.name || !address.phone || !address.address || !address.city || !address.pincode) {
      toast.error("Fill all address fields");
      return;
    }
    localStorage.setItem("kk_address", JSON.stringify(address));
    setStep(1);
  };

  const placeOrder = async () => {
    if (!address.name || !address.phone || !address.address || !address.city || !address.pincode) {
      toast.error("Fill all address fields"); return;
    }
    setLoading(true);
    try {
      const payload = { items: items.map((i) => ({ productId: i._id, qty: i.qty })), shippingAddress: address, paymentMethod: needsConfirmation ? "cod" : method };
      const { data } = await api.post("/orders", payload);
      if (method === "razorpay") {
        if (!data.razorpayOrder || !data.key) {
          toast.error("Online payment is not available right now. Please choose Cash on Delivery.");
          setLoading(false);
          return;
        }
        const ok = await loadRazorpay();
        if (!ok) { toast.error("Razorpay failed to load"); setLoading(false); return; }
        const options = {
          key: data.key,
          amount: data.razorpayOrder.amount,
          currency: "INR",
          name: settings?.shopName || "KitchenKart",
          order_id: data.razorpayOrder.id,
          handler: async (response) => {
            try {
              await api.post("/orders/verify", {
                orderId: data.order._id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
              });
              clear();
              toast.success("Payment successful");
              navigate("/order-success", { state: { orderId: data.order._id, total: data.order?.total ?? grandTotal, method: "razorpay" } });
            } catch { toast.error("Verification failed"); }
          },
          prefill: { name: address.name, contact: address.phone },
          theme: { color: "#43291B" },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        clear();
        toast.success(method === "paytm" ? "Order placed. Complete payment via Paytm." : "Order placed (COD)");
        navigate("/order-success", { state: { orderId: data.order._id, total: data.order?.total ?? grandTotal, method } });
      }
    } catch (e) {
      toast.error(e.response?.data?.message || "Order failed");
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 text-center">
        <p className="text-gray-500 mb-4">Your cart is empty.</p>
        <Link to="/catalog" style={{ color: "#fff" }} className="inline-block bg-[#43291B] text-white px-5 py-2.5 rounded-full text-sm font-semibold">Start shopping</Link>
      </div>
    );
  }

  const inputClass = "w-full rounded-xl border border-[#E8DFC8] bg-[#FFFCF5] px-3.5 py-2.5 text-sm text-[#43291B] outline-none transition focus:border-[#43291B] focus:ring-2 focus:ring-[#43291B]/10";

  return (
    <div className="bg-[#F7F8FA] min-h-[70vh]">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="font-display text-3xl mb-6 text-[#43291B]">Checkout</h1>

        {/* Stepper */}
        <div className="mb-5 bg-white rounded-2xl border border-[#E8DFC8] shadow-sm px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            {steps.map((s, i) => (
              <div key={s} className="flex items-center flex-1 last:flex-none">
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 transition ${i <= step ? "bg-[#43291B] text-white border-[#43291B]" : "bg-[#F6ECD8] text-[#6B5545] border-[#E8DFC8]"}`}>
                    {i + 1}
                  </div>
                  <span className={`text-[11px] font-semibold ${i <= step ? "text-[#43291B]" : "text-[#6B5545]"}`}>{s}</span>
                </div>
                {i < steps.length - 1 && <div className={`flex-1 h-0.5 mx-2 mt-[-14px] ${i < step ? "bg-[#43291B]" : "bg-[#E8DFC8]"}`} />}
              </div>
            ))}
          </div>
        </div>

        {/* Order summary */}
        <div className="bg-white border border-[#E8DFC8] rounded-xl p-6 mb-4">
          <h2 className="font-semibold mb-3">Order summary ({items.length} item{items.length > 1 ? "s" : ""})</h2>
          <div className="space-y-3 mb-3">
            {items.map((i) => (
              <div key={i._id} className="flex items-center gap-3">
                {i.image && <img src={i.image} alt={i.name} className="w-12 h-12 object-contain rounded border" />}
                <div className="flex-1">
                  <p className="text-sm font-medium">{i.name}</p>
                  <p className="text-xs text-charcoal/60">Qty: {i.qty}</p>
                </div>
                <p className="text-sm font-semibold">₹{((parseFloat((String(i.price ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/) || ["0"])[0]) || 0) * i.qty).toFixed(2)}</p>
              </div>
            ))}
          </div>
          {shippingCharge > 0 && <p className="text-sm text-charcoal/60">Shipping charge: ₹{shippingCharge.toFixed(2)} (free above ₹{freeShipThreshold})</p>}
          {shippingCharge === 0 && <p className="text-sm text-green-700">Free shipping applied</p>}
          <p className="font-semibold border-t pt-3 mt-2">Total: ₹{grandTotal.toFixed(2)}</p>
        </div>

        {step === 0 && (
          <>
            <div className="bg-white border border-[#E8DFC8] rounded-xl p-6 mb-4">
              <h2 className="font-semibold mb-3">Shipping address</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#6B5545] mb-1">Full Name</label>
                  <input value={address.name} onChange={(e) => setAddress({ ...address, name: e.target.value })} placeholder="Enter your name" className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6B5545] mb-1">Phone Number</label>
                  <input value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} placeholder="10-digit mobile" className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6B5545] mb-1">City</label>
                  <input value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} placeholder="City" className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6B5545] mb-1">Pincode</label>
                  <input value={address.pincode} onChange={(e) => setAddress({ ...address, pincode: e.target.value })} placeholder="6-digit pincode" className={inputClass} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#6B5545] mb-1">Full Address</label>
                  <textarea value={address.address} onChange={(e) => setAddress({ ...address, address: e.target.value })} placeholder="House no, street, area, landmark" rows={3} className={inputClass + " resize-none"} />
                </div>
              </div>
            </div>
            <button
              onClick={goToPayment}
              className="w-full bg-[#E8742C] hover:bg-[#D96520] text-white font-bold py-3 rounded-full shadow flex items-center justify-center gap-2 transition"
            >
              CONTINUE
            </button>
          </>
        )}

        {step === 1 && (
          <>
            <div className="bg-white border border-[#E8DFC8] rounded-xl p-6 mb-4">
              <h2 className="font-semibold mb-3">Payment method</h2>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="radio" name="paymethod" value="cod" checked={method === "cod"} onChange={() => setMethod("cod")} />
                  Cash on Delivery
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="radio" name="paymethod" value="paytm" checked={method === "paytm"} onChange={() => setMethod("paytm")} />
                  Paytm (UPI / Wallet / Card)
                </label>
              </div>
              {needsConfirmation && <p className="text-sm text-amber-700 mt-2">We will confirm availability for your order before delivery.</p>}
              {method === "paytm" && <p className="text-sm text-charcoal/60 mt-2">You will be redirected to Paytm to complete payment.</p>}
              <button onClick={() => setStep(0)} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#43291B] hover:underline">
                Back to address
              </button>
            </div>
            <button
              onClick={() => setConfirmOpen(true)}
              disabled={loading}
              className="w-full bg-[#E8742C] hover:bg-[#D96520] disabled:opacity-60 text-white font-bold py-3 rounded-full shadow flex items-center justify-center gap-2 transition"
            >
              {loading ? "Processing..." : "PLACE ORDER"}
            </button>
          </>
        )}
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-[#E8DFC8] p-6">
            <h3 className="text-lg font-bold text-[#43291B] mb-2">Confirm Order</h3>
            <div className="border-t border-[#E8DFC8] my-3" />
            <div className="space-y-2 mb-3 max-h-48 overflow-y-auto">
              {items.map((i) => (
                <div key={i._id} className="flex justify-between gap-2 text-sm text-[#212121]">
                  <span className="font-semibold line-clamp-1">{i.name} × {i.qty}</span>
                  <span className="shrink-0 font-semibold">₹{((parseFloat((String(i.price ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/) || ["0"])[0]) || 0) * i.qty).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <p className="text-sm font-semibold text-[#212121] border-t border-[#E8DFC8] pt-3 mb-1">Total: ₹{grandTotal.toFixed(2)}</p>
            <p className="text-sm text-[#6B5545] mb-5">Are you sure you want to place this order?</p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmOpen(false)}
                disabled={loading}
                className="flex-1 py-2.5 rounded-full border border-[#E8DFC8] text-[#43291B] font-semibold hover:bg-[#F6ECD8] transition"
              >
                Cancel
              </button>
              <button
                onClick={() => { setConfirmOpen(false); placeOrder(); }}
                disabled={loading}
                className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-[#E8742C] to-[#D96520] text-white font-bold disabled:opacity-60 transition"
              >
                {loading ? "Processing..." : "Confirm Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
