import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

const RegisterPage = () => {
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", role: "student" });
  const { register } = useAuth();
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      const currentUser = await register(form);
      toast.success("Account created");
      navigate(`/${currentUser.role === "user" ? "student" : currentUser.role}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center p-4">
      <form onSubmit={onSubmit} className="glass spark-card w-full max-w-md rounded-3xl p-7 shadow-glass">
        <p className="mb-2 inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200">Create your GBU profile</p>
        <h2 className="text-2xl font-bold">Create account</h2>
        <p className="mb-5 text-sm text-slate-500 dark:text-slate-400">Select your role and continue</p>
        <input className="mb-3 w-full rounded-xl border border-slate-200 bg-white/70 p-3 dark:border-slate-700 dark:bg-slate-900/40" placeholder="Full Name" onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className="mb-3 w-full rounded-xl border border-slate-200 bg-white/70 p-3 dark:border-slate-700 dark:bg-slate-900/40" placeholder="Email" type="email" onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input className="mb-3 w-full rounded-xl border border-slate-200 bg-white/70 p-3 dark:border-slate-700 dark:bg-slate-900/40" placeholder="Phone (10 digits)" pattern="[0-9]{10}" maxLength={10} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
        <input className="mb-3 w-full rounded-xl border border-slate-200 bg-white/70 p-3 dark:border-slate-700 dark:bg-slate-900/40" placeholder="Password" type="password" onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <select className="mb-4 w-full rounded-xl border border-slate-200 bg-white/70 p-3 dark:border-slate-700 dark:bg-slate-900/40" onChange={(e) => setForm({ ...form, role: e.target.value })} value={form.role}>
          <option value="student">Student</option>
          <option value="faculty">Faculty</option>
          <option value="caretaker">Care Taker</option>
          <option value="warden">Warden</option>
          <option value="admin">Admin</option>
          <option value="vendor">Vendor</option>
          <option value="technician">Technician</option>
        </select>
        <button className="btn-ripple w-full rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 py-3 font-semibold text-white transition-all-smooth">Register</button>
        <p className="mt-3 text-sm">
          Have an account? <Link className="text-sky-500" to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
};

export default RegisterPage;
