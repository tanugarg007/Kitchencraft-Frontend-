import { createContext, useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import api from "../../services/api.js";
import {
  LayoutDashboard,
  Package,
  Tags,
  Inbox,
  ClipboardList,
  CreditCard,
  Settings,
  Lock,
  LogOut,
  Search,
  Menu,
  X,
  User,
  Shield,
  Bell,
} from "lucide-react";

export const AdminSearchContext = createContext({ query: "", setQuery: () => {} });

const titles = {
  "/admin": "Dashboard",
  "/admin/products": "Products",
  "/admin/categories": "Categories",
  "/admin/enquiries": "Enquiries",
  "/admin/orders": "Orders",
  "/admin/payments": "Payments",
  "/admin/settings": "Settings",
  "/admin/change-password": "Change Password",
  "/admin/admins": "Admins",
};

const navItems = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: Tags },
  { to: "/admin/enquiries", label: "Enquiries", icon: Inbox },
  { to: "/admin/orders", label: "Orders", icon: ClipboardList },
  { to: "/admin/payments", label: "Payments", icon: CreditCard },
  { to: "/admin/settings", label: "Settings", icon: Settings },
  { to: "/admin/admins", label: "Admins", icon: Shield },
  { to: "/admin/change-password", label: "Password", icon: Lock },
];

