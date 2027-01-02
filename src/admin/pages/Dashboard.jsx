import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import api from "../../services/api.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import {
  Package,
  CheckCircle2,
  XCircle,
  Tags,
  Inbox,
  ClipboardList,
  CreditCard,
  ImageIcon,
  Bell,
} from "lucide-react";

const notifyStyle = {
  sent: "bg-emerald-100 text-emerald-700",
  failed: "bg-rose-100 text-rose-700",
  pending: "bg-sky-100 text-sky-700",
  sending: "bg-sky-100 text-sky-700",
  skipped: "bg-stone-100 text-stone-600",
};

const fmtTime = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

function NotificationStatus({ notifications }) {
  const channels = [
    ["Email", notifications?.email],
    ["WhatsApp", notifications?.whatsapp],
  ];
  return (
    <div className="flex flex-col gap-1">
      {channels.map(([label, n]) => (
        <div key={label} className="flex items-center gap-1.5 text-[11px]">
          <span className="font-semibold text-[#2E2118]/60 w-14">{label}</span>
          {n ? (
            <span
              title={n.lastError || (n.nextRetryAt ? `Next retry: ${fmtTime(n.nextRetryAt)}` : "")}
              className={`px-1.5 py-0.5 rounded-full font-medium ${notifyStyle[n.status] || "bg-stone-100 text-stone-600"}`}
            >
              {n.status === "sent"
                ? `sent ${fmtTime(n.sentAt)}`
                : n.status === "failed"
                ? `failed (${n.attempts} tries)`
                : n.status}
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded-full bg-stone-100 text-stone-500">not started</span>
          )}
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  usePageTitle("Dashboard");
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  useEffect(() => { api.get("/admin/stats").then((r) => setStats(r.data)); }, []);

  if (!stats) {
    return <div className="py-10 text-center text-[#2E2118]/60">Loading dashboard...</div>;
  }

  const cards = [
    { label: "Total Products", value: stats.totalProducts, icon: Package, color: "#7A4E2D" },
    { label: "Active", value: stats.activeProducts, icon: CheckCircle2, color: "#B8893E" },
    { label: "Inactive", value: stats.inactiveProducts, icon: XCircle, color: "#9B7B5A" },
    { label: "Categories", value: stats.totalCategories, icon: Tags, color: "#7A4E2D" },
    { label: "Enquiries", value: stats.totalEnquiries, icon: Inbox, color: "#B8893E" },
    { label: "Orders", value: stats.totalOrders ?? 0, icon: ClipboardList, color: "#7A4E2D" },
    { label: "Pending Orders", value: stats.pendingOrders ?? 0, icon: Bell, color: "#C0392B" },
    { label: "Payments", value: stats.paidPayments ?? 0, icon: CreditCard, color: "#B8893E" },
  ];

  const statusStyle = {
    new: "bg-orange-100 text-orange-700",
    contacted: "bg-blue-100 text-blue-700",
    done: "bg-green-100 text-green-700",
  };

  const orderStatusStyle = {
    placed: "bg-sky-100 text-sky-700",
    confirmed: "bg-indigo-100 text-indigo-700",
    shipped: "bg-amber-100 text-amber-700",
    delivered: "bg-emerald-100 text-emerald-700",
    cancelled: "bg-rose-100 text-rose-700",
  };

  const paymentStyle = {
    paid: "bg-emerald-100 text-emerald-700",
    pending: "bg-amber-100 text-amber-700",
    failed: "bg-rose-100 text-rose-700",
  };

  const methodLabel = { cod: "COD", razorpay: "Razorpay", paytm: "Paytm" };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#EADFCE] rounded-xl p-3 shadow-sm flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-[#7A4E2D] text-white flex items-center justify-center font-semibold text-[13px]">
          {(user?.name || user?.email || "A").charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="text-[11px] text-[#2E2118]/60">Welcome back</p>
          <p className="text-[14px] font-semibold text-[#2E2118]">{user?.name || user?.email}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white border border-[#EADFCE] rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-[12px] uppercase tracking-wide text-[#2E2118]/60">{c.label}</p>
                <Icon size={16} style={{ color: c.color }} />
              </div>
              <p className="text-[24px] font-semibold mt-2" style={{ color: c.color }}>{c.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#EADFCE] rounded-xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-[#EADFCE]">
            <h2 className="text-[18px] font-semibold">Recent Enquiries</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[14px]">
              <thead className="bg-[#F8F5F0]">
                <tr>
                  <th className="px-4 py-2 text-left">Name</th>
                  <th className="px-4 py-2 text-left">Phone</th>
                  <th className="px-4 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentEnquiries?.length ? stats.recentEnquiries.map((e) => (
                  <tr key={e._id} className="border-t border-[#EADFCE]/50">
                    <td className="px-4 py-2 font-medium">{e.name}</td>
                    <td className="px-4 py-2 text-[#2E2118]/70">{e.phone}</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-[12px] font-medium ${statusStyle[e.status] || "bg-stone text-[#2E2118]"}`}>
                        {e.status}
                      </span>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={3} className="px-4 py-6 text-center text-[#2E2118]/50">No enquiries yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#EADFCE] rounded-xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-[#EADFCE]">
            <h2 className="text-[18px] font-semibold">Recent Orders</h2>
            <p className="text-[12px] text-[#2E2118]/60 mt-0.5">Click an order to open it.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[14px]">
              <thead className="bg-[#F8F5F0]">
                <tr>
                  <th className="px-4 py-2 text-left">Order</th>
                  <th className="px-4 py-2 text-left">Customer</th>
                  <th className="px-4 py-2 text-left">Total</th>
                  <th className="px-4 py-2 text-left">Status</th>
                  <th className="px-4 py-2 text-left">Notifications</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders?.length ? stats.recentOrders.map((o) => (
                  <tr
                    key={o._id}
                    onClick={() => navigate(`/admin/orders?order=${o._id}`)}
                    title="Open order"
                    className="border-t border-[#EADFCE]/50 cursor-pointer hover:bg-[#FBF6EE] transition"
                  >
                    <td className="px-4 py-2 font-medium">
                      #{String(o._id).slice(-8).toUpperCase()}
                      <p className="text-[11px] font-normal text-[#2E2118]/50">{fmtTime(o.createdAt)}</p>
                    </td>
                    <td className="px-4 py-2 text-[#2E2118]/70">{o.user?.name || o.shippingAddress?.name || "Guest"}</td>
                    <td className="px-4 py-2 font-semibold">₹{o.total}</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-[12px] font-medium ${orderStatusStyle[o.orderStatus] || "bg-stone-100 text-[#2E2118]"}`}>
                        {o.orderStatus}
                      </span>
                    </td>
                    <td className="px-4 py-2"><NotificationStatus notifications={o.notifications} /></td>
                  </tr>
                )) : (
                  <tr><td colSpan={5} className="px-4 py-6 text-center text-[#2E2118]/50">No orders yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#EADFCE] rounded-xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-[#EADFCE]">
            <h2 className="text-[18px] font-semibold">Recent Payments</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[14px]">
              <thead className="bg-[#F8F5F0]">
                <tr>
                  <th className="px-4 py-2 text-left">Order</th>
                  <th className="px-4 py-2 text-left">Method</th>
                  <th className="px-4 py-2 text-left">Amount</th>
                  <th className="px-4 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentPayments?.length ? stats.recentPayments.map((o) => (
                  <tr key={o._id} className="border-t border-[#EADFCE]/50">
                    <td className="px-4 py-2 font-medium">#{String(o._id).slice(-8).toUpperCase()}</td>
                    <td className="px-4 py-2 text-[#2E2118]/70">{methodLabel[o.paymentMethod] || o.paymentMethod}</td>
                    <td className="px-4 py-2 font-semibold">₹{o.total}</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-[12px] font-medium ${paymentStyle[o.paymentStatus] || "bg-stone-100 text-[#2E2118]"}`}>
                        {o.paymentStatus}
                      </span>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-[#2E2118]/50">No payments yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#EADFCE] rounded-xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-[#EADFCE]">
            <h2 className="text-[18px] font-semibold">Recent Products</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[14px]">
              <thead className="bg-[#F8F5F0]">
                <tr>
                  <th className="px-4 py-2 text-left">Photo</th>
                  <th className="px-4 py-2 text-left">Name</th>
                  <th className="px-4 py-2 text-left">Category</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentProducts?.length ? stats.recentProducts.map((p) => (
                  <tr key={p._id} className="border-t border-[#EADFCE]/50">
                    <td className="px-4 py-2">
                      {p.images?.[0] ? (
                        <img src={p.images[0]} alt={p.name} className="w-10 h-10 rounded-lg object-contain border border-[#EADFCE]" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-[#F8F5F0] flex items-center justify-center text-[#2E2118]/40">
                          <ImageIcon size={16} />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2 font-medium">{p.name}</td>
                    <td className="px-4 py-2 text-[#2E2118]/70">{p.category?.name || "-"}</td>
                  </tr>
                )) : (
                  <tr><td colSpan={3} className="px-4 py-6 text-center text-[#2E2118]/50">No products yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}