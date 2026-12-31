import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api.js";
import toast from "react-hot-toast";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState("email"); // email | otp | reset | done
  const [doneMessage, setDoneMessage] = useState("");

  const sendOtp = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setOtp("");
      setStep("otp");
      toast.success("OTP sent to your email");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const submitOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/verify-otp", { email, otp });
      setResetToken(data.resetToken);
      setStep("reset");
      toast.success("OTP verified");
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const submitReset = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/auth/reset-password", { token: resetToken, password });
      const resetEmail = data.email || email;
      const message = "Password reset successful. Please log in with your new password.";
      toast.success(message);
      setDoneMessage(message);
      setPassword("");
      setConfirm("");
      setStep("done");
      setTimeout(() => navigate("/login", { state: { email: resetEmail, message }, replace: true }), 1200);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-ivory">
      <div className="card p-8 w-full max-w-sm space-y-3">
        <h1 className="font-display text-2xl text-center">Forgot Password</h1>

        {step === "email" && (
          <form onSubmit={sendOtp} className="space-y-3">
            <p className="text-sm text-muted text-center">Enter your email to get a 6-digit OTP.</p>
            <input
              type="email"
              placeholder="Your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded px-3 py-2"
              required
            />
            <button disabled={loading} className="btn-primary w-full py-2 rounded">
              {loading ? "Sending..." : "Send OTP"}
            </button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={submitOtp} className="space-y-3">
            <p className="text-sm text-muted text-center">
              Enter the 6-digit OTP sent to <b>{email}</b>.
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="w-full border rounded px-3 py-2 text-center tracking-[0.5em] text-lg"
              required
            />
            <button disabled={loading} className="btn-primary w-full py-2 rounded">
              {loading ? "Verifying..." : "Verify OTP"}
            </button>
            <div className="flex justify-between text-xs">
              <button type="button" onClick={() => setStep("email")} className="text-muted hover:underline">
                Change email
              </button>
              <button type="button" disabled={loading} onClick={() => sendOtp()} className="text-terracotta hover:underline">
                Resend OTP
              </button>
            </div>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={submitReset} className="space-y-3">
            <p className="text-sm text-muted text-center">Enter your new password.</p>
            <input
              type="password"
              placeholder="New password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border rounded px-3 py-2"
              required
              minLength={6}
            />
            <input
              type="password"
              placeholder="Confirm new password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full border rounded px-3 py-2"
              required
              minLength={6}
            />
            <button disabled={loading} className="btn-primary w-full py-2 rounded">
              {loading ? "Resetting..." : "Reset password"}
            </button>
          </form>
        )}

        {step === "done" && (
          <p className="text-center text-sm text-green-700">
            {doneMessage || "Password reset successful. Please log in with your new password."}
            <br />
            Redirecting to login…
          </p>
        )}

        <div className="text-center">
          <Link to="/login" className="text-sm text-terracotta">Back to login</Link>
        </div>
      </div>
    </div>
  );
}
