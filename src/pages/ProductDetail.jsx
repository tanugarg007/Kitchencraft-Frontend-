import { useEffect, useState, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api from "../services/api.js";
import { useSettings } from "../hooks/useSettings.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useList } from "../context/ListContext.jsx";
import toast from "react-hot-toast";
import Skeleton from "../components/Skeleton.jsx";
import ProductCard from "../components/ProductCard.jsx";

export default function ProductDetail() {
  usePageTitle("Product");
  const { slug } = useParams();
  const navigate = useNavigate();
  const { settings } = useSettings();
  const { user } = useAuth();
  const { add: addToCart } = useCart();
  const { add: addToList } = useList();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState("description");
  const [descExpanded, setDescExpanded] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewAgg, setReviewAgg] = useState({ avg: 0, count: 0 });
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [pincode, setPincode] = useState("");
  const [pincodeMsg, setPincodeMsg] = useState("");
  const [wishlist, setWishlist] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const reviewsRef = useRef(null);

  useEffect(() => {
    api.get(`/products/${slug}`).then((r) => {
      setProduct(r.data);
      api.get(`/products/related/${r.data._id}`).then((rr) => setRelated(rr.data)).catch(() => {});
      loadReviews(r.data._id);
      if (user) checkWishlist(r.data._id);
    }).catch(() => setProduct(null));
  }, [slug, user]);

  useEffect(() => {
    if (!product) return;
    const m = parseInt(String(product.moq || "").match(/\d+/)?.[0] || "0", 10) || 0;
    setQty(m || 1);
  }, [product]);

  useEffect(() => {
    if (!user || !product) { setCanReview(false); return; }
    api.get("/orders/mine").then((r) => {
      const hasDelivered = (r.data || []).some((o) =>
        o.orderStatus === "delivered" &&
        (o.items || []).some((it) => String(it.product?._id || it.product) === String(product._id))
      );
      setCanReview(hasDelivered);
    }).catch(() => setCanReview(false));
  }, [user, product]);

  const loadReviews = (id) => {
    api.get(`/reviews/${id}`).then((r) => {
      setReviews(r.data.reviews || []);
      setReviewAgg({ avg: r.data.avg || 0, count: r.data.count || 0 });
    }).catch(() => {});
  };

  const checkWishlist = async (id) => {
    try {
      const { data } = await api.get("/wishlist");
      setWishlist(data.some((p) => p._id === id));
    } catch {}
  };

  const toggleWishlist = async () => {
    if (!user) { setWishlist((w) => !w); toast.success(wishlist ? "Removed from wishlist" : "Added to wishlist"); return; }
    try {
      await api.post("/wishlist/toggle", { productId: product._id });
      setWishlist((w) => !w);
      toast.success(wishlist ? "Removed from wishlist" : "Added to wishlist");
    } catch { toast.error("Failed"); }
  };

  const submitReview = async () => {
    if (!user) { toast.error("Please login"); return; }
    try {
      await api.post(`/reviews/${product._id}`, { rating, comment });
      toast.success("Review submitted");
      setComment("");
      loadReviews(product._id);
    } catch (e) { toast.error(e.response?.data?.message || "Failed"); }
  };

  const handlePincode = () => {
    if (!/^\d{6}$/.test(pincode)) { setPincodeMsg("Enter a valid 6-digit pincode"); return; }
    setPincodeMsg("Delivery available to " + pincode);
  };

  const buyNow = () => {
    addToCart(product, qty);
    if (!user) {
      navigate("/login", { state: { from: `/buy-now/${product.slug}?qty=${qty}` } });
      return;
    }
    navigate(`/buy-now/${product.slug}?qty=${qty}`);
  };

  useEffect(() => {
    if (tab === "reviews") {
      reviewsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [tab]);

  const goToReviews = () => {
    setTab("reviews");
  };

  const goToTab = (t) => {
    setTab(t);
    document.getElementById("product-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (!product) return <div className="max-w-7xl mx-auto px-4 py-8"><Skeleton className="h-96" /></div>;

  const priceNum = parseFloat((String(product.price ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/) || ["0"])[0]) || 0;
  const mrpNum = parseFloat((String(product.mrp ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/) || ["0"])[0]) || 0;
  const piecesNum = parseInt(String(product.pieces_per_set || "").match(/\d+/)?.[0] || "0", 10) || 0;
  const moqNum = parseInt(String(product.moq || "").match(/\d+/)?.[0] || "0", 10) || 0;
  const stockQty = Number(product.stockQty) || 0;
  const qtyUnit = piecesNum > 1 ? "sets" : "pieces";
  const minQty = moqNum || 1;
  const discount = mrpNum > priceNum && mrpNum > 0 ? Math.round(((mrpNum - priceNum) / mrpNum) * 100) : 0;
  const freeShip = settings?.freeShippingThreshold || "999";

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 page-with-mobile-bar">
      <nav className="text-sm text-charcoal/60 mb-4 break-words">
        <Link to="/" className="hover:text-terracotta">Home</Link> / <Link to="/catalog" className="hover:text-terracotta">Catalog</Link> / {product.category?.name && <><Link to={`/catalog?category=${product.category?.slug}`} className="hover:text-terracotta">{product.category.name}</Link> / </>}{product.name}
      </nav>

      <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-4 sm:p-6 md:p-8 grid md:grid-cols-2 gap-6 md:gap-10">
        {/* Gallery */}
        <div className="min-w-0">
          <div className="relative bg-stone-50 rounded-2xl overflow-hidden flex items-center justify-center mx-auto border border-stone-200 aspect-square" style={{ maxWidth: 520, width: "100%" }} onMouseEnter={() => setZoom(true)} onMouseLeave={() => setZoom(false)}>
            <img src={product.images?.[activeImg]} alt={product.name} className={`w-full h-full object-contain transition-transform duration-300 ${zoom ? "scale-150 cursor-zoom-in" : ""}`} />
          </div>
          <div className="flex gap-2 mt-3 flex-wrap">
            {product.images?.map((img, i) => (
              <button key={i} onClick={() => setActiveImg(i)} className={`w-16 h-16 rounded overflow-hidden border ${i === activeImg ? "border-terracotta" : "border-stone-200"}`}>
                <img src={img} alt="" className="w-full h-full object-contain" />
              </button>
            ))}
          </div>
        </div>

        {/* Info */}
        <div className="min-w-0">
          <p className="text-[14px] text-charcoal/50 uppercase">{product.category?.name} {product.subcategory && `• ${product.subcategory}`}</p>
          <h1 className="font-display mt-1" style={{ fontSize: "clamp(22px, 3vw, 30px)", lineHeight: 1.15 }}>{product.name}</h1>
          {product.item_code && <p className="text-[14px] text-charcoal/60 mt-1">Item Code: {product.item_code}</p>}

          <div className="flex items-center gap-2 mt-2 cursor-pointer" onClick={goToReviews}>
            <div className="flex text-amber-500">
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i}>{i < Math.round(reviewAgg.avg) ? "★" : "☆"}</span>
              ))}
            </div>
            <span className="text-[14px] text-charcoal/60">({reviewAgg.count} reviews)</span>
          </div>

          <div className="mt-4">
            <div className="flex items-end gap-3 flex-wrap">
              {product.price && product.price.trim() && (
                <p className="font-bold" style={{ fontSize: 30, color: "#E8742C", lineHeight: 1 }}>{product.price}</p>
              )}
              {discount > 0 && (
                <span className="mb-1 px-2 py-0.5 rounded text-[12px] font-bold text-white" style={{ background: "#E8742C" }}>{discount}% OFF</span>
              )}
            </div>
            {product.mrp && mrpNum > 0 && <p className="text-[14px] text-charcoal/50 line-through mt-1">MRP {product.mrp}</p>}
            <p className="text-[12px] text-charcoal/50 mt-1">Inclusive of all taxes</p>
          </div>

          <p className={`mt-3 inline-block px-3 py-1 rounded-full text-[13px] font-semibold ${product.stockStatus === "in-stock" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
            {product.stockStatus === "in-stock" ? "✓ In Stock" : "Out of Stock"}
          </p>



          <div className="flex items-center gap-3 mt-4 flex-wrap">
            <label className="text-[14px]">Quantity ({qtyUnit})</label>
            <div className="flex items-stretch border rounded overflow-hidden">
              <input
                type="number"
                min={minQty}
                value={qty}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === "") { setQty(minQty); return; }
                  const v = parseInt(raw, 10);
                  if (!isNaN(v)) setQty(v);
                }}
                onBlur={() => { if (qty < minQty) setQty(minQty); }}
                className="w-20 px-2 py-2 text-[14px] outline-none"
              />
              <div className="flex flex-col border-l">
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="px-2 flex items-center justify-center text-charcoal/70 hover:bg-stone-100"
                  style={{ minHeight: 24, minWidth: 32 }}
                >
                  ▲
                </button>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(minQty, q - 1))}
                  aria-label="Decrease quantity"
                  className="px-2 flex items-center justify-center text-charcoal/70 hover:bg-stone-100 border-t"
                  style={{ minHeight: 24, minWidth: 32 }}
                >
                  ▼
                </button>
              </div>
            </div>
          </div>
          {stockQty > 0 && qty > stockQty && (
            <p className="text-[14px] text-amber-700 mt-2">We will confirm availability for your order.</p>
          )}

          <div className="flex flex-wrap gap-3 mt-5">
            <button onClick={() => { addToCart(product, qty); toast.success("Added to cart"); }} className="btn-primary px-6 py-3 rounded-full flex-1 min-w-[140px]">Add to Cart</button>
            <button onClick={buyNow} className="px-6 py-3 rounded-full flex-1 min-w-[140px] font-semibold" style={{ background: "#E8742C", color: "#fff" }}>Buy Now</button>
            <button onClick={toggleWishlist} className={`px-6 py-3 rounded-full border flex-1 min-w-[140px] ${wishlist ? "border-terracotta text-terracotta" : "border-stone-300"}`}>
              {wishlist ? "♥ Wishlisted" : "♡ Wishlist"}
            </button>
          </div>

          <div className="mt-6 border rounded-xl p-4">
            <p className="font-semibold text-[14px] mb-2">Check delivery availability</p>
            <div className="flex gap-2">
              <input value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="Enter pincode" className="flex-1 min-w-0 border rounded px-3 py-2 text-[14px]" />
              <button onClick={handlePincode} className="px-4 py-2 rounded bg-stone-200 text-[14px] shrink-0">Check</button>
            </div>
            {pincodeMsg && <p className="text-[14px] mt-2 text-charcoal/70">{pincodeMsg}</p>}
          </div>

          <div className="mt-4 flex gap-3 text-[14px] text-charcoal/60">
            <span>Cash on Delivery available</span>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 text-center text-[12px] text-charcoal/70">
            <div className="rounded-lg border border-stone-200 p-2 bg-stone-50">
              <div style={{ color: "#E8742C", fontSize: 18 }}>📦</div>
              <div className="mt-1 font-medium">Secure Packing</div>
            </div>
            <div className="rounded-lg border border-stone-200 p-2 bg-stone-50">
              <div style={{ color: "#E8742C", fontSize: 18 }}>🚚</div>
              <div className="mt-1 font-medium">Fast Delivery</div>
            </div>
            <div className="rounded-lg border border-stone-200 p-2 bg-stone-50">
              <div style={{ color: "#E8742C", fontSize: 18 }}>💬</div>
              <div className="mt-1 font-medium">Easy Support</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <section id="product-tabs" className="mt-10 bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
        <div className="flex border-b border-stone-200 overflow-x-auto">
          {[{ key: "description", label: "Description" }, { key: "details", label: "Product Details" }, { key: "shipping", label: "Shipping & Returns" }, { key: "reviews", label: `Reviews (${reviewAgg.count})` }].map((t) => (
            <button
              key={t.key}
              onClick={() => goToTab(t.key)}
              className={`px-4 sm:px-5 py-3 text-[14px] font-semibold border-b-2 transition whitespace-nowrap shrink-0 ${tab === t.key ? "border-terracotta text-terracotta" : "border-transparent text-charcoal/60 hover:text-charcoal"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="p-6 md:p-8">
          {tab === "description" && (
            <div>
              <p className={`text-charcoal/80 text-[15px] leading-relaxed whitespace-pre-line min-h-[4.5rem] ${descExpanded ? "" : "line-clamp-3"}`}>
                {product.description || product.shortDescription || "No description available."}
              </p>
              {(product.description || product.shortDescription || "").length > 120 && (
                <button onClick={() => setDescExpanded((v) => !v)} className="mt-2 text-[13px] text-terracotta font-semibold">
                  {descExpanded ? "Show less" : "Read more"}
                </button>
              )}
            </div>
          )}
          {tab === "details" && (
            <div>
            <table className="w-full text-[14px] border rounded-lg overflow-hidden">
              <tbody>
                {product.item_code && <tr className="border-b"><td className="p-3 font-semibold bg-stone-50 w-1/3">Item Code</td><td className="p-3">{product.item_code}</td></tr>}
                {product.brand && <tr className="border-b"><td className="p-3 font-semibold bg-stone-50 w-1/3">Brand</td><td className="p-3">{product.brand}</td></tr>}
                {product.category?.name && <tr className="border-b"><td className="p-3 font-semibold bg-stone-50 w-1/3">Category</td><td className="p-3">{product.category.name}</td></tr>}
                {piecesNum > 1 && <tr className="border-b"><td className="p-3 font-semibold bg-stone-50 w-1/3">Pieces per set</td><td className="p-3">{piecesNum}</td></tr>}
                {product.capacity && <tr className="border-b"><td className="p-3 font-semibold bg-stone-50 w-1/3">Capacity</td><td className="p-3">{product.capacity}</td></tr>}
                {product.material && <tr className="border-b"><td className="p-3 font-semibold bg-stone-50 w-1/3">Material</td><td className="p-3">{product.material}</td></tr>}
                {product.wattage && <tr className="border-b"><td className="p-3 font-semibold bg-stone-50 w-1/3">Wattage</td><td className="p-3">{product.wattage}</td></tr>}
                {product.sets_per_carton && <tr className="border-b"><td className="p-3 font-semibold bg-stone-50 w-1/3">Sets/Carton</td><td className="p-3">{product.sets_per_carton}</td></tr>}
                {moqNum !== 1 && product.moq && <tr className="border-b"><td className="p-3 font-semibold bg-stone-50 w-1/3">MOQ</td><td className="p-3">{product.moq}</td></tr>}
                {product.specs?.map((s, i) => <tr key={i} className="border-b last:border-b-0"><td className="p-3 font-semibold bg-stone-50 w-1/3">{s.key}</td><td className="p-3">{s.value}</td></tr>)}
              </tbody>
            </table>
            {!product.item_code && !product.brand && !product.category?.name && !(piecesNum > 1) && !product.capacity && !product.material && !product.wattage && !product.sets_per_carton && !(moqNum !== 1 && product.moq) && !(product.specs && product.specs.length) && (
              <p className="text-charcoal/60 text-[14px]">No details available.</p>
            )}
            </div>
          )}
          {tab === "shipping" && (
            <div className="space-y-2 text-charcoal/80 text-[15px]">
              {product.shippingText && <p>{product.shippingText}</p>}
              {product.returnsText && <p>{product.returnsText}</p>}
              <ul className="list-disc pl-5 space-y-1">
                <li>Free shipping on orders above ₹{settings?.freeShippingThreshold || "999"}; below that, delivery charge is ₹{settings?.deliveryCharge || "50"}.</li>
                <li>Dispatch in {settings?.dispatchDays || "2"} days, delivery in {settings?.deliveryDays || "5"} days.</li>
                <li>Return or replacement within {settings?.returnDays || "7"} days of delivery.</li>
                <li>Glass items broken in transit: send an unboxing video and photos within {settings?.unboxingHours || "24"} hours.</li>
                <li>Returned items must be unused, with original packing.</li>
                <li>Refund is given within {settings?.refundDays || "7"} days after we receive the item.</li>
              </ul>
              <p className="text-[13px] text-charcoal/60 mt-2">Cash on Delivery available.</p>
            </div>
          )}
          {tab === "reviews" && (
            <div id="reviews-section" ref={reviewsRef}>
              <div className="flex items-center gap-2 mb-4">
                <div className="flex text-amber-500 text-lg">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i}>{i < Math.round(reviewAgg.avg) ? "★" : "☆"}</span>
                  ))}
                </div>
                <span className="text-[14px] text-charcoal/60">{reviewAgg.count > 0 ? `${reviewAgg.avg} (${reviewAgg.count} reviews)` : "No reviews yet"}</span>
              </div>
              {user && canReview ? (
                <div className="border border-stone-200 rounded-xl p-4 mb-4 bg-stone-50">
                  <p className="font-semibold text-[14px] mb-2">Write a review</p>
                  <div className="flex gap-1 mb-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} onClick={() => setRating(n)} className={`text-xl ${n <= rating ? "text-amber-500" : "text-stone-300"}`}>★</button>
                    ))}
                  </div>
                  <textarea value={comment} onChange={(e) => setComment(e.target.value)} className="w-full border rounded p-2 text-[14px]" rows={3} placeholder="Your review..." />
                  <button onClick={submitReview} className="mt-2 px-4 py-2 rounded bg-terracotta text-white text-[14px]">Submit</button>
                </div>
              ) : (
                user ? (
                  <p className="text-[14px] text-charcoal/60 mb-4">You can review after your order is delivered.</p>
                ) : null
              )}
              <div className="space-y-3">
                {reviews.length === 0 && <p className="text-charcoal/60 text-[14px]">No reviews yet.</p>}
                {reviews.map((r) => (
                  <div key={r._id} className="border border-stone-200 rounded-xl p-4">
                    <div className="flex justify-between">
                      <p className="font-semibold text-[14px]">{r.userName}</p>
                      <span className="text-amber-500">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                    </div>
                    <p className="text-[12px] text-charcoal/50">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ""}</p>
                    <p className="text-[14px] text-charcoal/80 mt-1">{r.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>


      {/* Related */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl mb-4">Related Products</h2>
          <div className="product-grid">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile sticky bar */}
      <div className="product-mobile-bar md:hidden fixed bottom-0 left-0 right-0 bg-white border-t p-3 flex gap-2 z-40">
        <button onClick={() => { addToCart(product, qty); toast.success("Added"); }} className="flex-1 btn-primary py-3 rounded-full text-[14px]">Add to Cart</button>
        <button onClick={buyNow} className="flex-1 bg-charcoal text-white py-3 rounded-full text-[14px]">Buy Now</button>
      </div>
    </div>
  );
}