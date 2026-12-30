import { useState } from "react";
import api from "../../services/api.js";
import toast from "react-hot-toast";
import { Lock, Save } from "lucide-react";

export default function ChangePassword() {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "" });
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.put("/auth/change-password", form);
      toast.success("Password changed");
      setForm({ currentPassword: "", newPassword: "" });
    } catch (err) { toast.error(err.response?.data?.message || "Failed"); }
  };
  return (
    <form onSubmit={submit} className="space-y-4 max-w-md">
      <div>
        <h1 className="text-[28px] font-semibold text-[#2E2118]">Change Password</h1>
        <p className="text-[14px] text-[#2E2118]/60 mt-1">Update your admin password.</p>
      </div>
      <div className="bg-white border border-[#EADFCE] rounded-xl p-5 shadow-sm space-y-3">
        <div>
          <label className="block text-[13px] text-[#2E2118]/70 mb-1">Current password</label>
          <input type="password" placeholder="Current password" value={form.currentPassword}
            onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
            className="w-full rounded-xl border border-[#EADFCE] bg-white px-3 py-2 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#B8893E]" required />
        </div>
        <div>
          <label className="block text-[13px] text-[#2E2118]/70 mb-1">New password</label>
          <input type="password" placeholder="New password" value={form.newPassword}
            onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
            className="w-full rounded-xl border border-[#EADFCE] bg-white px-3 py-2 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#B8893E]" required />
        </div>
        <button type="submit" className="flex items-center gap-2 px-5 py-2 rounded-xl bg-[#7A4E2D] text-white text-[14px] font-medium shadow-sm">
          <Lock size={16} /> Update Password
        </button>
      </div>
    </form>
  );
}