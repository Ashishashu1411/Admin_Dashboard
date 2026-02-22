import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { ArrowRight, Moon, ShieldCheck, Sparkles, Sun } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

const LoginPage = () => {
  const [form, setForm] = useState({ email: "", password: "" });
  const { login } = useAuth();
  const { mode, toggleMode } = useTheme();
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      const currentUser = await login(form);
      toast.success("Logged in successfully");
      navigate(`/${currentUser.role === "user" ? "student" : currentUser.role}`);
    } catch (error) {
      const serverMessage = error.response?.data?.message;
      if (serverMessage) {
        toast.error(serverMessage);
        return;
      }
      toast.error("Unable to reach server. Start backend/MySQL and try again.");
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
        className={`pointer-events-none absolute inset-0 [background-size:32px_32px] ${
          mode === "light"
            ? "opacity-70 [background:linear-gradient(rgba(15,23,42,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.06)_1px,transparent_1px)]"
            : "opacity-30 [background:linear-gradient(rgba(255,255,255,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.07)_1px,transparent_1px)]"
        }`}
      />

      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className={`relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] shadow-glass lg:grid-cols-2 ${
          mode === "light"
            ? "border border-slate-200/90 bg-white/85 backdrop-blur-xl"
            : "glass border border-white/30"
        }`}
      >
        <section className="relative hidden overflow-hidden p-8 lg:block">
          <div
            className={`absolute inset-0 ${
              mode === "light"
                ? "bg-gradient-to-br from-sky-100 via-cyan-50 to-emerald-100"
                : "bg-gradient-to-br from-cyan-500/30 via-sky-500/10 to-emerald-500/30"
            }`}
          />
          <div className={`absolute -right-24 top-12 h-44 w-44 rounded-full ${mode === "light" ? "border border-sky-300/40 bg-sky-200/20" : "border border-cyan-200/30"}`} />
          <div className={`absolute bottom-14 left-8 h-28 w-28 rounded-full ${mode === "light" ? "border border-emerald-300/40 bg-emerald-200/20" : "border border-emerald-200/30"}`} />
          <div className="relative">
            <p
              className={`mb-5 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                mode === "light" ? "bg-sky-200/70 text-sky-900" : "bg-white/20 text-cyan-100"
              }`}
            >
              <Sparkles size={14} /> GBU Smart Campus Support
            </p>
            <h1 className={`max-w-sm text-4xl font-bold leading-tight ${mode === "light" ? "text-slate-900" : "text-white"}`}>
              Resolve campus issues faster with one unified desk.
            </h1>
            <p className={`mt-4 max-w-sm ${mode === "light" ? "text-slate-700" : "text-cyan-100/90"}`}>
              Complaint tracking, technician assignment, and feedback in one clean workflow.
            </p>
            <div className={`mt-8 space-y-3 ${mode === "light" ? "text-slate-700" : "text-cyan-50"}`}>
              <p className="flex items-center gap-2 text-sm">
                <ShieldCheck size={16} className={mode === "light" ? "text-emerald-600" : "text-emerald-300"} /> Role-based secure access
              </p>
              <p className="flex items-center gap-2 text-sm">
                <ShieldCheck size={16} className={mode === "light" ? "text-emerald-600" : "text-emerald-300"} /> Real-time request updates
              </p>
              <p className="flex items-center gap-2 text-sm">
                <ShieldCheck size={16} className={mode === "light" ? "text-emerald-600" : "text-emerald-300"} /> Campus-wide maintenance insights
              </p>
            </div>
          </div>
        </section>

        <section className={`p-6 sm:p-8 lg:p-10 ${mode === "light" ? "bg-white/75" : ""}`}>
          <form onSubmit={onSubmit} className="spark-card">
            <p className="mb-2 inline-flex rounded-full bg-cyan-100 px-3 py-1 text-xs font-semibold text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-200">
              GBU Service Desk
            </p>
            <h2 className="text-3xl font-bold">Welcome back</h2>
            <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">Sign in to manage campus service requests.</p>

            <input
              className="mb-3 w-full rounded-xl border border-slate-300 bg-white p-3 text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-100"
              placeholder="Email"
              type="email"
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <input
              className="mb-4 w-full rounded-xl border border-slate-300 bg-white p-3 text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-100"
              placeholder="Password"
              type="password"
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            <div className="mb-4 text-right text-sm">
              <Link className="font-medium text-cyan-600 hover:text-emerald-500" to="/forgot-password">
                Forgot password?
              </Link>
            </div>
            <button className="btn-ripple group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 py-3 font-semibold text-white transition-all-smooth hover:brightness-110">
              Login <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </button>
            <p className="mt-4 text-sm">
              New user? <Link className="font-medium text-cyan-500 hover:text-emerald-500" to="/register">Create account</Link>
            </p>
          </form>
        </section>
      </motion.div>
    </div>
  );
};

export default LoginPage;
