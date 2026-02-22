import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AppShell from "../../components/layout/AppShell";
import DataTable from "../../components/ui/DataTable";
import StatCard from "../../components/ui/StatCard";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";
import { resolveMediaSrc } from "../../utils/media";

const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;

const UserDashboard = () => {
  const { user } = useAuth();
  const role = String(user?.role || "").toLowerCase();
  const isCaretaker = role === "caretaker";
  const isWarden = role === "warden";
  const isRequester = ["student", "faculty", "user"].includes(role);
  const [complaints, setComplaints] = useState([]);
  const [locationOptions, setLocationOptions] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [selectedTechByComplaint, setSelectedTechByComplaint] = useState({});
  const [instructionByComplaint, setInstructionByComplaint] = useState({});
  const [completionUploadByComplaint, setCompletionUploadByComplaint] = useState({});
  const [completionUploading, setCompletionUploading] = useState({});
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [trackId, setTrackId] = useState("");
  const [trackedComplaint, setTrackedComplaint] = useState(null);
  const [previewMedia, setPreviewMedia] = useState(null);
  const [previewError, setPreviewError] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "general",
    priority: "medium",
    locationType: "hostel",
    locationName: "",
    mediaType: "none",
    mediaUrl: ""
  });
  const [feedback, setFeedback] = useState({ complaintId: "", technicianEmail: "", technicianName: "", rating: 5, comment: "" });

  const fileToDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Unable to read file"));
      reader.readAsDataURL(file);
    });

  const getFilePayload = async (file) => {
    if (!file) {
      throw new Error("Please select file");
    }
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      throw new Error("Only image or video files are allowed");
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error("File too large. Maximum size is 6 MB.");
    }

    if (file.type.startsWith("image/")) {
      return { type: "image", url: await compressImageToDataUrl(file) };
    }
    return { type: "video", url: await fileToDataUrl(file) };
  };

  const compressImageToDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxWidth = 900;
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
          let quality = 0.76;
          let dataUrl = canvas.toDataURL("image/jpeg", quality);
          while (dataUrl.length > 7_500_000 && quality > 0.35) {
            quality -= 0.08;
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          }
          if (dataUrl.length > 7_500_000) {
            reject(new Error("Image is too large after compression"));
            return;
          }
          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error("Invalid image file"));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error("Unable to read image file"));
      reader.readAsDataURL(file);
    });

  const hostels = locationOptions.filter((option) => option.type === "hostel");
  const departments = locationOptions.filter((option) => option.type === "department");
  const activeNames = form.locationType === "department" ? departments : hostels;
  const stageLabel = (stage) =>
    ({
      caretaker_review: "Caretaker Review",
      warden_review: "Warden Review",
      caretaker_assignment: "Caretaker Assignment",
      technician_assigned: "Technician Assigned",
      in_progress: "In Progress",
      completed: "Completed"
    }[String(stage || "").toLowerCase()] || stage || "-");
  const formatTechnicianType = (value) => {
    const v = String(value || "general").toLowerCase();
    if (v === "it_support") return "IT Support";
    return v ? v.charAt(0).toUpperCase() + v.slice(1) : "-";
  };
  const fmt = (value) => (value ? new Date(value).toLocaleString() : "-");

  const fetchComplaints = async () => {
    const baseCalls = [api.get("/complaints"), api.get("/complaints/location-options")];
    if (isCaretaker || isWarden) {
      baseCalls.push(api.get("/auth/users?role=technician"));
    }
    const results = await Promise.all(baseCalls);
    const complaintsRes = results[0];
    const optionsRes = results[1];
    const techRes = results[2];
    setComplaints(complaintsRes.data || []);
    setLocationOptions(optionsRes.data || []);
    if (techRes) {
      setTechnicians(techRes.data || []);
    }

    if (!form.locationName) {
      const firstHostel = optionsRes.data.find((option) => option.type === "hostel")?.name || "";
      setForm((prev) => ({ ...prev, locationName: firstHostel }));
    }
  };

  useEffect(() => {
    fetchComplaints();
    const id = setInterval(fetchComplaints, 10000);
    return () => clearInterval(id);
  }, [isCaretaker, isWarden]);

  const onMediaSelected = async (file) => {
    if (!file) {
      setForm((prev) => ({ ...prev, mediaType: "none", mediaUrl: "" }));
      return;
    }

    try {
      setUploadingMedia(true);
      const { type: mediaType, url: mediaUrl } = await getFilePayload(file);
      setForm((prev) => ({ ...prev, mediaType, mediaUrl }));
      toast.success(`${mediaType === "image" ? "Image" : "Video"} attached`);
    } catch (error) {
      toast.error(error.message || "Failed to attach media");
    } finally {
      setUploadingMedia(false);
    }
  };

  const submitComplaint = async (e) => {
    e.preventDefault();
    await api.post("/complaints", form);
    toast.success("Service request raised");
    setForm((prev) => ({ ...prev, title: "", description: "", mediaType: "none", mediaUrl: "" }));
    fetchComplaints();
  };

  const submitFeedback = async (e) => {
    e.preventDefault();
    if (!feedback.technicianEmail) {
      toast.error("Technician is not assigned for this complaint yet");
      return;
    }
    await api.post("/feedback", { ...feedback, rating: Number(feedback.rating), complaintId: Number(feedback.complaintId) });
    toast.success("Feedback submitted");
    setFeedback({ complaintId: "", technicianEmail: "", technicianName: "", rating: 5, comment: "" });
  };

  const caretakerAssignTechnician = async (complaintId) => {
    const technicianEmail = selectedTechByComplaint[complaintId] || "";
    if (!technicianEmail) {
      toast.error("Select technician first");
      return;
    }
    await api.patch(`/complaints/${complaintId}/workflow`, { action: "assign_technician", technicianEmail });
    toast.success("Technician assigned by caretaker");
    fetchComplaints();
  };

  const caretakerForwardToWarden = async (complaintId) => {
    await api.patch(`/complaints/${complaintId}/workflow`, { action: "forward_to_warden" });
    toast.success("Complaint forwarded to warden");
    fetchComplaints();
  };

  const wardenApproveAndReturn = async (complaintId) => {
    const instruction = instructionByComplaint[complaintId] || "";
    await api.patch(`/complaints/${complaintId}/workflow`, { action: "approve_and_return", instruction });
    toast.success("Approved and returned to caretaker");
    fetchComplaints();
  };

  const caretakerUploadCompletionProof = async (complaintId) => {
    const file = completionUploadByComplaint[complaintId];
    if (!file) {
      toast.error("Please select completion image/video first");
      return;
    }
    try {
      setCompletionUploading((prev) => ({ ...prev, [complaintId]: true }));
      const payload = await getFilePayload(file);
      await api.patch(`/complaints/${complaintId}/workflow`, {
        action: "upload_completion_proof",
        completionProofType: payload.type,
        completionProofUrl: payload.url
      });
      toast.success("Completion proof uploaded by caretaker");
      setCompletionUploadByComplaint((prev) => ({ ...prev, [complaintId]: null }));
      fetchComplaints();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Unable to upload completion proof");
    } finally {
      setCompletionUploading((prev) => ({ ...prev, [complaintId]: false }));
    }
  };

  const trackComplaint = (e) => {
    e.preventDefault();
    const id = Number(trackId);
    if (!Number.isInteger(id) || id <= 0) {
      toast.error("Enter a valid complaint ID");
      return;
    }
    const match = complaints.find((entry) => Number(entry.id) === id);
    if (!match) {
      setTrackedComplaint(null);
      toast.error("Complaint not found for your account");
      return;
    }
    setTrackedComplaint(match);
    toast.success("Complaint found");
  };

  return (
    <AppShell role={user?.role || "student"}>
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard title="Total Requests" value={complaints.length} />
        <StatCard title="In Progress" value={complaints.filter((c) => c.status === "in_progress").length} gradient="from-cyan-500 to-blue-500" />
        <StatCard title="Completed" value={complaints.filter((c) => c.status === "completed").length} gradient="from-emerald-500 to-lime-500" />
      </div>
      {isRequester && (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <form onSubmit={submitComplaint} className="glass rounded-2xl p-4 shadow-glass">
          <h3 className="mb-3 font-semibold">Raise New Service Request</h3>
          <input className="mb-2 w-full rounded-xl border p-2 dark:bg-slate-900/40" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title" required />
          <textarea className="mb-2 w-full rounded-xl border p-2 dark:bg-slate-900/40" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" required />
          <div className="mb-2 grid grid-cols-2 gap-2">
            <select className="rounded-xl border p-2 dark:bg-slate-900/40" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="general">General</option>
              <option value="electrical">Electrical</option>
              <option value="plumbing">Plumbing</option>
              <option value="network">Network</option>
              <option value="carpenter">Carpenter</option>
            </select>
            <select className="rounded-xl border p-2 dark:bg-slate-900/40" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div className="mb-2 grid grid-cols-2 gap-2">
            <select
              className="rounded-xl border p-2 dark:bg-slate-900/40"
              value={form.locationType}
              onChange={(e) => {
                const locationType = e.target.value;
                const nextNames = locationType === "department" ? departments : hostels;
                setForm({ ...form, locationType, locationName: nextNames[0]?.name || "" });
              }}
            >
              <option value="hostel">Hostel</option>
              <option value="department">Department</option>
            </select>
            <select
              className="rounded-xl border p-2 dark:bg-slate-900/40"
              value={form.locationName}
              onChange={(e) => setForm({ ...form, locationName: e.target.value })}
            >
              {activeNames.map((option) => (
                <option key={option.id} value={option.name}>
                  {option.name}
                </option>
              ))}
            </select>
          </div>
          <div className="mb-3 rounded-xl border border-dashed border-slate-300 p-3 dark:border-slate-700">
            <p className="mb-2 text-sm font-medium">Attach Photo/Video (Optional)</p>
            <input
              type="file"
              accept="image/*,video/*"
              className="w-full rounded-xl border p-2 text-sm dark:bg-slate-900/40"
              onChange={(e) => onMediaSelected(e.target.files?.[0])}
            />
            {uploadingMedia && <p className="mt-2 text-xs text-slate-500">Processing media...</p>}
            {form.mediaUrl && form.mediaType === "image" && (
              <img src={form.mediaUrl} alt="Complaint attachment" className="mt-2 h-36 w-full rounded-xl border border-slate-200 object-cover dark:border-slate-700" />
            )}
            {form.mediaUrl && form.mediaType === "video" && (
              <video src={form.mediaUrl} controls className="mt-2 h-36 w-full rounded-xl border border-slate-200 object-cover dark:border-slate-700" />
            )}
            {form.mediaUrl && (
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, mediaType: "none", mediaUrl: "" }))}
                className="mt-2 rounded-lg bg-rose-500 px-3 py-1 text-xs text-white transition-all-smooth hover:bg-rose-600"
              >
                Remove media
              </button>
            )}
          </div>
          <button className="btn-ripple w-full rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 py-2 text-white transition-all-smooth">Submit Request</button>
        </form>

        <form onSubmit={submitFeedback} className="glass rounded-2xl p-4 shadow-glass">
          <h3 className="mb-3 font-semibold">Submit Feedback</h3>
          <select
            className="mb-2 w-full rounded-xl border p-2 dark:bg-slate-900/40"
            value={feedback.complaintId}
            onChange={(e) => {
              const complaintId = e.target.value;
              const selected = complaints.find((entry) => String(entry.id) === String(complaintId));
              setFeedback({
                ...feedback,
                complaintId,
                technicianEmail: selected?.assigned_technician_email || "",
                technicianName: selected?.assigned_technician_name || ""
              });
            }}
            required
          >
            <option value="">Select Complaint</option>
            {complaints.map((complaint) => (
              <option key={complaint.id} value={complaint.id}>
                #{complaint.id} - {complaint.title} {complaint.assigned_technician_name ? `(${complaint.assigned_technician_name})` : ""}
              </option>
            ))}
          </select>
          <input
            className="mb-2 w-full rounded-xl border p-2 dark:bg-slate-900/40"
            placeholder="Technician Name"
            value={feedback.technicianName}
            readOnly
          />
          <input className="mb-2 w-full rounded-xl border p-2 dark:bg-slate-900/40" type="number" min="1" max="5" value={feedback.rating} onChange={(e) => setFeedback({ ...feedback, rating: e.target.value })} required />
          <textarea className="mb-2 w-full rounded-xl border p-2 dark:bg-slate-900/40" value={feedback.comment} onChange={(e) => setFeedback({ ...feedback, comment: e.target.value })} placeholder="Comment" />
          <button className="btn-ripple w-full rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 py-2 text-white transition-all-smooth">Submit Feedback</button>
        </form>
      </div>
      )}

      {(isCaretaker || isWarden) && (
        <div className="mt-5 glass rounded-2xl p-4 shadow-glass">
          <h3 className="mb-3 font-semibold">Workflow Chain Queue (Live)</h3>
          <div className="space-y-3">
            {complaints
              .filter((entry) =>
                isCaretaker
                  ? ["caretaker_review", "caretaker_assignment", "technician_assigned", "in_progress"].includes(String(entry.workflow_stage || "").toLowerCase())
                  : ["warden_review"].includes(String(entry.workflow_stage || "").toLowerCase())
              )
              .map((entry) => (
                <div key={entry.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">Complaint #{entry.id} - {entry.title}</p>
                    <span className="rounded-full bg-cyan-100 px-2 py-1 text-xs text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-200">
                      {stageLabel(entry.workflow_stage)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {entry.location_type}: {entry.location_name} | Priority: {entry.priority}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Raised: {fmt(entry.created_at)} | Caretaker Decision: {fmt(entry.caretaker_decision_at)} | Warden Decision: {fmt(entry.warden_decision_at)} | Assigned: {fmt(entry.assigned_at)}
                  </p>

                  {isCaretaker && (
                    <div className="mt-3 grid gap-2 md:grid-cols-3">
                      <select
                        className="rounded-xl border p-2 dark:bg-slate-900/40"
                        value={selectedTechByComplaint[entry.id] || ""}
                        onChange={(e) => setSelectedTechByComplaint((prev) => ({ ...prev, [entry.id]: e.target.value }))}
                      >
                        <option value="">Select Technician</option>
                        {technicians.map((tech) => (
                          <option key={tech.id} value={tech.email}>
                            {tech.name} - {formatTechnicianType(tech.technician_type)} ({tech.email})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => caretakerAssignTechnician(entry.id)}
                        className="btn-ripple rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-3 py-2 text-sm text-white transition-all-smooth"
                      >
                        Assign Technician
                      </button>
                      <button
                        type="button"
                        onClick={() => caretakerForwardToWarden(entry.id)}
                        className="btn-ripple rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-2 text-sm text-white transition-all-smooth"
                      >
                        Forward To Warden
                      </button>
                    </div>
                  )}

                  {isWarden && (
                    <div className="mt-3 grid gap-2 md:grid-cols-3">
                      <input
                        className="md:col-span-2 rounded-xl border p-2 dark:bg-slate-900/40"
                        placeholder="Instruction for caretaker"
                        value={instructionByComplaint[entry.id] || ""}
                        onChange={(e) => setInstructionByComplaint((prev) => ({ ...prev, [entry.id]: e.target.value }))}
                      />
                      <button
                        type="button"
                        onClick={() => wardenApproveAndReturn(entry.id)}
                        className="btn-ripple rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-3 py-2 text-sm text-white transition-all-smooth"
                      >
                        Approve & Return
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      <div className="mt-5 glass rounded-2xl p-4 shadow-glass">
        <h3 className="mb-3 font-semibold">Track Your Complaint</h3>
        <form onSubmit={trackComplaint} className="mb-3 flex flex-wrap gap-2">
          <input
            className="min-w-[220px] flex-1 rounded-xl border p-2 dark:bg-slate-900/40"
            placeholder="Enter Complaint ID (e.g. 12)"
            value={trackId}
            onChange={(e) => setTrackId(e.target.value)}
          />
          <button className="btn-ripple rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-4 py-2 text-white transition-all-smooth">
            Track
          </button>
        </form>
        {trackedComplaint ? (
          <div className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
            <p>
              <span className="font-semibold">Complaint:</span> #{trackedComplaint.id} - {trackedComplaint.title}
            </p>
            <p>
              <span className="font-semibold">Status:</span> {trackedComplaint.status}
            </p>
            <p>
              <span className="font-semibold">Workflow Stage:</span> {stageLabel(trackedComplaint.workflow_stage)}
            </p>
            <p>
              <span className="font-semibold">Priority:</span> {trackedComplaint.priority}
            </p>
            <p>
              <span className="font-semibold">Location:</span> {trackedComplaint.location_type}: {trackedComplaint.location_name}
            </p>
            <p>
              <span className="font-semibold">Last Updated:</span> {new Date(trackedComplaint.updated_at).toLocaleString()}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {trackedComplaint.media_url && trackedComplaint.media_type !== "none" && (
                <button
                  type="button"
                  onClick={() => {
                    setPreviewError(false);
                    setPreviewMedia({
                      type: trackedComplaint.media_type,
                      url: resolveMediaSrc(trackedComplaint.media_url),
                      title: `${trackedComplaint.title} - Initial`
                    });
                  }}
                  className="inline-block rounded-lg bg-cyan-500 px-2 py-1 text-xs text-white transition-all-smooth hover:bg-cyan-600"
                >
                  View Initial Attachment
                </button>
              )}
              {trackedComplaint.completion_proof_url && trackedComplaint.completion_proof_type !== "none" && (
                <button
                  type="button"
                  onClick={() => {
                    setPreviewError(false);
                    setPreviewMedia({
                      type: trackedComplaint.completion_proof_type,
                      url: resolveMediaSrc(trackedComplaint.completion_proof_url),
                      title: `${trackedComplaint.title} - Completion`
                    });
                  }}
                  className="inline-block rounded-lg bg-emerald-500 px-2 py-1 text-xs text-white transition-all-smooth hover:bg-emerald-600"
                >
                  View Completion Proof
                </button>
              )}
            </div>
            {(isCaretaker || isWarden) && (
              <>
                <p>
                  <span className="font-semibold">Caretaker Decision:</span> {fmt(trackedComplaint.caretaker_decision_at)}
                </p>
                <p>
                  <span className="font-semibold">Warden Decision:</span> {fmt(trackedComplaint.warden_decision_at)}
                </p>
                <p>
                  <span className="font-semibold">Technician Assigned:</span> {trackedComplaint.assigned_technician_email || "-"} ({fmt(trackedComplaint.assigned_at)})
                </p>
                {trackedComplaint.warden_instruction && (
                  <p>
                    <span className="font-semibold">Warden Instruction:</span> {trackedComplaint.warden_instruction}
                  </p>
                )}
              </>
            )}
            {!trackedComplaint.media_url && !trackedComplaint.completion_proof_url && <p className="mt-2 text-xs text-slate-500">No attachments uploaded yet.</p>}
          </div>
        ) : (
          <p className="text-sm text-slate-500">Track by ID to check current status and updates.</p>
        )}
      </div>

      <div className="mt-5">
        <DataTable
          columns={[
            { key: "id", label: "Complaint ID", render: (value) => `#${value}` },
            { key: "title", label: "Issue" },
            { key: "location_name", label: "Location", render: (_v, row) => `${row.location_type || "-"}: ${row.location_name || "-"}` },
            { key: "status", label: "Status" },
            { key: "workflow_stage", label: "Chain Stage", render: (v) => stageLabel(v) },
            { key: "priority", label: "Priority" },
            {
              key: "media_type",
              label: "Initial Attachment",
              render: (_v, row) => {
                if (!row.media_url || row.media_type === "none") return "None";
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewError(false);
                      setPreviewMedia({ type: row.media_type, url: resolveMediaSrc(row.media_url), title: row.title });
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
              label: "Completion Proof",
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
            { key: "updated_at", label: "Updated", render: (v) => new Date(v).toLocaleDateString() }
          ]}
          data={complaints}
          placeholder="Filter service history"
        />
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
                Attachment could not be loaded. Please upload again.
              </p>
            )}
          </div>
        </div>
      )}

      {isCaretaker && (
        <div className="mt-5 glass rounded-2xl p-4 shadow-glass">
          <h3 className="mb-3 font-semibold">Caretaker Completion Proof Upload (Fallback)</h3>
          <div className="space-y-3">
            {complaints
              .filter((entry) => String(entry.status || "").toLowerCase() === "completed" && !entry.completion_proof_url)
              .map((entry) => (
                <div key={entry.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <p className="font-medium">#{entry.id} - {entry.title}</p>
                  <p className="text-xs text-slate-500">Technician proof missing. Upload completion proof.</p>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    className="mt-2 w-full rounded-xl border p-2 text-sm dark:bg-slate-900/40"
                    onChange={(e) => setCompletionUploadByComplaint((prev) => ({ ...prev, [entry.id]: e.target.files?.[0] || null }))}
                  />
                  <button
                    type="button"
                    onClick={() => caretakerUploadCompletionProof(entry.id)}
                    disabled={Boolean(completionUploading[entry.id])}
                    className="btn-ripple mt-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-3 py-2 text-sm text-white transition-all-smooth disabled:opacity-70"
                  >
                    {completionUploading[entry.id] ? "Uploading..." : "Upload Completed Photo/Video"}
                  </button>
                </div>
              ))}
            {!complaints.some((entry) => String(entry.status || "").toLowerCase() === "completed" && !entry.completion_proof_url) && (
              <p className="text-sm text-slate-500">No completed complaints pending completion-proof upload.</p>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
};

export default UserDashboard;
