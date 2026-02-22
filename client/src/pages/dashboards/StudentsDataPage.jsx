import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AppShell from "../../components/layout/AppShell";
import api from "../../api/axios";

const StudentsDataPage = () => {
  const [masterData, setMasterData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ rollNumber: "", name: "", email: "", phone: "" });

  const fetchAll = async () => {
    try {
      setLoading(true);
      const masterRes = await api.get("/admin/students-data");
      setMasterData(masterRes.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load students data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const addStudentMaster = async (e) => {
    e.preventDefault();
    try {
      await api.post("/admin/students-data", form);
      toast.success("Student master data added");
      setForm({ rollNumber: "", name: "", email: "", phone: "" });
      fetchAll();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to add student data");
    }
  };

  const removeMaster = async (rollNumber) => {
    try {
      await api.delete(`/admin/students-data/${encodeURIComponent(rollNumber)}`);
      toast.success("Master data removed");
      fetchAll();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to remove master data");
    }
  };

  const editMaster = async (item) => {
    const name = window.prompt("Student Name", item.name || "");
    if (name === null) return;
    const email = window.prompt("Student Email", item.email || "");
    if (email === null) return;
    const phone = window.prompt("Student Phone", item.phone || "");
    if (phone === null) return;
    try {
      await api.patch(`/admin/students-data/${encodeURIComponent(item.rollNumber)}`, {
        rollNumber: item.rollNumber,
        name,
        email,
        phone
      });
      toast.success("Student master data updated");
      fetchAll();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update student data");
    }
  };

  return (
    <AppShell role="admin">
      <div className="glass rounded-2xl p-4 shadow-glass">
        <h3 className="mb-3 font-semibold">Students Master Data</h3>
        <form onSubmit={addStudentMaster} className="grid gap-2 md:grid-cols-5">
          <input className="rounded-xl border p-2 dark:bg-slate-900/40" placeholder="Roll Number" value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} required />
          <input className="rounded-xl border p-2 dark:bg-slate-900/40" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="rounded-xl border p-2 dark:bg-slate-900/40" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input className="rounded-xl border p-2 dark:bg-slate-900/40" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <button className="btn-ripple rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-3 py-2 text-white transition-all-smooth">Add</button>
        </form>
      </div>

      <div className="mt-5 glass rounded-2xl p-4 shadow-glass">
        <h3 className="mb-3 font-semibold">Master Student Records</h3>
        {loading ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : (
          <div className="space-y-2">
            {masterData.map((item) => (
              <div key={item.rollNumber} className="flex items-center justify-between rounded-xl border border-slate-200 p-2 text-sm dark:border-slate-700">
                <span>{item.rollNumber} | {item.name} | {item.email} | {item.phone || "-"}</span>
                <div className="flex gap-2">
                  <button onClick={() => editMaster(item)} className="rounded-lg bg-cyan-500 px-2 py-1 text-xs text-white transition-all-smooth hover:bg-cyan-600">Edit</button>
                  <button onClick={() => removeMaster(item.rollNumber)} className="rounded-lg bg-rose-500 px-2 py-1 text-xs text-white transition-all-smooth hover:bg-rose-600">Remove</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
};

export default StudentsDataPage;
