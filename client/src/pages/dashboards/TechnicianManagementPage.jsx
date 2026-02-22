import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AppShell from "../../components/layout/AppShell";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";

const formatTechnicianType = (value) => {
  const v = String(value || "general").toLowerCase();
  if (v === "it_support") return "IT Support";
  return v.charAt(0).toUpperCase() + v.slice(1);
};

const TechnicianManagementPage = () => {
  const { user } = useAuth();
  const role = String(user?.role || "").toLowerCase();
  const [loading, setLoading] = useState(true);
  const [technicians, setTechnicians] = useState([]);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    phone: "",
    technicianType: "general",
    rating: "0"
  });
  const [editById, setEditById] = useState({});

  const fetchTechnicians = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/auth/users?role=technician");
      setTechnicians(data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load technicians");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTechnicians();
  }, []);

  const createTechnician = async (e) => {
    e.preventDefault();
    try {
      await api.post("/auth/technicians", {
        ...createForm,
        rating: Number(createForm.rating)
      });
      toast.success("Technician added (default password: Password123!)");
      setCreateForm({ name: "", email: "", phone: "", technicianType: "general", rating: "0" });
      fetchTechnicians();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to add technician");
    }
  };

  const startEdit = (item) => {
    setEditById((prev) => ({
      ...prev,
      [item.id]: {
        name: item.name || "",
        email: item.email || "",
        phone: item.phone || "",
        technicianType: item.technician_type || "general",
        rating: String(item.rating || "0"),
        password: ""
      }
    }));
  };

  const saveEdit = async (id) => {
    const payload = editById[id];
    if (!payload) return;
    try {
      await api.patch(`/auth/technicians/${id}`, {
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        technicianType: payload.technicianType,
        rating: Number(payload.rating),
        password: payload.password || undefined
      });
      toast.success("Technician updated");
      setEditById((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      fetchTechnicians();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update technician");
    }
  };

  const removeTechnician = async (id) => {
    try {
      await api.delete(`/auth/technicians/${id}`);
      toast.success("Technician removed");
      fetchTechnicians();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to remove technician");
    }
  };

  return (
    <AppShell role={role}>
      <div className="glass rounded-2xl p-4 shadow-glass">
        <h3 className="mb-3 font-semibold">Add Technician</h3>
        <form onSubmit={createTechnician} className="grid gap-2 md:grid-cols-5">
          <input className="rounded-xl border p-2 dark:bg-slate-900/40" placeholder="Name" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} required />
          <input className="rounded-xl border p-2 dark:bg-slate-900/40" placeholder="Email" type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} required />
          <input className="rounded-xl border p-2 dark:bg-slate-900/40" placeholder="Phone" pattern="[0-9]{10}" maxLength={10} value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} required />
          <select className="rounded-xl border p-2 dark:bg-slate-900/40" value={createForm.technicianType} onChange={(e) => setCreateForm({ ...createForm, technicianType: e.target.value })}>
            <option value="general">General</option>
            <option value="plumber">Plumber</option>
            <option value="carpenter">Carpenter</option>
            <option value="electrician">Electrician</option>
            <option value="it_support">IT Support Team</option>
          </select>
          <div className="flex gap-2">
            <input className="w-20 rounded-xl border p-2 dark:bg-slate-900/40" placeholder="0-5" type="number" min="0" max="5" step="0.1" value={createForm.rating} onChange={(e) => setCreateForm({ ...createForm, rating: e.target.value })} />
            <button className="btn-ripple flex-1 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-3 py-2 text-white transition-all-smooth">Add</button>
          </div>
        </form>
      </div>

      <div className="mt-5 glass rounded-2xl p-4 shadow-glass">
        <h3 className="mb-3 font-semibold">Technician List & Ratings</h3>
        {loading ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : technicians.length === 0 ? (
          <p className="text-sm text-slate-500">No technicians found.</p>
        ) : (
          <div className="space-y-3">
            {technicians.map((tech) => {
              const edit = editById[tech.id];
              return (
                <div key={tech.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  {!edit ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">{tech.name}</p>
                        <p className="text-sm text-slate-500">{tech.email} | {tech.phone}</p>
                        <p className="text-sm">Type: <span className="font-semibold">{formatTechnicianType(tech.technician_type)}</span></p>
                        <p className="text-sm">Rating: <span className="font-semibold">{tech.rating || "0.0"}</span></p>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => startEdit(tech)} className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs text-white transition-all-smooth hover:bg-cyan-600">Edit</button>
                        <button onClick={() => removeTechnician(tech.id)} className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs text-white transition-all-smooth hover:bg-rose-600">Remove</button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid gap-2 md:grid-cols-7">
                      <input className="rounded-xl border p-2 dark:bg-slate-900/40" value={edit.name} onChange={(e) => setEditById((prev) => ({ ...prev, [tech.id]: { ...prev[tech.id], name: e.target.value } }))} />
                      <input className="rounded-xl border p-2 dark:bg-slate-900/40" value={edit.email} onChange={(e) => setEditById((prev) => ({ ...prev, [tech.id]: { ...prev[tech.id], email: e.target.value } }))} />
                      <input className="rounded-xl border p-2 dark:bg-slate-900/40" value={edit.phone} onChange={(e) => setEditById((prev) => ({ ...prev, [tech.id]: { ...prev[tech.id], phone: e.target.value } }))} />
                      <select className="rounded-xl border p-2 dark:bg-slate-900/40" value={edit.technicianType} onChange={(e) => setEditById((prev) => ({ ...prev, [tech.id]: { ...prev[tech.id], technicianType: e.target.value } }))}>
                        <option value="general">General</option>
                        <option value="plumber">Plumber</option>
                        <option value="carpenter">Carpenter</option>
                        <option value="electrician">Electrician</option>
                        <option value="it_support">IT Support Team</option>
                      </select>
                      <input className="rounded-xl border p-2 dark:bg-slate-900/40" type="number" min="0" max="5" step="0.1" value={edit.rating} onChange={(e) => setEditById((prev) => ({ ...prev, [tech.id]: { ...prev[tech.id], rating: e.target.value } }))} />
                      <input className="rounded-xl border p-2 dark:bg-slate-900/40" type="password" placeholder="New Password (optional)" value={edit.password} onChange={(e) => setEditById((prev) => ({ ...prev, [tech.id]: { ...prev[tech.id], password: e.target.value } }))} />
                      <div className="flex gap-2">
                        <button onClick={() => saveEdit(tech.id)} className="btn-ripple flex-1 rounded-lg bg-emerald-500 px-2 py-2 text-xs text-white transition-all-smooth">Save</button>
                        <button onClick={() => setEditById((prev) => { const next = { ...prev }; delete next[tech.id]; return next; })} className="flex-1 rounded-lg bg-slate-500 px-2 py-2 text-xs text-white transition-all-smooth hover:bg-slate-600">Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
};

export default TechnicianManagementPage;
