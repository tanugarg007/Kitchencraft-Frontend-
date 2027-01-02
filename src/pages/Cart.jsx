import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, ShieldCheck, Truck, MapPin, Package, Heart, Zap, Clock, Tag, Star } from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { useSettings } from "../hooks/useSettings.js";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";
import toast from "react-hot-toast";
import ProductCard from "../components/ProductCard.jsx";

const money = (v) => {
  const n = parseFloat((String(v ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/) || ["0"])[0]);
  return isNaN(n) ? 0 : n;
};

const SAVED_KEY = "kk_saved";
const readSaved = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
};

export default function Cart() {
  const { items, remove, setQty, total, count, add, clear } = useCart();
  const { settings } = useSettings();
  const { user } = useAuth();
  const navigate = useNavigate();

  const freeShipThreshold = parseFloat(String(settings?.freeShippingThreshold || "999")) || 999;
  const deliveryCharge = parseFloat(String(settings?.deliveryCharge || "50")) || 0;
  const shippingCharge = items.length === 0 ? 0 : (total < freeShipThreshold ? deliveryCharge : 0);
  const grandTotal = total + shippingCharge;
  const deliveryDays = parseInt(String(settings?.deliveryDays || "5"), 10) || 5;
  const deliveredBy = new Date();
  deliveredBy.setDate(deliveredBy.getDate() + deliveryDays);
  const deliveredByText = deliveredBy.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

  const [saved, setSaved] = useState(readSaved);
  const [related, setRelated] = useState([]);
  const [address, setAddress] = useState({ name: user?.name || "", phone: user?.phone || "", address: "", city: "", pincode: "" });
  const [editingAddress, setEditingAddress] = useState(false);
  const [reviewMap, setReviewMap] = useState({});

  useEffect(() => { localStorage.setItem(SAVED_KEY, JSON.stringify(saved)); }, [saved]);
  useEffect(() => {
    setAddress((a) => ({ ...a, name: user?.name || a.name, phone: user?.phone || a.phone }));
  }, [user]);
  useEffect(() => {
    try {
      const cached = JSON.parse(localStorage.getItem("kk_address") || "null");
      if (cached) setAddress((a) => ({ ...a, ...cached }));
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
  useEffect(() => {
    if (items.length === 0) { setRelated([]); return; }
    const id = items[0]._id;
    api.get(`/products/related/${id}`).then((r) => setRelated(Array.isArray(r.data) ? r.data : [])).catch(() => setRelated([]));
  }, [items.length, items[0]?._id]);
  useEffect(() => {
    if (items.length === 0) { setReviewMap({}); return; }
    items.forEach((it) => {
      api.get(`/reviews/${it._id}`)
        .then((r) => setReviewMap((prev) => ({ ...prev, [it._id]: r.data || { avg: 0, count: 0, reviews: [] } })))
        .catch(() => setReviewMap((prev) => ({ ...prev, [it._id]: { avg: 0, count: 0, reviews: [] } })));
    });
  }, [items.length, items.map((i) => i._id).join(",")]);

  const saveAddress = () => {
    localStorage.setItem("kk_address", JSON.stringify(address));
    setEditingAddress(false);
    toast.success("Delivery address saved");
  };
  const saveForLater = (item) => {
    setSaved((prev) => (prev.some((x) => x._id === item._id) ? prev : [...prev, { ...item }]));
    remove(item._id);
    toast.success("Saved for later");
  };
  const moveToCart = (item) => {
    const product = { _id: item._id, name: item.name, slug: item.slug, images: [item.image], price: item.price, stockQty: item.stockQty };
    add(product, item.qty || 1);
    setSaved((prev) => prev.filter((x) => x._id !== item._id));
    toast.success("Moved to cart");
  };
  const removeSaved = (id) => setSaved((prev) => prev.filter((x) => x._id !== id));
  const buyNow = (item) => {
    const product = { _id: item._id, name: item.name, slug: item.slug, images: [item.image], price: item.price, stockQty: item.stockQty };
    add(product, item.qty || 1);
    if (!user) {
      navigate("/login", { state: { from: `/buy-now/${item.slug}?qty=${item.qty}` } });
      return;
    }
    navigate(`/buy-now/${item.slug}?qty=${item.qty}`);
  };

  const inputClass = "w-full rounded-lg border border-[#E8DFC8] bg-[#FFFCF5] px-3 py-2 text-sm text-[#212121] outline-none transition focus:border-[#43291B] focus:ring-2 focus:ring-[#43291B]/10";

  if (items.length === 0 && saved.length === 0) {
    return (
      <div className="min-h-[60vh] bg-[#F7F8FA] flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="mx-auto mb-4 w-20 h-20 rounded-full bg-white flex items-center justify-center shadow border border-[#E8DFC8]">
            <ShoppingBag size={32} className="text-[#43291B]" />
          </div>
          <h1 className="text-xl font-bold text-[#212121] mb-2">Your cart is empty</h1>
          <p className="text-gray-500 mb-4 text-sm">Looks like you haven't added anything yet.</p>
          <Link to="/catalog" style={{ color: "#fff" }} className="inline-flex items-center gap-2 bg-[#43291B] text-white px-6 py-2.5 rounded-lg font-semibold shadow hover:bg-[#362115] transition">
            Start shopping <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F7F8FA] pb-24 lg:pb-6 page-with-mobile-bar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-[24px] font-bold text-[#212121]">
            My Cart {items.length > 0 && <span className="text-gray-400 font-medium">({count} item{count > 1 ? "s" : ""})</span>}
          </h1>
          {items.length > 0 && (
            <button onClick={() => { clear(); toast.success("Cart cleared"); }} className="text-sm font-medium text-gray-400 hover:text-red-500 transition">
              Clear cart
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E8DFC8] p-6 text-center mb-4">
            <ShoppingBag size={28} className="mx-auto text-gray-300 mb-2" />
            <p className="text-gray-500 text-sm">Your cart is empty. Move items from "Saved for later" or shop now.</p>
            <Link to="/catalog" className="inline-flex items-center gap-2 mt-3 bg-[#43291B] text-white px-5 py-2 rounded-lg font-semibold shadow hover:bg-[#362115] transition">
              Shop now <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[65%_35%] gap-4 items-start">
            {/* Left */}
            <div className="space-y-3">
              {items.map((i) => {
                const price = money(i.price);
                const lineTotal = price * i.qty;
                const r = reviewMap[i._id] || { avg: 0, count: 0, reviews: [] };
                return (
                  <div key={i._id} className="bg-white rounded-xl border border-[#E8DFC8] p-3 flex gap-3 items-start">
                    <div className="w-[110px] h-[110px] shrink-0 rounded-lg overflow-hidden bg-white border border-gray-100 flex items-center justify-center">
                      {i.image ? (
                        <img src={i.image} alt={i.name} className="w-full h-full object-contain" />
                      ) : (
                        <div className="text-xs text-gray-400">No photo</div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link to={`/product/${i.slug}`} className="text-sm font-semibold text-[#212121] hover:text-[#E8742C] line-clamp-2 leading-snug">
                        {i.name}
                      </Link>
                      {r.count > 0 && (
                        <div className="flex items-center gap-1 mt-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star key={n} size={12} className={n <= Math.round(r.avg) ? "fill-amber-400 text-amber-400" : "text-gray-200"} />
                          ))}
                          <span className="text-xs text-gray-400 ml-1">({r.count})</span>
                        </div>
                      )}
                      <div className="mt-1 flex items-center gap-2">
                        <span className="text-base font-bold text-[#E8742C]">₹{price.toFixed(2)}</span>
                        <span className="text-xs text-gray-400">× {i.qty} = <span className="font-semibold text-[#212121]">₹{lineTotal.toFixed(2)}</span></span>
                      </div>
                      <div className="mt-2 flex items-center gap-2 flex-wrap">
                        <div className="inline-flex items-center rounded-lg border border-[#E8DFC8] bg-[#FFFCF5] overflow-hidden">
                          <button onClick={() => setQty(i._id, i.qty - 1)} className="w-8 h-8 flex items-center justify-center text-[#43291B] hover:bg-[#F6ECD8] transition" aria-label="Decrease">
                            <Minus size={13} />
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={i.qty}
                            onChange={(e) => setQty(i._id, e.target.value)}
                            className="w-10 h-8 text-center border-x border-[#E8DFC8] text-sm font-bold text-[#212121] bg-transparent outline-none"
                          />
                          <button onClick={() => setQty(i._id, i.qty + 1)} className="w-8 h-8 flex items-center justify-center text-[#43291B] hover:bg-[#F6ECD8] transition" aria-label="Increase">
                            <Plus size={13} />
                          </button>
                        </div>
                        <button onClick={() => remove(i._id)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[#E8DFC8] text-gray-600 hover:bg-red-50 hover:text-red-600 transition flex items-center gap-1">
                          <Trash2 size={12} /> Remove
                        </button>
                        <button onClick={() => saveForLater(i)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[#E8DFC8] text-gray-600 hover:bg-[#F6ECD8] transition flex items-center gap-1">
                          <Heart size={12} /> Save for later
                        </button>
                        <button onClick={() => buyNow(i)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#E8742C] text-white hover:bg-[#D96520] transition flex items-center gap-1">
                          <Zap size={12} /> Buy Now
                        </button>
                      </div>
                    </div>
                    <div className="text-right shrink-0 hidden sm:block">
                      <p className="text-[10px] text-gray-400">Item total</p>
                      <p className="text-sm font-bold text-[#212121]">₹{lineTotal.toFixed(2)}</p>
                    </div>
                  </div>
                );
              })}

              {/* Delivery address below items */}
              <div className="bg-white rounded-xl border border-[#E8DFC8] p-4">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-[16px] font-bold text-[#212121] flex items-center gap-2">
                    <MapPin size={16} className="text-[#43291B]" /> Delivery Address
                  </h2>
                  <button onClick={() => (editingAddress ? saveAddress() : setEditingAddress(true))} className="text-xs font-semibold text-[#43291B] hover:underline">
                    {editingAddress ? "Save" : "Change"}
                  </button>
                </div>
                {!editingAddress ? (
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold text-[#212121]">{address.name || "Add your name"}</p>
                    <p className="text-gray-500">{address.address || "Add delivery address"}</p>
                    <p className="text-gray-500">{[address.city, address.pincode].filter(Boolean).join(" - ") || "City - Pincode"}</p>
                    {address.phone && <p className="text-gray-500">Phone: {address.phone}</p>}
                    <div className="mt-2 flex items-center gap-2 text-xs font-medium text-emerald-600 bg-emerald-50 rounded-lg px-3 py-1.5">
                      <Truck size={13} /> Delivered by <span className="font-bold">{deliveredByText}</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Full Name</label>
                        <input value={address.name} onChange={(e) => setAddress({ ...address, name: e.target.value })} placeholder="Enter your name" className={inputClass} />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Phone Number</label>
                        <input value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} placeholder="10-digit mobile" className={inputClass} />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">City</label>
                        <input value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} placeholder="City" className={inputClass} />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Pincode</label>
                        <input value={address.pincode} onChange={(e) => setAddress({ ...address, pincode: e.target.value })} placeholder="6-digit pincode" className={inputClass} />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">Full Address</label>
                      <textarea value={address.address} onChange={(e) => setAddress({ ...address, address: e.target.value })} placeholder="House no, street, area, landmark" rows={2} className={inputClass + " resize-none"} />
                    </div>
                  </div>
                )}
              </div>

              {/* Saved for later */}
              {saved.length > 0 && (
                <div className="mt-3">
                  <h2 className="text-[16px] font-bold text-[#212121] mb-2 flex items-center gap-2">
                    <Heart size={16} className="text-[#E8742C]" /> Saved for Later
                    <span className="text-sm font-medium text-gray-400">({saved.length})</span>
                  </h2>
                  <div className="space-y-2">
                    {saved.map((i) => {
                      const price = money(i.price);
                      return (
                        <div key={i._id} className="bg-white rounded-xl border border-[#E8DFC8] p-3 flex items-center gap-3">
                          <div className="w-16 h-16 rounded-lg overflow-hidden bg-white border border-gray-100 flex items-center justify-center shrink-0">
                            {i.image ? <img src={i.image} alt={i.name} className="w-full h-full object-contain" /> : <div className="text-xs text-gray-400">No photo</div>}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-[#212121] text-sm line-clamp-1">{i.name}</p>
                            <p className="text-sm font-bold text-[#E8742C] mt-0.5">₹{price.toFixed(2)}</p>
                          </div>
                          <div className="flex flex-wrap gap-2 sm:shrink-0">
                            <button onClick={() => moveToCart(i)} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#43291B] text-white hover:bg-[#362115] transition">
                              Move to cart
                            </button>
                            <button onClick={() => removeSaved(i._id)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[#E8DFC8] text-gray-500 hover:text-red-500 transition">
                              Remove
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right: price details */}
            <div className="lg:sticky lg:top-24">
              <div className="bg-white rounded-xl border border-[#E8DFC8] p-4 shadow-sm">
                <h2 className="text-[16px] font-bold text-[#212121] border-b border-[#E8DFC8] pb-2 mb-3 flex items-center gap-2">
                  <Tag size={16} className="text-[#43291B]" /> Price Details
                </h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Price ({count} item{count > 1 ? "s" : ""})</span>
                    <span className="text-[#212121] font-medium">₹{total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Delivery Charges</span>
                    <span className={shippingCharge === 0 ? "text-emerald-600 font-semibold" : "text-[#212121] font-medium"}>
                      {shippingCharge === 0 ? "FREE" : `₹${shippingCharge.toFixed(2)}`}
                    </span>
                  </div>
                  {shippingCharge > 0 && <p className="text-xs text-gray-400">Free delivery above ₹{freeShipThreshold}</p>}
                  <div className="flex justify-between border-t border-dashed border-[#E8DFC8] pt-2">
                    <span className="text-base font-bold text-[#212121]">Total Amount</span>
                    <span className="text-base font-bold text-[#E8742C]">₹{grandTotal.toFixed(2)}</span>
                  </div>
                </div>
                {shippingCharge === 0 && (
                  <p className="text-emerald-600 text-xs font-medium mt-2 flex items-center gap-1">
                    <ShieldCheck size={13} /> You save ₹{deliveryCharge.toFixed(2)} on delivery
                  </p>
                )}
                <button
                  onClick={() => navigate("/checkout")}
                  className="w-full mt-3 bg-[#E8742C] hover:bg-[#D96520] text-white font-bold py-2.5 rounded-lg shadow flex items-center justify-center gap-2 transition"
                >
                  PLACE ORDER <ArrowRight size={16} />
                </button>
                <div className="mt-3 pt-3 border-t border-[#E8DFC8] space-y-1.5 text-xs text-gray-500">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={14} className="text-emerald-600 shrink-0" /> Safe and Secure Payments. Easy returns.
                  </div>
                  <div className="flex items-center gap-2">
                    <Truck size={14} className="text-[#43291B] shrink-0" /> Dispatch in {settings?.dispatchDays || "2"} days, delivery in {settings?.deliveryDays || "5"} days.
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock size={14} className="text-[#43291B] shrink-0" /> Return within {settings?.returnDays || "7"} days of delivery.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Related products */}
        {related.length > 0 && (
          <section className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[20px] font-bold text-[#212121]">Related Products</h2>
              <Link to="/catalog" className="text-sm font-semibold text-[#43291B] hover:underline flex items-center gap-1">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 items-start">
              {related.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile fixed Place Order */}
      {items.length > 0 && (
        <div className="cart-mobile-bar lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-[#E8DFC8] p-3 z-40 shadow-lg">
          <button
            onClick={() => navigate("/checkout")}
            className="w-full bg-[#E8742C] hover:bg-[#D96520] text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2"
          >
            PLACE ORDER • ₹{grandTotal.toFixed(2)} <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}