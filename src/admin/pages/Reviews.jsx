import { useEffect, useState } from "react";
import api from "../../services/api.js";
import toast from "react-hot-toast";

export default function ReviewsAdmin() {
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState("");
  const [reviews, setReviews] = useState([]);

  useEffect(() => { api.get("/products?all=true&limit=100").then((r) => setProducts(r.data.items)); }, []);
  const load = (pid) => { if (!pid) return; api.get(`/reviews/${pid}`).then((r) => setReviews(r.data.reviews || [])); };
  useEffect(() => { load(selected); }, [selected]);

  const hide = async (id) => { await api.put(`/reviews/${id}/hide`); toast.success("Hidden"); load(selected); };

  return (
    <div className="space-y-4">
      <h1 className="text-[28px] font-semibold text-[#2E2118]">Reviews</h1>
      <select value={selected} onChange={(e) => setSelected(e.target.value)} className="border rounded px-3 py-2">
        <option value="">Select product</option>
        {products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
      </select>
      <div className="space-y-2">
        {reviews.map((r) => (
          <div key={r._id} className="bg-white border rounded p-4">
            <div className="flex justify-between">
              <p className="font-semibold text-sm">{r.userName} — {r.rating}★</p>
              <button onClick={() => hide(r._id)} className="text-red-600 text-sm">Hide</button>
            </div>
            <p className="text-sm">{r.comment}</p>
          </div>
        ))}
        {reviews.length === 0 && <p className="text-charcoal/60">No reviews.</p>}
      </div>
    </div>
  );
}