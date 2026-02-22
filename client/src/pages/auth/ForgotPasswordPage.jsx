import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, KeyRound, Moon, ShieldCheck, Sun } from "lucide-react";
import api from "../../api/axios";
import { useTheme } from "../../context/ThemeContext";

const ForgotPasswordPage = () => {
  const { mode, toggleMode } = useTheme();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    email: "",
    phone: "",
    otp: "",
    newPassword: ""
  });

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      const { data } = await api.post("/auth/forgot-password/request-otp", {
        email: form.email,
        phone: form.phone
      });
      setForm((prev) => ({ ...prev, otp: data?.otpPreview || prev.otp }));
      toast.success("OTP sent successfully");
      setStep(2);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to request OTP");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      await api.post("/auth/forgot-password/verify-otp", {
        email: form.email,
        phone: form.phone,
        otp: form.otp
      });
      toast.success("OTP verified");
      setStep(3);
    } catch (error) {
      toast.error(error.response?.data?.message || "OTP verification failed");
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      await api.post("/auth/forgot-password/reset", {
        email: form.email,
        phone: form.phone,
        otp: form.otp,
        newPassword: form.newPassword
      });
      toast.success("Password reset successful. Please login.");
      navigate("/login");
    } catch (error) {
      toast.error(error.response?.data?.message || "Password reset failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8">
      <button
        onClick={toggleMode}
        className={`absolute right-4 top-4 z-20 inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition hover:scale-105 ${
          mode === "light"
            ? "border border-slate-200 bg-white/90 text-slate-800 shadow-md"
            : "glass text-slate-100"
        }`}
      >
        {mode === "light" ? <Moon size={16} /> : <Sun size={16} />}
        {mode === "light" ? "Dark" : "Light"}
      </button>

      <div className={`pointer-events-none absolute -left-28 top-10 h-80 w-80 rounded-full blur-3xl ${mode === "light" ? "bg-sky-400/35" : "bg-cyan-400/25"}`} />
      <div className={`pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full blur-3xl ${mode === "light" ? "bg-emerald-300/30" : "bg-emerald-400/20"}`} />

      <div
        className={`w-full max-w-xl rounded-3xl p-6 shadow-glass sm:p-8 ${
          mode === "light"
            ? "border border-slate-200/90 bg-white/90"
            : "glass border border-white/30"
        }`}
      >
        <div className="mb-5 flex items-center justify-between">
          <p className="inline-flex items-center gap-2 rounded-full bg-cyan-100 px-3 py-1 text-xs font-semibold text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-200">
            <KeyRound size={14} /> Forgot Password
          </p>
          <span className="text-sm text-slate-500 dark:text-slate-400">Step {step}/3</span>
        </div>

        <h2 className="text-3xl font-bold">Reset your password</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Verify your identity with OTP and set a new password.
        </p>

        <div className="mt-5 flex gap-2">
          {[1, 2, 3].map((value) => (
            <div
              key={value}
              className={`h-2 flex-1 rounded-full ${
                value <= step ? "bg-gradient-to-r from-cyan-500 to-emerald-500" : "bg-slate-200 dark:bg-slate-700"
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <form onSubmit={handleRequestOtp} className="mt-6">
            <input
              className="mb-3 w-full rounded-xl border border-slate-300 bg-white p-3 text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-100"
              placeholder="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <input
              className="mb-4 w-full rounded-xl border border-slate-300 bg-white p-3 text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-100"
              placeholder="Phone (10 digits)"
              pattern="[0-9]{10}"
              maxLength={10}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
            <button disabled={busy} className="btn-ripple w-full rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 py-3 font-semibold text-white transition-all-smooth disabled:opacity-70">
              {busy ? "Sending OTP..." : "Send OTP"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="mt-6">
            <p className="mb-3 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
              <ShieldCheck size={16} /> OTP sent to {form.email} and {form.phone}
            </p>
            <input
              className="mb-4 w-full rounded-xl border border-slate-300 bg-white p-3 text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-100"
              placeholder="Enter OTP"
              value={form.otp}
              onChange={(e) => setForm({ ...form, otp: e.target.value })}
              required
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full rounded-xl border border-slate-300 bg-white py-3 font-semibold text-slate-800 transition-all-smooth hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                Back
              </button>
              <button disabled={busy} className="btn-ripple w-full rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 py-3 font-semibold text-white transition-all-smooth disabled:opacity-70">
                {busy ? "Verifying..." : "Verify OTP"}
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleResetPassword} className="mt-6">
            <input
              className="mb-4 w-full rounded-xl border border-slate-300 bg-white p-3 text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-100"
              placeholder="New Password"
              type="password"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              required
            />
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
              Password must be at least 8 characters and include uppercase, lowercase, and a number.
            </p>
            <button disabled={busy} className="btn-ripple w-full rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 py-3 font-semibold text-white transition-all-smooth disabled:opacity-70">
              {busy ? "Resetting..." : "Reset Password"}
            </button>
          </form>
        )}

        <div className="mt-6 text-sm">
          <Link to="/login" className="inline-flex items-center gap-2 font-medium text-cyan-600 hover:text-emerald-500">
            <ArrowLeft size={14} /> Back to login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
