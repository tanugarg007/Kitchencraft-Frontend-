import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../services/api.js";
import toast from "react-hot-toast";

const makeSquareImage = (file) => new Promise((resolve, reject) => {
  const imageUrl = URL.createObjectURL(file);
  const image = new Image();

  image.onload = () => {
    try {
      const side = Math.max(image.naturalWidth, image.naturalHeight);
      const canvas = document.createElement("canvas");
      canvas.width = side;
      canvas.height = side;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Unable to process image");

      context.fillStyle = "#fff";
      context.fillRect(0, 0, side, side);
      context.drawImage(
        image,
        Math.round((side - image.naturalWidth) / 2),
        Math.round((side - image.naturalHeight) / 2),
      );
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(imageUrl);
        if (!blob) {
          reject(new Error("Unable to process image"));
          return;
        }
        const name = file.name.replace(/\.[^.]+$/, "") || "image";
        resolve(new File([blob], `${name}.jpg`, { type: "image/jpeg" }));
      }, "image/jpeg", 0.92);
    } catch (error) {
      URL.revokeObjectURL(imageUrl);
      reject(error);
    }
  };
  image.onerror = () => {
    URL.revokeObjectURL(imageUrl);
    reject(new Error("Unable to read image"));
  };
  image.src = imageUrl;
});

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id && id !== "new";
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    name: "", item_code: "", brand: "", pieces_per_set: "", capacity: "", material: "", wattage: "", sets_per_carton: "",
    category: "", subcategory: "", shortDescription: "", description: "",
    moq: "1", price: "", mrp: "", stockQty: 0, shippingText: "", returnsText: "", isFeatured: false, isActive: true, stockStatus: "in-stock", specs: [], images: [],
  });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    api.get("/categories").then((r) => setCategories(r.data));
    if (isEdit) {
      api.get(`/products/${id}` + "?").catch(() => {});
      // fetch by id via list? We'll fetch all and find; simpler: use slug not id. But route uses id. Fetch product by id not available publicly. Use admin all.
      api.get("/products?all=true&limit=100").then((r) => {
        const p = r.data.items.find((x) => x._id === id);
        if (p) setForm({
          name: p.name, item_code: p.item_code || "", brand: p.brand || "", pieces_per_set: p.pieces_per_set || "", capacity: p.capacity || "", material: p.material || "", wattage: p.wattage || "", sets_per_carton: p.sets_per_carton || "",
          category: p.category?._id || p.category, subcategory: p.subcategory || "",
          shortDescription: p.shortDescription, description: p.description, moq: p.moq, price: p.price || "", mrp: p.mrp || "", stockQty: p.stockQty || 0, shippingText: p.shippingText || "", returnsText: p.returnsText || "",
          isFeatured: p.isFeatured, isActive: p.isActive, stockStatus: p.stockStatus || "in-stock", specs: p.specs || [], images: p.images || [],
        });
      });
    }
  }, [id]);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const uploadImages = async (files) => {
    if (!files?.length) return;
    const fd = new FormData();
    setUploading(true);
    try {
      const squareImages = await Promise.all(Array.from(files, makeSquareImage));
      squareImages.forEach((file) => fd.append("images", file));
      const { data } = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      update("images", [...form.images, ...data.urls]);
    } catch { toast.error("Upload failed"); }
    finally { setUploading(false); }
  };

  const removeImage = (i) => update("images", form.images.filter((_, idx) => idx !== i));

  const addSpec = () => update("specs", [...form.specs, { key: "", value: "" }]);
  const updateSpec = (i, k, v) => {
    const s = [...form.specs]; s[i] = { ...s[i], [k]: v }; update("specs", s);
  };
  const removeSpec = (i) => update("specs", form.specs.filter((_, idx) => idx !== i));

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (isEdit) await api.put(`/products/${id}`, form);
      else await api.post("/products", form);
      toast.success("Saved");
      navigate("/admin/products");
    } catch (err) { toast.error(err.response?.data?.message || "Failed"); }
  };

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-3xl mb-4">{isEdit ? "Edit Product" : "New Product"}</h1>
      <form onSubmit={submit} className="space-y-4">
        <input required placeholder="Name" value={form.name} onChange={(e) => update("name", e.target.value)} className="w-full border rounded px-3 py-2" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input placeholder="Item code" value={form.item_code} onChange={(e) => update("item_code", e.target.value)} className="flex-1 border rounded px-3 py-2" />
          <input placeholder="Brand" value={form.brand} onChange={(e) => update("brand", e.target.value)} className="flex-1 border rounded px-3 py-2" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input placeholder="Pieces per set" value={form.pieces_per_set} onChange={(e) => update("pieces_per_set", e.target.value)} className="flex-1 border rounded px-3 py-2" />
          <input placeholder="Capacity" value={form.capacity} onChange={(e) => update("capacity", e.target.value)} className="flex-1 border rounded px-3 py-2" />
          <input placeholder="Material" value={form.material} onChange={(e) => update("material", e.target.value)} className="flex-1 border rounded px-3 py-2" />
          <input placeholder="Wattage" value={form.wattage} onChange={(e) => update("wattage", e.target.value)} className="flex-1 border rounded px-3 py-2" />
          <input placeholder="Sets per carton" value={form.sets_per_carton} onChange={(e) => update("sets_per_carton", e.target.value)} className="flex-1 border rounded px-3 py-2" />
        </div>
        <select value={form.category} onChange={(e) => update("category", e.target.value)} className="w-full border rounded px-3 py-2" required>
          <option value="">Select category</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <input placeholder="Subcategory" value={form.subcategory} onChange={(e) => update("subcategory", e.target.value)} className="w-full border rounded px-3 py-2" />
        <input placeholder="Short description" value={form.shortDescription} onChange={(e) => update("shortDescription", e.target.value)} className="w-full border rounded px-3 py-2" />
        <textarea placeholder="Description" value={form.description} onChange={(e) => update("description", e.target.value)} className="w-full border rounded px-3 py-2" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input placeholder="MOQ" value={form.moq} onChange={(e) => update("moq", e.target.value)} className="flex-1 border rounded px-3 py-2" />
          <input placeholder="Price (optional)" value={form.price} onChange={(e) => update("price", e.target.value)} className="flex-1 border rounded px-3 py-2" />
          <input placeholder="MRP" value={form.mrp} onChange={(e) => update("mrp", e.target.value)} className="flex-1 border rounded px-3 py-2" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="number" placeholder="Stock qty" value={form.stockQty} onChange={(e) => update("stockQty", Number(e.target.value))} className="flex-1 border rounded px-3 py-2" />
          <input placeholder="Shipping text" value={form.shippingText} onChange={(e) => update("shippingText", e.target.value)} className="flex-1 border rounded px-3 py-2" />
          <input placeholder="Returns text" value={form.returnsText} onChange={(e) => update("returnsText", e.target.value)} className="flex-1 border rounded px-3 py-2" />
        </div>
        <div className="flex flex-wrap gap-4">
          <label><input type="checkbox" checked={form.isFeatured} onChange={(e) => update("isFeatured", e.target.checked)} /> Featured</label>
          <label><input type="checkbox" checked={form.isActive} onChange={(e) => update("isActive", e.target.checked)} /> Active</label>
        </div>
        <div>
          <label className="text-sm">Stock status</label>
          <select value={form.stockStatus} onChange={(e) => update("stockStatus", e.target.value)} className="w-full border rounded px-3 py-2 mt-1">
            <option value="in-stock">In stock</option>
            <option value="out-of-stock">Out of stock</option>
          </select>
        </div>

        <div>
          <p className="font-semibold mb-2">Images</p>
          <input type="file" multiple accept="image/*" onChange={(e) => { uploadImages(e.target.files); e.target.value = ""; }} />
          <p className="text-sm text-gray-500 mt-1">Images are saved as squares with the full photo preserved (no cropping).</p>
          {uploading && <p>Uploading...</p>}
          <div className="flex flex-wrap gap-2 mt-2">
            {form.images.map((img, i) => (
              <div key={i} className="relative">
                <img src={img} alt="" className="w-20 h-20 object-contain rounded bg-white" />
                <button type="button" onClick={() => removeImage(i)} className="absolute top-0 right-0 bg-red-600 text-white text-xs px-1">x</button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <p className="font-semibold">Specs</p>
            <button type="button" onClick={addSpec} className="text-terracotta text-sm">+ Add</button>
          </div>
          {form.specs.map((s, i) => (
            <div key={i} className="flex flex-wrap gap-2 mb-2">
              <input placeholder="Key" value={s.key} onChange={(e) => updateSpec(i, "key", e.target.value)} className="flex-1 border rounded px-3 py-2" />
              <input placeholder="Value" value={s.value} onChange={(e) => updateSpec(i, "value", e.target.value)} className="flex-1 border rounded px-3 py-2" />
              <button type="button" onClick={() => removeSpec(i)} className="text-red-600">x</button>
            </div>
          ))}
        </div>

        <button className="btn-primary px-6 py-2 rounded">Save</button>
      </form>
    </div>
  );
}