export default function AdminLayout() {
  const { user, logout, updateProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [pendingOrders, setPendingOrders] = useState(0);
  const fileInputRef = useRef(null);

  // Poll the backend for pending orders so the notification badge stays current.
  useEffect(() => {
    let active = true;
    const loadBadge = () => {
      api
        .get("/admin/stats/notifications")
        .then((r) => { if (active) setPendingOrders(Number(r.data?.pendingOrders) || 0); })
        .catch(() => {});
    };
    loadBadge();
    const timer = setInterval(loadBadge, 30000);
    window.addEventListener("focus", loadBadge);
    return () => { active = false; clearInterval(timer); window.removeEventListener("focus", loadBadge); };
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  const handleChangeName = async () => {
    const newName = window.prompt("Enter new name", user?.name || "");
    if (!newName || newName === user?.name) return;
    try { await updateProfile({ name: newName }); setProfileOpen(false); } catch {}
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append("images", file);
      const { data } = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      await updateProfile({ photo: data.urls?.[0] });
      setProfileOpen(false);
    } catch {}
  };

  const initials = (user?.name || user?.email || "A").charAt(0).toUpperCase();

  const title = titles[location.pathname] || "Admin";

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] font-medium transition ${
      isActive
        ? "bg-[#C99A4B] text-[#2E2118] shadow-md"
        : "text-[#F5EBDD] hover:bg-[#3A251A]"
    }`;

  const SidebarContent = (
    <>
      <div className="px-2 mb-6">
        <h2 className="text-[20px] font-semibold text-[#F5EBDD] leading-tight">KitchenCraft</h2>
        <p className="text-[12px] text-[#F5EBDD]/60">Admin panel</p>
      </div>
      <nav className="space-y-1 flex-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/admin"}
              className={linkClass}
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={18} />
              <span className="flex-1">{item.label}</span>
              {item.to === "/admin/orders" && pendingOrders > 0 && (
                <span
                  title={`${pendingOrders} pending order${pendingOrders === 1 ? "" : "s"}`}
                  className="min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center"
                >
                  {pendingOrders > 99 ? "99+" : pendingOrders}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>
      <div className="mt-6 pt-4 border-t border-[#3A251A]">
        <p className="text-[12px] text-[#F5EBDD]/60 mb-2 truncate">{user?.name || user?.email}</p>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-[14px] text-[#F5EBDD] hover:bg-red-900/30"
        >
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </>
  );

  return (
    <AdminSearchContext.Provider value={{ query, setQuery }}>
      <div className="min-h-screen bg-[#F8F5F0] text-[#2E2118] admin-scope" style={{ fontFamily: "Manrope, sans-serif", fontSize: "14px" }}>
        {/* Mobile header */}
        <header className="md:hidden sticky top-0 z-20 bg-[#4A3124] text-[#F5EBDD] px-4 py-3 flex items-center justify-between">
          <button onClick={() => setMobileOpen(true)} className="p-2 rounded-lg hover:bg-[#3A251A]">
            <Menu size={20} />
          </button>
          <span className="text-[20px] font-semibold text-[#F5EBDD]">KitchenCraft</span>
        </header>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="md:hidden fixed inset-0 z-40">
            <div className="absolute inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
            <aside className="absolute left-0 top-0 bottom-0 w-64 bg-[#4A3124] text-[#F5EBDD] border-r border-[#3A251A] p-5 flex flex-col">
              <button onClick={() => setMobileOpen(false)} className="self-end mb-2 p-1 rounded hover:bg-[#F8F5F0]">
                <X size={18} />
              </button>
              {SidebarContent}
            </aside>
          </div>
        )}

        {/* Desktop sidebar */}
        <aside className="hidden md:flex fixed inset-y-0 left-0 w-64 flex-col bg-[#4A3124] text-[#F5EBDD] border-r border-[#3A251A] p-5 z-30">
          {SidebarContent}
        </aside>

        {/* Main */}
        <div className="md:pl-64">
          <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-[#EADFCE] px-4 md:px-6 py-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <h1 className="text-[24px] font-semibold leading-tight">{title}</h1>
              <div className="flex flex-wrap items-center gap-3 md:ml-auto">
                <button
                  onClick={() => navigate("/admin/orders")}
                  title={pendingOrders > 0 ? `${pendingOrders} pending order${pendingOrders === 1 ? "" : "s"}` : "No pending orders"}
                  className="relative p-2 rounded-xl border border-[#EADFCE] bg-white hover:bg-[#F5EBDD] transition"
                >
                  <Bell size={18} className="text-[#7A4E2D]" />
                  {pendingOrders > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center">
                      {pendingOrders > 99 ? "99+" : pendingOrders}
                    </span>
                  )}
                </button>
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#2E2118]/50" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search..."
                    className="pl-9 pr-3 py-2 rounded-xl border border-[#EADFCE] bg-white text-[14px] w-44 sm:w-48 md:w-64 max-w-[60vw] focus:outline-none focus:ring-2 focus:ring-[#B8893E]"
                  />
                </div>
                <div className="relative hidden md:block">
                  <button onClick={() => setProfileOpen((v) => !v)} className="flex items-center gap-2">
                    {user?.photo ? (
                      <img src={user.photo} alt={user?.name} className="w-9 h-9 rounded-full object-cover border border-[#EADFCE]" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-[#7A4E2D] text-white flex items-center justify-center font-semibold text-[14px]">
                        {initials}
                      </div>
                    )}
                    <span className="text-[14px] text-[#2E2118]">{user?.name || user?.email}</span>
                  </button>
                  {profileOpen && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setProfileOpen(false)} />
                      <div className="absolute right-0 mt-2 w-48 bg-white border border-[#EADFCE] rounded-xl shadow-lg z-40 py-1">
                        <button onClick={() => { navigate("/account"); setProfileOpen(false); }} className="w-full text-left px-4 py-2 text-[14px] hover:bg-[#F8F5F0]">My Profile</button>
                        <label className="block w-full text-left px-4 py-2 text-[14px] hover:bg-[#F8F5F0] cursor-pointer">
                          Change Photo
                          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                        </label>
                        <button onClick={handleChangeName} className="w-full text-left px-4 py-2 text-[14px] hover:bg-[#F8F5F0]">Change Name</button>
                        <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-[14px] text-red-700 hover:bg-red-50">Logout</button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </header>

          <main className="p-4 md:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminSearchContext.Provider>
  );
}