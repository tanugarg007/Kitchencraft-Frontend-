import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { API_URL } from "../../services/api.js";
import toast from "react-hot-toast";

function getSafeRedirect(raw) {
  if (typeof raw !== "string") return "/";
  const path = raw.trim();
  if (!path.startsWith("/") || path.startsWith("//")) return "/";
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return "/";
  if (path === "/login" || path === "/admin/login") return "/";
  if (path.startsWith("/admin")) return "/";
  return path;
}

export default function Login() {
  const { login, register, loginWithToken, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTab] = useState("login");
  const [submitted, setSubmitted] = useState(false);
  const initialState = location.state || {};
  const [form, setForm] = useState({
    name: "",
    email: typeof initialState.email === "string" ? initialState.email : "",
    password: "",
    confirm: "",
    phone: "",
  });
const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(typeof initialState.message === "string" ? initialState.message : "");
  const [showPass, setShowPass] = useState(false);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const [countryCode, setCountryCode] = useState("+91");
  const oauthHandled = useRef(false);

  const countryCodes = [
    { code: "+91", label: "India (+91)" },
    { code: "+1", label: "United States / Canada (+1)" },
    { code: "+44", label: "United Kingdom (+44)" },
    { code: "+971", label: "UAE (+971)" },
    { code: "+61", label: "Australia (+61)" },
    { code: "+81", label: "Japan (+81)" },
    { code: "+86", label: "China (+86)" },
    { code: "+33", label: "France (+33)" },
    { code: "+49", label: "Germany (+49)" },
    { code: "+39", label: "Italy (+39)" },
    { code: "+7", label: "Russia (+7)" },
    { code: "+55", label: "Brazil (+55)" },
    { code: "+52", label: "Mexico (+52)" },
    { code: "+27", label: "South Africa (+27)" },
    { code: "+60", label: "Malaysia (+60)" },
    { code: "+65", label: "Singapore (+65)" },
    { code: "+64", label: "New Zealand (+64)" },
    { code: "+34", label: "Spain (+34)" },
    { code: "+46", label: "Sweden (+46)" },
    { code: "+41", label: "Switzerland (+41)" },
    { code: "+31", label: "Netherlands (+31)" },
    { code: "+47", label: "Norway (+47)" },
    { code: "+45", label: "Denmark (+45)" },
    { code: "+358", label: "Finland (+358)" },
    { code: "+353", label: "Ireland (+353)" },
    { code: "+32", label: "Belgium (+32)" },
    { code: "+43", label: "Austria (+43)" },
    { code: "+48", label: "Poland (+48)" },
    { code: "+90", label: "Turkey (+90)" },
    { code: "+82", label: "South Korea (+82)" },
    { code: "+62", label: "Indonesia (+62)" },
    { code: "+63", label: "Philippines (+63)" },
    { code: "+84", label: "Vietnam (+84)" },
    { code: "+66", label: "Thailand (+66)" },
    { code: "+94", label: "Sri Lanka (+94)" },
    { code: "+92", label: "Pakistan (+92)" },
    { code: "+880", label: "Bangladesh (+880)" },
    { code: "+977", label: "Nepal (+977)" },
    { code: "+966", label: "Saudi Arabia (+966)" },
    { code: "+973", label: "Bahrain (+973)" },
    { code: "+965", label: "Kuwait (+965)" },
    { code: "+968", label: "Oman (+968)" },
    { code: "+974", label: "Qatar (+974)" },
    { code: "+20", label: "Egypt (+20)" },
    { code: "+212", label: "Morocco (+212)" },
    { code: "+234", label: "Nigeria (+234)" },
    { code: "+254", label: "Kenya (+254)" },
    { code: "+255", label: "Tanzania (+255)" },
    { code: "+256", label: "Uganda (+256)" },
    { code: "+233", label: "Ghana (+233)" },
  ];

  const params = new URLSearchParams(location.search);
  const from = location.state?.from || params.get("redirect") || params.get("next") || "/";

  useEffect(() => {
    if (initialState.message) toast.success(initialState.message);
    if (location.state) window.history.replaceState({}, "", location.pathname + location.search);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (user && !submitted) {
      navigate(user.role === "admin" ? "/admin" : "/", { replace: true });
    }
  }, [user, authLoading, submitted, navigate]);

  const redirectByRole = (u) => {
    if (u?.role === "admin") {
      navigate("/admin", { replace: true });
      return;
    }
    const target = getSafeRedirect(from);
    navigate(target, { replace: true });
  };

  useEffect(() => {
    if (oauthHandled.current) return;
    const sp = new URLSearchParams(location.search);
    const token = sp.get("token");
    const oauthError = sp.get("oauth_error");
    if (!token && !oauthError) return;
    oauthHandled.current = true;
    setSubmitted(true);
    if (oauthError) {
      const messages = {
        not_configured: "Google sign-in is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on the server.",
        cancelled: "Google sign-in was cancelled.",
        invalid_state: "Google sign-in expired. Please try again.",
        admin_email: "This email belongs to an admin account. Use the admin login form.",
        email_unverified: "Your Google email is not verified.",
      };
      setError(messages[oauthError] || "Google sign-in failed. Please try again.");
      window.history.replaceState({}, "", "/login");
      return;
    }
    setLoading(true);
    (async () => {
      try {
        const u = await loginWithToken(token);
        toast.success("Welcome");
        const target = getSafeRedirect(sp.get("redirect"));
        navigate(u.role === "admin" ? "/admin" : target, { replace: true });
      } catch {
        setError("Google sign-in failed. Please try again.");
        window.history.replaceState({}, "", "/login");
      } finally {
        setLoading(false);
      }
    })();
  }, [location.search, loginWithToken, navigate]);

  const submitLogin = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setLoading(true); setError("");
    // Read from the DOM in case browser autofill did not update React state.
    const email = (emailRef.current?.value || form.email || "").trim();
    const password = passwordRef.current?.value || form.password || "";
    if (email && email !== form.email) setForm((f) => ({ ...f, email }));
    if (password && password !== form.password) setForm((f) => ({ ...f, password }));
    try {
      const data = await login(email, password);
      toast.success("Welcome");
      redirectByRole(data.user);
    } catch (err) {
      setError((err.response?.data?.message || "Login failed") + (email ? ` (email: ${email})` : ""));
    } finally { setLoading(false); }
  };

  const submitCreate = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    setSubmitted(true);
    try {
      const fullPhone = form.phone.trim() ? `${countryCode} ${form.phone.trim()}` : "";
      const data = await register({ name: form.name, email: form.email, password: form.password, phone: fullPhone });
      toast.success("Account created");
      redirectByRole(data.user);
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally { setLoading(false); }
  };

  const google = () => {
    const target = getSafeRedirect(from);
    window.location.href = `${API_URL}/auth/google?redirect=${encodeURIComponent(target)}`;
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-6"
      style={{ background: "linear-gradient(135deg, #F5EBDD 0%, #E8D3B0 100%)" }}
    >
      <div className="w-full max-w-md">
        <div className="text-center mb-4">
          <div
            className="inline-flex items-center justify-center rounded-2xl shadow-md"
            style={{ width: 56, height: 56, background: "#7A4E2D" }}
          >
            <span style={{ color: "#fff", fontFamily: "var(--font-display, serif)", fontSize: 28, fontWeight: 700 }}>K</span>
          </div>
          <h1 style={{ fontSize: 40, lineHeight: 1.1, marginTop: 8 }} className="font-display max-md:!text-[30px]">
            KitchenCraft
          </h1>
          <p className="text-text-muted text-sm">Login to your account</p>
        </div>

        <div className="card p-6 space-y-4 shadow-lg">
          <div className="flex rounded-full bg-bg-alt p-1">
            <button
              type="button"
              onClick={() => { setTab("login"); setError(""); }}
              className="flex-1 py-2 text-sm font-semibold rounded-full transition"
              style={tab === "login" ? { background: "#7A4E2D", color: "#fff" } : { color: "#2E2118" }}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => { setTab("create"); setError(""); }}
              className="flex-1 py-2 text-sm font-semibold rounded-full transition"
              style={tab === "create" ? { background: "#7A4E2D", color: "#fff" } : { color: "#2E2118" }}
            >
              Create account
            </button>
          </div>

          {tab === "login" ? (
            <form onSubmit={submitLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1 uppercase tracking-wide">Email</label>
                <input
                  ref={emailRef}
                  name="email"
                  placeholder="you@example.com"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => { setForm((f) => ({ ...f, email: e.target.value })); setNotice(""); setError(""); }}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1 uppercase tracking-wide">Password</label>
                <div className="relative">
                  <input
                    ref={passwordRef}
                    name="password"
                    placeholder="••••••••"
                    type={showPass ? "text" : "password"}
                    autoComplete="current-password"
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    className="input pr-12"
                    required
                  />
                  <button type="button" onClick={() => setShowPass((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted text-xs">
                    {showPass ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
              <div className="flex justify-end">
                <Link to="/admin/forgot-password" className="text-xs text-primary hover:underline">Forgot password?</Link>
              </div>
              {notice && <p className="text-green-700 text-sm">{notice}</p>}
              {error && <p className="text-red-600 text-sm">{error}</p>}
              <button disabled={loading} className="btn btn-primary btn-block">
                {loading ? "Signing in..." : "Login"}
              </button>
            </form>
          ) : (
            <form onSubmit={submitCreate} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1 uppercase tracking-wide">Name</label>
                <input
                  placeholder="Your name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1 uppercase tracking-wide">Phone</label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="input"
                    style={{ width: "clamp(92px, 30vw, 150px)", flexShrink: 0 }}
                  >
                    {countryCodes.map((c) => (
                      <option key={c.code} value={c.code}>{c.label}</option>
                    ))}
                  </select>
                  <input
                    placeholder="Phone number"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="input"
                    inputMode="tel"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1 uppercase tracking-wide">Email</label>
                <input
                  placeholder="you@example.com"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1 uppercase tracking-wide">Password</label>
                <input
                  placeholder="••••••••"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1 uppercase tracking-wide">Confirm password</label>
                <input
                  placeholder="••••••••"
                  type="password"
                  value={form.confirm}
                  onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                  className="input"
                  required
                />
              </div>
              {error && <p className="text-red-600 text-sm">{error}</p>}
              <button disabled={loading} className="btn btn-primary btn-block">
                {loading ? "Creating..." : "Create account"}
              </button>
            </form>
          )}

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs text-text-muted uppercase tracking-wide">or</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <button
            type="button"
            onClick={google}
            className="w-full flex items-center justify-center gap-3 border border-border-strong rounded-full py-2.5 bg-surface hover:bg-bg-alt transition"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>
        </div>
      </div>
    </div>
  );
}