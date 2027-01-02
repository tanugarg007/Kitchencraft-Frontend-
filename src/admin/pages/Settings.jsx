import { useEffect, useState } from "react";
import api from "../../services/api.js";
import toast from "react-hot-toast";
import { Save } from "lucide-react";

export default function SettingsAdmin() {
  const [form, setForm] = useState(null);
  useEffect(() => { api.get("/settings").then((r) => setForm(r.data)); }, []);
  if (!form) return <div className="py-10 text-center text-[#2E2118]/60">Loading...</div>;
  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const uploadHero = async (files) => {
    const fd = new FormData();
    fd.append("images", files[0]);
    const { data } = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
    update("heroImage", data.urls[0]);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.put("/settings", form);
      toast.success("Saved");
    } catch { toast.error("Failed"); }
  };

  const fields = ["shopName", "phone", "whatsapp", "businessEmail", "address", "timings", "googleMapLink", "heroHeading", "offerBanner", "heroImage", "freeShippingThreshold", "deliveryCharge", "dispatchDays", "deliveryDays", "returnDays", "unboxingHours", "refundDays"];

  return (
    <form onSubmit={save} className="space-y-4">
      <div>
        <h1 className="text-[28px] font-semibold text-[#2E2118]">Site Settings</h1>
        <p className="text-[14px] text-[#2E2118]/60 mt-1">Update store information and hero content.</p>
      </div>
      <div className="bg-white border border-[#EADFCE] rounded-xl p-5 shadow-sm space-y-4 max-w-2xl">
        {fields.map((k) => (
          <div key={k}>
            <label className="block text-[13px] text-[#2E2118]/70 mb-1 capitalize">{k.replace(/([A-Z])/g, " $1")}</label>
            <input value={form[k] || ""} onChange={(e) => update(k, e.target.value)}
              className="w-full rounded-xl border border-[#EADFCE] bg-white px-3 py-2 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#B8893E]" />
          </div>
        ))}
        <div>
          <label className="block text-[13px] text-[#2E2118]/70 mb-1">Hero image upload</label>
          <div className="flex items-center gap-3">
            <input type="file" accept="image/*" onChange={(e) => uploadHero(e.target.files)} className="text-[13px]" />
            {form.heroImage && <img src={form.heroImage} alt="hero" className="w-16 h-10 object-cover rounded-lg border border-[#EADFCE]" />}
          </div>
        </div>
        <div>
          <p className="text-[13px] font-semibold text-[#2E2118] mb-2">Social links</p>
          <div className="space-y-2">
            {["facebook", "instagram", "youtube"].map((k) => (
              <input key={k} placeholder={k} value={form.socialLinks?.[k] || ""}
                onChange={(e) => setForm((f) => ({ ...f, socialLinks: { ...f.socialLinks, [k]: e.target.value } }))}
                className="w-full rounded-xl border border-[#EADFCE] bg-white px-3 py-2 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#B8893E]" />
            ))}
          </div>
        </div>
        <button type="submit" className="flex items-center gap-2 px-5 py-2 rounded-xl bg-[#7A4E2D] text-white text-[14px] font-medium shadow-sm">
          <Save size={16} /> Save Settings
        </button>
      </div>
    </form>
  );
}