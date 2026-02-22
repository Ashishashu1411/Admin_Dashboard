 import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import AppShell from "../../components/layout/AppShell";
import DataTable from "../../components/ui/DataTable";
import StatCard from "../../components/ui/StatCard";
import LoadingSkeleton from "../../components/ui/LoadingSkeleton";
import api from "../../api/axios";

const ROLE_OPTIONS = ["student", "faculty", "caretaker", "warden", "technician", "vendor", "admin"];

const formatRoleLabel = (role) => {
  const value = String(role || "").toLowerCase();
  if (value === "caretaker") return "Care Taker";
  if (value === "user") return "Student";
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "-";
};

const formatLocationType = (value) => {
  const text = String(value || "").toLowerCase();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "-";
};

const formatINR = (value) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value || 0));

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({});
  const [inventoryAlerts, setInventoryAlerts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [users, setUsers] = useState([]);
  const [locationOptions, setLocationOptions] = useState([]);
  const [revenueForm, setRevenueForm] = useState({ invoiceId: "", amount: "" });
  const [roleForm, setRoleForm] = useState({ userId: "", role: "student" });
  const [locationForm, setLocationForm] = useState({ type: "hostel", name: "" });

  const paidRevenue = useMemo(
    () => invoices.filter((invoice) => String(invoice.status || "").toLowerCase() === "paid").reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0),
    [invoices]
  );

  const fetchData = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const [metricRes, lowStockRes, invoiceRes, techRes, usersRes, locationRes] = await Promise.all([
        api.get("/complaints/metrics/overview"),
        api.get("/inventory/alerts/low-stock"),
        api.get("/billing/invoices"),
        api.get("/auth/users?role=technician"),
        api.get("/auth/users"),
        api.get("/admin/location-options")
      ]);
      setMetrics(metricRes.data);
      setInventoryAlerts(lowStockRes.data);
      setInvoices(invoiceRes.data);
      setTechnicians(techRes.data);
      setUsers(usersRes.data);
      setLocationOptions(locationRes.data);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load admin data");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const id = setInterval(() => fetchData({ silent: true }), 15000);
    return () => clearInterval(id);
  }, []);

  const updateRevenue = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/billing/invoices/${revenueForm.invoiceId}/amount`, {
        amount: Number(revenueForm.amount)
      });
      toast.success("Revenue updated");
      setRevenueForm({ invoiceId: "", amount: "" });
      fetchData({ silent: true });
    } catch (error) {
      toast.error(error.response?.data?.message || "Revenue update failed");
    }
  };

  const updateUserRole = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/auth/users/${roleForm.userId}/role`, { role: roleForm.role });
      toast.success("User role updated");
      setRoleForm({ userId: "", role: "student" });
      fetchData({ silent: true });
    } catch (error) {
      toast.error(error.response?.data?.message || "Role update failed");
    }
  };

  const addLocationOption = async (e) => {
    e.preventDefault();
    try {
      await api.post("/admin/location-options", locationForm);
      toast.success("Option added");
      setLocationForm({ type: locationForm.type, name: "" });
      fetchData({ silent: true });
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to add option");
    }
  };

  const deleteLocationOption = async (id) => {
    try {
      await api.delete(`/admin/location-options/${id}`);
      toast.success("Option deleted");
      fetchData({ silent: true });
    } catch (error) {
      toast.error(error.response?.data?.message || "Delete failed");
    }
  };

  if (loading) {
    return (
      <AppShell role="admin">
        <LoadingSkeleton />
      </AppShell>
    );
  }

  return (
    <AppShell role="admin">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Complaints" value={metrics.totalComplaints || 0} />
        <StatCard title="Active Technicians" value={metrics.activeTechnicians || technicians.length} gradient="from-cyan-500 to-blue-500" />
        <StatCard title="Pending Complaints" value={metrics.pendingComplaints || 0} gradient="from-amber-500 to-orange-500" />
        <StatCard title="Revenue (INR)" value={formatINR(paidRevenue)} gradient="from-emerald-500 to-lime-500" />
      </div>

      <div className="mt-5">
        <div className="glass rounded-2xl p-4 shadow-glass">
          <h3 className="mb-3 font-semibold">Inventory Low Stock Alerts</h3>
          <div className="space-y-2">
            {inventoryAlerts.length ? (
              inventoryAlerts.map((item) => (
                <div key={item.id} className="rounded-xl bg-rose-100/70 p-3 text-sm dark:bg-rose-900/20">
                  {item.name}: {item.quantity} left
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No low stock alerts</p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <form onSubmit={updateRevenue} className="glass rounded-2xl p-4 shadow-glass">
          <h3 className="mb-3 font-semibold">Revenue Editor</h3>
          <select className="mb-2 w-full rounded-xl border p-2 dark:bg-slate-900/40" value={revenueForm.invoiceId} onChange={(e) => setRevenueForm({ ...revenueForm, invoiceId: e.target.value })} required>
            <option value="">Select Invoice</option>
            {invoices.map((invoice) => (
              <option key={invoice.id} value={invoice.id}>
                #{invoice.id} | {invoice.vendor_email} | {formatINR(invoice.amount)}
              </option>
            ))}
          </select>
          <input className="mb-3 w-full rounded-xl border p-2 dark:bg-slate-900/40" type="number" min="0" step="0.01" placeholder="New Amount" value={revenueForm.amount} onChange={(e) => setRevenueForm({ ...revenueForm, amount: e.target.value })} required />
          <button className="btn-ripple w-full rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 py-2 text-white transition-all-smooth">Update Revenue</button>
        </form>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <form onSubmit={updateUserRole} className="glass rounded-2xl p-4 shadow-glass">
          <h3 className="mb-3 font-semibold">Edit User Role</h3>
          <select className="mb-2 w-full rounded-xl border p-2 dark:bg-slate-900/40" value={roleForm.userId} onChange={(e) => setRoleForm({ ...roleForm, userId: e.target.value })} required>
            <option value="">Select User</option>
            {users.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name} ({entry.email}) - {formatRoleLabel(entry.role)}
              </option>
            ))}
          </select>
          <select className="mb-3 w-full rounded-xl border p-2 dark:bg-slate-900/40" value={roleForm.role} onChange={(e) => setRoleForm({ ...roleForm, role: e.target.value })}>
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>
                {formatRoleLabel(role)}
              </option>
            ))}
          </select>
          <button className="btn-ripple w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-2 text-white transition-all-smooth">Update Role</button>
        </form>

        <div className="glass rounded-2xl p-4 shadow-glass">
          <h3 className="mb-3 font-semibold">Campus Location Options</h3>
          <form onSubmit={addLocationOption} className="mb-3">
            <div className="mb-2 grid grid-cols-2 gap-2">
              <select className="rounded-xl border p-2 dark:bg-slate-900/40" value={locationForm.type} onChange={(e) => setLocationForm({ ...locationForm, type: e.target.value })}>
                <option value="hostel">Hostel</option>
                <option value="department">Department</option>
              </select>
              <input className="rounded-xl border p-2 dark:bg-slate-900/40" placeholder="Option Name" value={locationForm.name} onChange={(e) => setLocationForm({ ...locationForm, name: e.target.value })} required />
            </div>
            <button className="btn-ripple w-full rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 py-2 text-white transition-all-smooth">Add Option</button>
          </form>
          <div className="space-y-2">
            {locationOptions.map((option) => (
              <div key={option.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-2 text-sm dark:border-slate-700">
                <span>
                  {formatLocationType(option.type)} - {option.name}
                </span>
                <button onClick={() => deleteLocationOption(option.id)} className="rounded-lg bg-rose-500 px-2 py-1 text-xs text-white transition-all-smooth hover:bg-rose-600">
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5">
        <DataTable
          columns={[
            { key: "id", label: "Invoice" },
            { key: "vendor_email", label: "Vendor" },
            { key: "amount", label: "Amount", render: (value) => formatINR(value) },
            { key: "status", label: "Status" }
          ]}
          data={invoices}
          placeholder="Filter invoices"
        />
      </div>
    </AppShell>
  );
};

export default AdminDashboard;
