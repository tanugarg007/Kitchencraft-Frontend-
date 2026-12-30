import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api.js";
import { useCart } from "../context/CartContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSettings } from "../hooks/useSettings.js";
import toast from "react-hot-toast";

export default function Checkout() {
  const { items, total, clear } = useCart();
  const [showSummary, setShowSummary] = useState(true);
  const { user } = useAuth();
  const { settings } = useSettings();
  const freeShipThreshold = parseFloat(String(settings?.freeShippingThreshold || "999")) || 999;
  const deliveryCharge = parseFloat(String(settings?.deliveryCharge || "50")) || 0;
  const shippingCharge = total < freeShipThreshold ? deliveryCharge : 0;
  const grandTotal = total + shippingCharge;
  const navigate = useNavigate();
  const [method, setMethod] = useState("cod");
  const [address, setAddress] = useState({ name: user?.name || "", phone: user?.phone || "", address: "", city: "", pincode: "" });
  const [loading, setLoading] = useState(false);
  const needsConfirmation = items.some((i) => {
    const sq = Number(i.stockQty);
    return sq > 0 && Number(i.qty) > sq;
  });
  useEffect(() => { if (needsConfirmation) setMethod("cod"); }, [needsConfirmation]);

  const loadRazorpay = () => new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

  const placeOrder = async () => {
    if (!address.name || !address.phone || !address.address || !address.city || !address.pincode) {
      toast.error("Fill all address fields"); return;
    }
    setLoading(true);
    try {
      const payload = { items: items.map((i) => ({ productId: i._id, qty: i.qty })), shippingAddress: address, paymentMethod: needsConfirmation ? "cod" : method };
      const { data } = await api.post("/orders", payload);
      if (method === "razorpay") {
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
              navigate("/account");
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
        navigate("/account");
      }
    } catch (e) {
      toast.error(e.response?.data?.message || "Order failed");
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) return <div className="max-w-3xl mx-auto px-4 py-8">Your cart is empty.</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl mb-6">Checkout</h1>
      <div className="bg-white border rounded-xl p-6 mb-4">
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-semibold">Order summary ({items.length} item{items.length > 1 ? "s" : ""})</h2>
          <button onClick={() => setShowSummary((v) => !v)} className="text-sm text-terracotta">{showSummary ? "Hide" : "Show"}</button>
        </div>
        {showSummary && (
          <div className="space-y-3 mb-3">
            {items.map((i) => (
              <div key={i._id} className="flex items-center gap-3">
                <img src={i.image} alt={i.name} className="w-12 h-12 object-contain rounded border" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{i.name}</p>
                  <p className="text-xs text-charcoal/60">Qty: {i.qty}</p>
                </div>
                <p className="text-sm font-semibold">₹{( (parseFloat(String(i.price || "0").replace(/[^0-9.]/g, "")) || 0) * i.qty).toFixed(2)}</p>
              </div>
            ))}
          </div>
        )}
        {shippingCharge > 0 && <p className="text-sm text-charcoal/60">Shipping charge: ₹{shippingCharge.toFixed(2)} (free above ₹{freeShipThreshold})</p>}
        {shippingCharge === 0 && <p className="text-sm text-green-700">Free shipping applied</p>}
        <p className="font-semibold border-t pt-3">Total: ₹{grandTotal.toFixed(2)}</p>
      </div>
      <div className="bg-white border rounded-xl p-6 mb-4">
        <h2 className="font-semibold mb-3">Shipping address</h2>
        {["name","phone","address","city","pincode"].map((f) => (
          <input key={f} value={address[f]} onChange={(e) => setAddress({ ...address, [f]: e.target.value })} placeholder={f} className="w-full border rounded px-3 py-2 mb-2 text-sm" />
        ))}
      </div>
      <div className="bg-white border rounded-xl p-6 mb-4">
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
      </div>
      <button onClick={placeOrder} disabled={loading} className="w-full btn-primary py-3 rounded-full">{loading ? "Processing..." : "Place Order"}</button>
    </div>
  );
}