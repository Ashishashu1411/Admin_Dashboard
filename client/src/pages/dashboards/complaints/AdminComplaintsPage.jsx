import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AppShell from "../../../components/layout/AppShell";
import DataTable from "../../../components/ui/DataTable";
import api from "../../../api/axios";
import { resolveMediaSrc } from "../../../utils/media";

const formatTechnicianType = (value) => {
  const v = String(value || "general").toLowerCase();
  if (v === "it_support") return "IT Support";
  return v ? v.charAt(0).toUpperCase() + v.slice(1) : "-";
};

const AdminComplaintsPage = () => {
  const [loading, setLoading] = useState(true);
  const [complaints, setComplaints] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [assignForm, setAssignForm] = useState({ complaintId: "", technicianEmail: "" });
  const [previewMedia, setPreviewMedia] = useState(null);
  const [previewError, setPreviewError] = useState(false);

  const fetchData = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const [complaintRes, techRes] = await Promise.all([api.get("/complaints"), api.get("/auth/users?role=technician")]);
      setComplaints(complaintRes.data || []);
      setTechnicians(techRes.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load complaints");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const id = setInterval(() => fetchData({ silent: true }), 15000);
    return () => clearInterval(id);
  }, []);

  const assignTechnician = async (e) => {
    e.preventDefault();
    try {
      await api.post("/assignments", {
        complaintId: Number(assignForm.complaintId),
        technicianEmail: assignForm.technicianEmail
      });
      toast.success("Technician assigned");
      setAssignForm({ complaintId: "", technicianEmail: "" });
      fetchData({ silent: true });
    } catch (error) {
      toast.error(error.response?.data?.message || "Assignment failed");
    }
  };

  return (
    <AppShell role="admin">
      <div className="glass rounded-2xl p-4 shadow-glass">
        <h2 className="mb-1 text-xl font-semibold">Complaints</h2>
        <p className="mb-4 text-sm text-slate-500">Live tracking chain, status timeline, and assignment controls.</p>
        <DataTable
          columns={[
            { key: "id", label: "Complaint ID", render: (value) => `#${value}` },
            { key: "title", label: "Complaint" },
            { key: "location", label: "Location", render: (_v, row) => `${row.location_type || "-"}: ${row.location_name || "-"}` },
            { key: "status", label: "Status" },
            { key: "workflow_stage", label: "Workflow Stage" },
            { key: "priority", label: "Priority" },
            { key: "caretaker_decision_at", label: "Caretaker Time", render: (value) => (value ? new Date(value).toLocaleString() : "-") },
            { key: "warden_decision_at", label: "Warden Time", render: (value) => (value ? new Date(value).toLocaleString() : "-") },
            { key: "assigned_at", label: "Assigned Time", render: (value) => (value ? new Date(value).toLocaleString() : "-") },
            { key: "updated_at", label: "Last Update", render: (value) => (value ? new Date(value).toLocaleString() : "-") },
            {
              key: "media_type",
              label: "Initial",
              render: (_v, row) => {
                if (!row.media_url || row.media_type === "none") return "None";
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewError(false);
                      setPreviewMedia({ type: row.media_type, url: resolveMediaSrc(row.media_url), title: `${row.title} - Initial` });
                    }}
                    className="rounded-lg bg-cyan-500 px-2 py-1 text-xs text-white transition-all-smooth hover:bg-cyan-600"
                  >
                    View Initial
                  </button>
                );
              }
            },
            {
              key: "completion_proof_type",
              label: "Completed",
              render: (_v, row) => {
                if (!row.completion_proof_url || row.completion_proof_type === "none") return "Pending";
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewError(false);
                      setPreviewMedia({
                        type: row.completion_proof_type,
                        url: resolveMediaSrc(row.completion_proof_url),
                        title: `${row.title} - Completion`
                      });
                    }}
                    className="rounded-lg bg-emerald-500 px-2 py-1 text-xs text-white transition-all-smooth hover:bg-emerald-600"
                  >
                    View Completed
                  </button>
                );
              }
            },
            { key: "created_by_email", label: "Raised By" }
          ]}
          data={complaints}
          loading={loading}
          placeholder="Search complaints"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <form onSubmit={assignTechnician} className="glass rounded-2xl p-4 shadow-glass">
          <h3 className="mb-3 font-semibold">Assign Technician</h3>
          <select className="mb-2 w-full rounded-xl border p-2 dark:bg-slate-900/40" value={assignForm.complaintId} onChange={(e) => setAssignForm({ ...assignForm, complaintId: e.target.value })} required>
            <option value="">Select Complaint</option>
            {complaints
              .filter((complaint) => complaint.status !== "completed")
              .map((complaint) => (
                <option key={complaint.id} value={complaint.id}>
                  #{complaint.id} - {complaint.title}
                </option>
              ))}
          </select>
          <select className="mb-3 w-full rounded-xl border p-2 dark:bg-slate-900/40" value={assignForm.technicianEmail} onChange={(e) => setAssignForm({ ...assignForm, technicianEmail: e.target.value })} required>
            <option value="">Select Technician</option>
            {technicians.map((tech) => (
              <option key={tech.id} value={tech.email}>
                {tech.name} - {formatTechnicianType(tech.technician_type)} ({tech.email})
              </option>
            ))}
          </select>
          <button className="btn-ripple w-full rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 py-2 text-white transition-all-smooth">Assign</button>
        </form>
      </div>

      {previewMedia && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-4 shadow-2xl dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="font-semibold">{previewMedia.title || "Attachment Preview"}</h4>
              <button
                type="button"
                onClick={() => {
                  setPreviewMedia(null);
                  setPreviewError(false);
                }}
                className="rounded-lg bg-slate-200 px-3 py-1 text-sm transition-all-smooth hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                Close
              </button>
            </div>
            {!previewError ? (
              previewMedia.type === "video" ? (
                <video src={previewMedia.url} controls className="max-h-[70vh] w-full rounded-xl" onError={() => setPreviewError(true)} />
              ) : (
                <img src={previewMedia.url} alt="Complaint attachment" className="max-h-[70vh] w-full rounded-xl object-contain" onError={() => setPreviewError(true)} />
              )
            ) : (
              <p className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-700 dark:bg-rose-900/20 dark:text-rose-300">
                Attachment could not be loaded.
              </p>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
};

export default AdminComplaintsPage;
