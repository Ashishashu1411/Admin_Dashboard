import { useEffect, useState } from "react";
import { PieChart, Pie, Tooltip, Cell, ResponsiveContainer } from "recharts";
import toast from "react-hot-toast";
import AppShell from "../../components/layout/AppShell";
import DataTable from "../../components/ui/DataTable";
import StatCard from "../../components/ui/StatCard";
import api from "../../api/axios";

const COLORS = ["#0ea5e9", "#06b6d4", "#10b981", "#f59e0b"];

const VendorDashboard = () => {
  const [overview, setOverview] = useState({ technicians: [], taskSummary: [], subscription: null });
  const [invoices, setInvoices] = useState([]);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });

  const fetchData = async () => {
    const [overviewRes, invoicesRes] = await Promise.all([api.get("/vendor/overview"), api.get("/billing/invoices")]);
    setOverview(overviewRes.data);
    setInvoices(invoicesRes.data);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const addTechnician = async (e) => {
    e.preventDefault();
    await api.post("/vendor/technicians", form);
    toast.success("Technician added");
    setForm({ name: "", email: "", phone: "", password: "" });
    fetchData();
  };

  const totalRevenue = invoices.reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);

  return (
    <AppShell role="vendor">
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard title="Technicians" value={overview.technicians.length} />
        <StatCard title="Plan" value={(overview.subscription?.plan || "none").toUpperCase()} gradient="from-cyan-500 to-blue-500" />
        <StatCard title="Revenue (INR)" value={new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(totalRevenue)} gradient="from-emerald-500 to-lime-500" />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <form onSubmit={addTechnician} className="glass rounded-2xl p-4 shadow-glass">
          <h3 className="mb-3 font-semibold">Manage Technicians</h3>
          <input className="mb-2 w-full rounded-xl border p-2 dark:bg-slate-900/40" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="mb-2 w-full rounded-xl border p-2 dark:bg-slate-900/40" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input className="mb-2 w-full rounded-xl border p-2 dark:bg-slate-900/40" placeholder="Phone (10 digits)" pattern="[0-9]{10}" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          <input className="mb-3 w-full rounded-xl border p-2 dark:bg-slate-900/40" placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <button className="btn-ripple w-full rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 py-2 text-white transition-all-smooth">Add Technician</button>
        </form>

        <div className="glass rounded-2xl p-4 shadow-glass lg:col-span-2">
          <h3 className="mb-3 font-semibold">Technician Feedback Analytics</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={overview.taskSummary} dataKey="count" nameKey="_id" cx="50%" cy="50%" outerRadius={90}>
                  {overview.taskSummary.map((entry, index) => (
                    <Cell key={entry._id} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <DataTable
          columns={[
            { key: "name", label: "Name" },
            { key: "email", label: "Email" },
            { key: "rating", label: "Rating" }
          ]}
          data={overview.technicians}
        />
      </div>
    </AppShell>
  );
};

export default VendorDashboard;
