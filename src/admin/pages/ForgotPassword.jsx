import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api.js";
import toast from "react-hot-toast";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState("email"); // email | reset | done

  const submitEmail = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      if (data.token) setToken(data.token);
      setStep("reset");
      toast.success("Reset token generated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
    } finally { setLoading(false); }
  };

  const submitReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      toast.success("Password reset. Please log in.");
      setStep("done");
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-ivory">
      <div className="card p-8 w-full max-w-sm space-y-3">
        <h1 className="font-display text-2xl text-center">Forgot Password</h1>
        {step === "email" && (
          <form onSubmit={submitEmail} className="space-y-3">
            <input type="email" placeholder="Admin email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded px-3 py-2" required />
            <button disabled={loading} className="btn-primary w-full py-2 rounded">{loading ? "..." : "Send reset link"}</button>
          </form>
        )}
        {step === "reset" && (
          <form onSubmit={submitReset} className="space-y-3">
            <p className="text-sm text-muted">Enter a new password to reset your account.</p>
            <input type="password" placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border rounded px-3 py-2" required minLength={6} />
            <button disabled={loading} className="btn-primary w-full py-2 rounded">{loading ? "..." : "Reset password"}</button>
          </form>
        )}
        {step === "done" && <p className="text-center text-sm">Redirecting to login…</p>}
        <div className="text-center">
          <Link to="/login" className="text-sm text-terracotta">Back to login</Link>
        </div>
      </div>
    </div>
  );
}