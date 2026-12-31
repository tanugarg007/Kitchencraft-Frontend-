import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSettings } from "../hooks/useSettings.js";
import toast from "react-hot-toast";
import { ArrowLeft, ShieldCheck, Truck, CreditCard, MapPin, Package, Minus, Plus, Lock, CheckCircle2, Clock, Tag, Star, ArrowRight } from "lucide-react";

const money = (v) => {
  const m = String(v ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/);
  const n = m ? parseFloat(m[0]) : 0;
  return isNaN(n) ? 0 : n;
};

const steps = ["Item", "Address", "Payment", "Place order"];

export default function BuyNow() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { settings } = useSettings();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [placing, setPlacing] = useState(false);
  const [method, setMethod] = useState("cod");
  const [address, setAddress] = useState({ name: user?.name || "", phone: user?.phone || "", address: "", city: "", pincode: "" });
  const [reviews, setReviews] = useState({ reviews: [], avg: 0, count: 0 });
  const [showPayment, setShowPayment] = useState(false);
  const addressFilled = Boolean(address.name && address.phone && address.address && address.city && address.pincode);
  const currentStep = showPayment ? 2 : (addressFilled ? 1 : 0);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    setAddress((a) => ({ ...a, name: user?.name || a.name, phone: user?.phone || a.phone }));
  }, [user]);

  useEffect(() => {
    if (!slug) { setLoading(false); return; }
    const q = new URLSearchParams(window.location.search).get("qty");
    api.get(`/products/${slug}`)
      .then((r) => {
        setProduct(r.data);
        const m = parseInt(String(r.data.moq || "").match(/\d+/)?.[0] || "0", 10) || 0;
        const qn = q ? parseInt(q, 10) : NaN;
        setQty(!isNaN(qn) && qn > 0 ? qn : (m || 1));
      })
      .catch(() => { setProduct(null); toast.error("Product not found"); })
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!product?._id) return;
    api.get(`/reviews/${product._id}`)
      .then((r) => setReviews(r.data || { reviews: [], avg: 0, count: 0 }))
      .catch(() => setReviews({ reviews: [], avg: 0, count: 0 }));
  }, [product?._id]);

  if (loading) return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF6EA] to-[#F3E7D2] flex items-center justify-center">
      <div className="text-[#6B5545] text-sm">Loading your item...</div>
    </div>
  );

  if (!product) return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF6EA] to-[#F3E7D2] flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-[#E8DFC8] p-8 text-center max-w-md">
        <h1 className="text-2xl font-semibold text-[#43291B] mb-2">Product not found</h1>
        <p className="text-[#6B5545] text-sm mb-4">This item may have been removed or is unavailable.</p>
        <Link to="/catalog" className="inline-block bg-[#43291B] text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-[#623E23]">Back to catalog</Link>
      </div>
    </div>
  );

  const price = money(product.price);
  const mrp = money(product.mrp);
  const stockQty = Number(product.stockQty) || 0;
  const discount = mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const freeShipThreshold = parseFloat(String(settings?.freeShippingThreshold || "999")) || 999;
  const deliveryCharge = parseFloat(String(settings?.deliveryCharge || "50")) || 0;
  const subtotal = price * qty;
  const shippingCharge = subtotal < freeShipThreshold ? deliveryCharge : 0;
  const grandTotal = subtotal + shippingCharge;
  const needsConfirmation = stockQty > 0 && qty > stockQty;
  const deliveryDays = parseInt(String(settings?.deliveryDays || "5"), 10) || 5;
  const deliveredBy = new Date();
  deliveredBy.setDate(deliveredBy.getDate() + deliveryDays);
  const deliveredByText = deliveredBy.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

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
      toast.error("Fill all address fields");
      return;
    }
    setPlacing(true);
    try {
      const isOnline = method === "netbanking" || method === "card" || method === "razorpay";
      const backendMethod = needsConfirmation ? "cod" : (method === "paytm" ? "paytm" : (isOnline ? "razorpay" : "cod"));
      const payload = { items: [{ productId: product._id, qty }], shippingAddress: address, paymentMethod: backendMethod };
      const { data } = await api.post("/orders", payload);
      if (isOnline && !needsConfirmation) {
        if (!data.razorpayOrder || !data.key) {
          toast.error("Online payment is not available right now. Please choose Cash on Delivery.");
          setPlacing(false);
          return;
        }
        const ok = await loadRazorpay();
        if (!ok) { toast.error("Razorpay failed to load"); setPlacing(false); return; }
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
        toast.success(method === "paytm" ? "Order placed. Complete payment via Paytm." : (method === "cod" ? "Order placed (COD)" : "Order placed. Complete payment online."));
        navigate("/order-success", { state: { orderId: data.order._id, total: data.order?.total ?? grandTotal, method: backendMethod } });
      }
    } catch (e) {
      toast.error(e.response?.data?.message || "Order failed");
    } finally {
      setPlacing(false);
    }
  };

  const inputClass = "w-full rounded-xl border border-[#E8DFC8] bg-[#FFFCF5] px-3.5 py-2.5 text-sm text-[#43291B] outline-none transition focus:border-[#43291B] focus:ring-2 focus:ring-[#43291B]/10";

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF6EA] via-[#F6ECD8] to-[#FAF6EA]">
      <div className="max-w-6xl mx-auto px-4 py-6 md:py-8">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <button onClick={() => navigate(-1)} className="w-10 h-10 flex items-center justify-center rounded-full bg-white shadow-sm border border-[#E8DFC8] text-[#43291B] hover:bg-[#F6ECD8] transition">
            <ArrowLeft size={18} />
          </button>
          <div className="flex-1">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#6B5545] font-semibold">Secure checkout</p>
            <h1 className="text-2xl md:text-3xl font-display font-bold text-[#43291B] leading-tight">Buy Now</h1>
          </div>
          <div className="hidden md:flex items-center gap-2 text-xs font-medium text-[#6B5545] bg-white border border-[#E8DFC8] rounded-full px-3 py-1.5 shadow-sm">
            <Lock size={14} className="text-green-600" /> 100% Secure
          </div>
        </div>

        {/* Stepper */}
        <div className="mb-6 bg-white rounded-2xl border border-[#E8DFC8] shadow-sm px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            {steps.map((s, i) => (
              <div key={s} className="flex items-center flex-1 last:flex-none">
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 transition ${i <= currentStep ? "bg-[#43291B] text-white border-[#43291B]" : "bg-[#F6ECD8] text-[#6B5545] border-[#E8DFC8]"}`}>
                    {i + 1}
                  </div>
                  <span className={`text-[11px] font-semibold ${i <= currentStep ? "text-[#43291B]" : "text-[#6B5545]"}`}>{s}</span>
                </div>
                {i < steps.length - 1 && <div className={`flex-1 h-0.5 mx-2 mt-[-14px] ${i < currentStep ? "bg-[#43291B]" : "bg-[#E8DFC8]"}`} />}
              </div>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left */}
          <div className="lg:col-span-2 space-y-5">
            {!showPayment && (
              <>
            {/* Product */}
            <div className="bg-white rounded-2xl shadow-sm border border-[#E8DFC8] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E8DFC8] flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wide text-[#6B5545] flex items-center gap-2">
                  <Package size={16} /> Item Details
                </h2>
                {discount > 0 && (
                  <span className="text-xs font-bold text-white bg-green-600 rounded-full px-2.5 py-1">{discount}% OFF</span>
                )}
              </div>
              <div className="p-5 flex flex-col sm:flex-row gap-5">
                <div className="shrink-0 w-full sm:w-36 h-36 rounded-2xl overflow-hidden bg-gradient-to-br from-[#F6ECD8] to-[#FFF8EC] border border-[#E8DFC8] flex items-center justify-center">
                  {product.images?.[0]
                    ? <img src={product.images[0]} alt={product.name} className="w-full h-full object-contain p-2" />
                    : <div className="text-xs text-[#6B5545]">No photo</div>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-base md:text-lg font-semibold text-[#212121] line-clamp-2 leading-snug">{product.name}</p>
                  {product.category?.name && <p className="text-xs text-[#6B5545] mt-1">{product.category.name}</p>}
                  <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                    {reviews.count > 0 ? (
                      <>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((i) => (
                            <Star key={i} size={14} className={i <= Math.round(reviews.avg) ? "fill-amber-400 text-amber-400" : "text-gray-300"} />
                          ))}
                        </div>
                        <span className="text-xs font-semibold text-[#212121]">{reviews.avg}</span>
                        <span className="text-xs text-[#6B5545]">({reviews.count} review{reviews.count > 1 ? "s" : ""})</span>
                      </>
                    ) : (
                      <span className="text-xs text-[#6B5545]">No reviews yet</span>
                    )}
                    <span className="text-xs text-[#6B5545] ml-2">• Delivered by <span className="font-semibold text-[#43291B]">{deliveredByText}</span></span>
                  </div>
                  {reviews.reviews?.length > 0 && (
                    <div className="mt-4 border-t border-[#E8DFC8] pt-3 space-y-2">
                      <p className="text-xs font-semibold text-[#6B5545] uppercase tracking-wide">Reviews</p>
                      {reviews.reviews.slice(0, 3).map((r) => (
                        <div key={r._id} className="text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-[#212121]">{r.userName || "Customer"}</span>
                            <span className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((i) => (
                                <Star key={i} size={11} className={i <= r.rating ? "fill-amber-400 text-amber-400" : "text-gray-300"} />
                              ))}
                            </span>
                          </div>
                          {r.comment && <p className="text-[#6B5545] mt-0.5 leading-relaxed">{r.comment}</p>}
                        </div>
                      ))}
                      {reviews.count > 3 && <p className="text-xs text-[#6B5545]">+ {reviews.count - 3} more reviews</p>}
                    </div>
                  )}
                  <div className="mt-3 flex items-end gap-3 flex-wrap">
                    <span className="text-2xl md:text-3xl font-bold text-[#E8742C]">₹{price.toFixed(2)}</span>
                    {mrp > 0 && <span className="text-sm text-[#6B5545] line-through">₹{mrp.toFixed(2)}</span>}
                    {discount > 0 && <span className="text-sm font-semibold text-green-600">Save ₹{(mrp - price).toFixed(2)}</span>}
                  </div>
                  {product.stockStatus && (
                    <p className={`mt-2 inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${product.stockStatus === "in-stock" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                      {product.stockStatus === "in-stock" ? "✓ In Stock" : "Out of Stock"}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-[#6B5545] font-medium">Qty</span>
                      <div className="inline-flex items-center rounded-full border border-[#E8DFC8] bg-[#FFFCF5] overflow-hidden shadow-sm">
                        <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-9 h-9 flex items-center justify-center text-[#43291B] hover:bg-[#F6ECD8] transition">
                          <Minus size={15} />
                        </button>
                        <input type="number" min="1" value={qty} onChange={(e) => { const v = parseInt(e.target.value, 10); if (!isNaN(v) && v > 0) setQty(v); }} className="w-12 h-9 text-center border-x border-[#E8DFC8] text-sm font-bold text-[#43291B] bg-transparent outline-none" />
                        <button onClick={() => setQty((q) => q + 1)} className="w-9 h-9 flex items-center justify-center text-[#43291B] hover:bg-[#F6ECD8] transition">
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>
                    {stockQty > 0 && qty > stockQty && (
                      <span className="text-xs text-amber-700 font-medium">Availability to be confirmed</span>
                    )}
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px] text-[#6B5545]">
                    <div className="rounded-xl border border-[#E8DFC8] bg-[#FFFCF5] p-2">
                      <div className="text-base">📦</div>
                      <div className="mt-0.5 font-medium">Secure Packing</div>
                    </div>
                    <div className="rounded-xl border border-[#E8DFC8] bg-[#FFFCF5] p-2">
                      <div className="text-base">🚚</div>
                      <div className="mt-0.5 font-medium">Fast Delivery</div>
                    </div>
                    <div className="rounded-xl border border-[#E8DFC8] bg-[#FFFCF5] p-2">
                      <div className="text-base">💬</div>
                      <div className="mt-0.5 font-medium">Easy Support</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="bg-white rounded-2xl shadow-sm border border-[#E8DFC8] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E8DFC8]">
                <h2 className="text-sm font-bold uppercase tracking-wide text-[#6B5545] flex items-center gap-2">
                  <MapPin size={16} /> Delivery Address
                </h2>
              </div>
              <div className="p-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#6B5545] mb-1.5">Full Name</label>
                    <input value={address.name} onChange={(e) => setAddress({ ...address, name: e.target.value })} placeholder="Enter your name" className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#6B5545] mb-1.5">Phone Number</label>
                    <input value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} placeholder="10-digit mobile" className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#6B5545] mb-1.5">City</label>
                    <input value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} placeholder="City" className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#6B5545] mb-1.5">Pincode</label>
                    <input value={address.pincode} onChange={(e) => setAddress({ ...address, pincode: e.target.value })} placeholder="6-digit pincode" className={inputClass} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#6B5545] mb-1.5">Full Address</label>
                    <textarea value={address.address} onChange={(e) => setAddress({ ...address, address: e.target.value })} placeholder="House no, street, area, landmark" rows={3} className={inputClass + " resize-none"} />
                  </div>
                </div>
              </div>
            </div>
              </>
            )}

            {showPayment && (
              <div className="bg-white rounded-2xl shadow-sm border border-[#E8DFC8] overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E8DFC8]">
                  <h2 className="text-sm font-bold uppercase tracking-wide text-[#6B5545] flex items-center gap-2">
                    <CreditCard size={16} /> Payment Method
                  </h2>
                </div>
                <div className="p-5 space-y-3">
                  <button type="button" onClick={() => setShowPayment(false)} className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-[#43291B] hover:underline">
                    <ArrowLeft size={14} /> Back to address
                  </button>
                  {[
                    { key: "cod", label: "Cash on Delivery", desc: "Pay when your order arrives at your doorstep", badge: "Recommended" },
                    { key: "paytm", label: "Paytm", desc: "Pay using Paytm wallet or UPI", badge: null },
                    { key: "netbanking", label: "Netbanking", desc: "Pay via your bank account", badge: null },
                    { key: "card", label: "Credit / Debit Card", desc: "Visa, Mastercard, RuPay & more", badge: null },
                  ].map((opt) => (
                    <label key={opt.key} className={`flex items-start gap-3 p-4 rounded-xl border-2 transition ${needsConfirmation && opt.key !== "cod" ? "opacity-50 cursor-not-allowed border-[#E8DFC8] bg-[#FFFCF5]" : method === opt.key ? "border-[#43291B] bg-[#F6ECD8]/60 cursor-pointer" : "border-[#E8DFC8] bg-[#FFFCF5] hover:border-[#43291B]/40 cursor-pointer"}`}>
                      <input type="radio" name="paymethod" value={opt.key} checked={method === opt.key} onChange={() => setMethod(opt.key)} disabled={needsConfirmation && opt.key !== "cod"} className="mt-1 accent-[#43291B]" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-[#212121]">{opt.label}</p>
                          {opt.badge && <span className="text-[10px] font-bold uppercase tracking-wide text-green-700 bg-green-100 rounded-full px-2 py-0.5">{opt.badge}</span>}
                        </div>
                        <p className="text-xs text-[#6B5545] mt-0.5">{opt.desc}</p>
                      </div>
                    </label>
                  ))}
                  {needsConfirmation && (
                    <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                      We will confirm availability before delivery, so only Cash on Delivery is available.
                    </p>
                  )}
                </div>
              </div>
            )}

          </div>

          {/* Right summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg border border-[#E8DFC8] p-5 sticky top-24">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#6B5545] border-b border-[#E8DFC8] pb-3 mb-4 flex items-center gap-2">
                <Tag size={16} /> Price Details
              </h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#212121]">Price ({qty} item{qty > 1 ? "s" : ""})</span>
                  <span className="text-[#212121] font-medium">₹{subtotal.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>- ₹{(discount / 100 * mrp * qty).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#212121]">Delivery Charges</span>
                  <span className={shippingCharge === 0 ? "text-green-600 font-semibold" : "text-[#212121] font-medium"}>
                    {shippingCharge === 0 ? "FREE" : `₹${shippingCharge.toFixed(2)}`}
                  </span>
                </div>
                {shippingCharge > 0 && <p className="text-xs text-[#6B5545]">Free delivery above ₹{freeShipThreshold}</p>}
                <div className="flex justify-between border-t border-dashed border-[#E8DFC8] pt-3">
                  <span className="text-lg font-bold text-[#212121]">Total Amount</span>
                  <span className="text-lg font-bold text-[#E8742C]">₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>
              {shippingCharge === 0 && (
                <p className="text-green-600 text-sm font-medium mt-3 flex items-center gap-1">
                  <CheckCircle2 size={14} /> You save ₹{deliveryCharge.toFixed(2)} on delivery
                </p>
              )}
              {!showPayment ? (
                <button
                  onClick={() => {
                    if (!address.name || !address.phone || !address.address || !address.city || !address.pincode) {
                      toast.error("Fill all address fields");
                      return;
                    }
                    setShowPayment(true);
                  }}
                  className="w-full mt-4 bg-gradient-to-r from-[#E8742C] to-[#D96520] hover:from-[#D96520] hover:to-[#C5541A] text-white font-bold py-3.5 rounded-full shadow-md flex items-center justify-center gap-2 transition-transform hover:scale-[1.01]"
                >
                  CONTINUE <ArrowRight size={18} />
                </button>
              ) : (
                <button
                  onClick={() => setConfirmOpen(true)}
                  disabled={placing}
                  className="w-full mt-4 bg-gradient-to-r from-[#E8742C] to-[#D96520] hover:from-[#D96520] hover:to-[#C5541A] disabled:opacity-60 text-white font-bold py-3.5 rounded-full shadow-md flex items-center justify-center gap-2 transition-transform hover:scale-[1.01]"
                >
                  {placing ? "Processing..." : "PLACE ORDER"} <Package size={18} />
                </button>
              )}
              <div className="mt-4 pt-4 border-t border-[#E8DFC8] space-y-2 text-xs text-[#6B5545]">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-green-600 shrink-0" /> Safe and Secure Payments. Easy returns.
                </div>
                <div className="flex items-center gap-2">
                  <Truck size={16} className="text-[#43291B] shrink-0" /> Dispatch in {settings?.dispatchDays || "2"} days, delivery in {settings?.deliveryDays || "5"} days.
                </div>
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-[#43291B] shrink-0" /> Return within {settings?.returnDays || "7"} days of delivery.
                </div>
              </div>
              <div className="mt-4 bg-[#F6ECD8]/60 rounded-xl p-3 text-[11px] text-[#6B5545] leading-relaxed">
                By placing this order you agree to our terms. Your payment is protected and your order is confirmed instantly.
              </div>
            </div>
          </div>
        </div>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-[#E8DFC8] p-6">
            <h3 className="text-lg font-bold text-[#43291B] mb-2">Confirm Order</h3>
            <p className="text-sm font-semibold text-[#212121] mb-3">{product.name}</p>
            <div className="border-t border-[#E8DFC8] my-3" />
            <p className="text-sm text-[#6B5545] mb-5">Are you sure you want to place this order?</p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmOpen(false)}
                className="flex-1 py-2.5 rounded-full border border-[#E8DFC8] text-[#43291B] font-semibold hover:bg-[#F6ECD8] transition"
              >
                Cancel
              </button>
              <button
                onClick={() => { setConfirmOpen(false); placeOrder(); }}
                disabled={placing}
                className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-[#E8742C] to-[#D96520] text-white font-bold disabled:opacity-60 transition"
              >
                {placing ? "Processing..." : "Confirm Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
