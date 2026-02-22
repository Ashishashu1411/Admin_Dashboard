import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AppShell from "../../components/layout/AppShell";
import DataTable from "../../components/ui/DataTable";
import StatCard from "../../components/ui/StatCard";
import api from "../../api/axios";
import { resolveMediaSrc } from "../../utils/media";

const MAX_PROOF_CHARS = 60000;

const TechnicianDashboard = () => {
  const [assignments, setAssignments] = useState([]);
  const [proof, setProof] = useState({});
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState({});

  const compressImageToDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxWidth = 520;
          const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
          const width = Math.round(img.width * ratio);
          const height = Math.round(img.height * ratio);
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Unable to process image"));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);

          let quality = 0.72;
          let dataUrl = canvas.toDataURL("image/jpeg", quality);
          while (dataUrl.length > MAX_PROOF_CHARS && quality > 0.3) {
            quality -= 0.08;
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          }
          if (dataUrl.length > MAX_PROOF_CHARS) {
            reject(new Error("Image too large. Try a smaller photo."));
            return;
          }
          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error("Invalid image file"));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error("Unable to read file"));
      reader.readAsDataURL(file);
    });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [assignmentRes, feedbackRes] = await Promise.allSettled([api.get("/assignments"), api.get("/feedback")]);

      if (assignmentRes.status === "fulfilled") {
        setAssignments(assignmentRes.value.data || []);
      } else {
        toast.error(assignmentRes.reason?.response?.data?.message || "Unable to load assigned tasks");
      }

      if (feedbackRes.status === "fulfilled") {
        setFeedback(feedbackRes.value.data || []);
      } else {
        setFeedback([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onProofSelect = async (taskId, file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }
    try {
      setUploading((prev) => ({ ...prev, [taskId]: true }));
      const dataUrl = await compressImageToDataUrl(file);
      setProof((prev) => ({ ...prev, [taskId]: dataUrl }));
      toast.success("Photo uploaded. You can complete task now.");
    } catch (error) {
      toast.error(error.message || "Failed to upload photo");
    } finally {
      setUploading((prev) => ({ ...prev, [taskId]: false }));
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/assignments/${id}`, { status, serviceProof: proof[id] || "" });
      toast.success("Task updated");
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update task");
    }
  };

  const averageRating = feedback.length
    ? (feedback.reduce((acc, item) => acc + Number(item.rating || 0), 0) / feedback.length).toFixed(1)
    : "0.0";

  return (
    <AppShell role="technician">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Assigned Tasks" value={assignments.length} />
        <StatCard title="In Progress" value={assignments.filter((a) => a.status === "in_progress").length} gradient="from-cyan-500 to-blue-500" />
        <StatCard title="Completed" value={assignments.filter((a) => a.status === "completed").length} gradient="from-emerald-500 to-lime-500" />
        <StatCard title="Performance Rating" value={averageRating} gradient="from-amber-500 to-orange-500" />
      </div>

      <div className="mt-5 glass rounded-2xl p-4 shadow-glass">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="font-semibold">Assigned Work Queue</h3>
          <button onClick={fetchData} className="rounded-xl bg-slate-200 px-3 py-1 text-xs font-medium transition-all-smooth hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700">
            Refresh
          </button>
        </div>
        {loading ? (
          <p className="text-sm text-slate-500">Loading tasks...</p>
        ) : assignments.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
            No assigned tasks found for your account.
          </p>
        ) : (
          <div className="space-y-3">
            {assignments.map((task) => {
              const hasExistingProof = Boolean(task.service_proof);
              const hasNewProof = Boolean(proof[task.id]);
              const canComplete = hasExistingProof || hasNewProof;
              const previewSrc = proof[task.id] ? resolveMediaSrc(proof[task.id]) : resolveMediaSrc(task.service_proof);

              return (
                <div key={task.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">#{task.complaint_id} - {task.title || "Complaint"}</p>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs dark:bg-slate-800">
                      {String(task.status || "").replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    Priority: {task.priority || "-"} | Location: {task.location_type || "-"}: {task.location_name || "-"} | Chain: {task.workflow_stage || "-"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Caretaker Time: {task.caretaker_decision_at ? new Date(task.caretaker_decision_at).toLocaleString() : "-"} | Warden Time: {task.warden_decision_at ? new Date(task.warden_decision_at).toLocaleString() : "-"} | Assigned Time: {task.assigned_at ? new Date(task.assigned_at).toLocaleString() : "-"}
                  </p>
                  {task.warden_instruction && <p className="mt-1 text-xs text-indigo-400">Warden instruction: {task.warden_instruction}</p>}
                  {task.description && (
                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{task.description}</p>
                  )}

                  <div className="mt-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                    <p className="text-sm font-medium">Service Proof Photo</p>
                    <input
                      type="file"
                      accept="image/*"
                      className="mt-2 w-full rounded-xl border p-2 text-sm dark:bg-slate-900/40"
                      onChange={(e) => onProofSelect(task.id, e.target.files?.[0])}
                    />
                    {uploading[task.id] && <p className="mt-2 text-xs text-slate-500">Uploading photo...</p>}
                    {previewSrc && (
                      <img
                        src={previewSrc}
                        alt="Service proof"
                        className="mt-3 h-40 w-full rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      onClick={() => updateStatus(task.id, "in_progress")}
                      className="btn-ripple rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-medium text-white transition-all-smooth"
                    >
                      Start Work
                    </button>
                    {canComplete ? (
                      <button
                        onClick={() => updateStatus(task.id, "completed")}
                        className="btn-ripple rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-medium text-white transition-all-smooth"
                      >
                        Complete Task
                      </button>
                    ) : (
                      <button
                        disabled
                        className="cursor-not-allowed rounded-lg bg-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      >
                        Upload photo to enable complete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-5">
        <DataTable
          columns={[
            { key: "rating", label: "Rating" },
            { key: "comment", label: "Comment" },
            { key: "created_at", label: "Date", render: (v) => new Date(v).toLocaleDateString() }
          ]}
          data={feedback}
          placeholder="Search feedback"
        />
      </div>
    </AppShell>
  );
};

export default TechnicianDashboard;
