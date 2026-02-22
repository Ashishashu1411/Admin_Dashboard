import { query } from "../config/db.js";
import { REQUESTER_ROLES } from "../utils/roles.js";

let mediaColumnsEnsured = false;
const ensureComplaintMediaColumns = async () => {
  if (mediaColumnsEnsured) return;
  await query("ALTER TABLE complaints ADD COLUMN IF NOT EXISTS media_type ENUM('none','image','video') NOT NULL DEFAULT 'none'");
  await query("ALTER TABLE complaints ADD COLUMN IF NOT EXISTS media_url LONGTEXT NULL");
  mediaColumnsEnsured = true;
};

let workflowColumnsEnsured = false;
const ensureWorkflowColumns = async () => {
  if (workflowColumnsEnsured) return;
  await query("ALTER TABLE complaints ADD COLUMN IF NOT EXISTS workflow_stage VARCHAR(50) NOT NULL DEFAULT 'caretaker_review'");
  await query("ALTER TABLE complaints ADD COLUMN IF NOT EXISTS caretaker_decision_at DATETIME NULL");
  await query("ALTER TABLE complaints ADD COLUMN IF NOT EXISTS warden_decision_at DATETIME NULL");
  await query("ALTER TABLE complaints ADD COLUMN IF NOT EXISTS assigned_technician_email VARCHAR(150) NULL");
  await query("ALTER TABLE complaints ADD COLUMN IF NOT EXISTS assigned_at DATETIME NULL");
  await query("ALTER TABLE complaints ADD COLUMN IF NOT EXISTS warden_instruction TEXT NULL");
  await query("ALTER TABLE complaints ADD COLUMN IF NOT EXISTS completion_proof_type ENUM('none','image','video') NOT NULL DEFAULT 'none'");
  await query("ALTER TABLE complaints ADD COLUMN IF NOT EXISTS completion_proof_url LONGTEXT NULL");
  await query("ALTER TABLE complaints ADD COLUMN IF NOT EXISTS completion_proof_by VARCHAR(150) NULL");
  await query("ALTER TABLE complaints ADD COLUMN IF NOT EXISTS completion_proof_at DATETIME NULL");
  workflowColumnsEnsured = true;
};

export const createComplaint = async (req, res, next) => {
  try {
    await ensureComplaintMediaColumns();
    await ensureWorkflowColumns();
    const { title, description, category = "general", priority = "medium", locationType = "", locationName = "", mediaType = "none", mediaUrl = "" } = req.body;
    const normalizedType = String(locationType || "").trim().toLowerCase();
    const normalizedName = String(locationName || "").trim();
    const normalizedMediaType = String(mediaType || "none").trim().toLowerCase();
    const normalizedMediaUrl = String(mediaUrl || "").trim();

    if (!["hostel", "department"].includes(normalizedType)) {
      const error = new Error("Location type must be hostel or department");
      error.status = 400;
      throw error;
    }

    if (!normalizedName) {
      const error = new Error("Location option is required");
      error.status = 400;
      throw error;
    }

    const optionRows = await query(
      "SELECT id FROM location_options WHERE type = ? AND LOWER(name) = LOWER(?) LIMIT 1",
      [normalizedType, normalizedName]
    );

    if (!optionRows.length) {
      const error = new Error("Invalid location option selected");
      error.status = 400;
      throw error;
    }

    if (!["none", "image", "video"].includes(normalizedMediaType)) {
      const error = new Error("Invalid media type");
      error.status = 400;
      throw error;
    }

    if ((normalizedMediaType === "image" || normalizedMediaType === "video") && !normalizedMediaUrl) {
      const error = new Error("Media file is required for selected media type");
      error.status = 400;
      throw error;
    }

    if (normalizedMediaUrl.length > 8_500_000) {
      const error = new Error("Uploaded media is too large");
      error.status = 400;
      throw error;
    }

    const result = await query(
      "INSERT INTO complaints (title, description, category, priority, status, workflow_stage, location_type, location_name, media_type, media_url, created_by_id, created_by_email, updated_at) VALUES (?, ?, ?, ?, 'new', 'caretaker_review', ?, ?, ?, ?, ?, ?, NOW())",
      [title, description, category, priority, normalizedType, normalizedName, normalizedMediaType, normalizedMediaUrl || null, req.user.id, req.user.email]
    );
    const rows = await query("SELECT * FROM complaints WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
};

export const getComplaints = async (req, res, next) => {
  try {
    await ensureComplaintMediaColumns();
    await ensureWorkflowColumns();
    let rows = [];
    const role = String(req.user.role || "").toLowerCase();
    const complaintSelect =
      "SELECT c.*, u.name AS assigned_technician_name FROM complaints c LEFT JOIN users u ON LOWER(u.email) = LOWER(c.assigned_technician_email)";
    if (["caretaker", "warden", "admin"].includes(role)) {
      rows = await query(`${complaintSelect} ORDER BY c.id DESC`);
    } else if (REQUESTER_ROLES.includes(role) || role === "user") {
      rows = await query(`${complaintSelect} WHERE c.created_by_id = ? ORDER BY c.id DESC`, [req.user.id]);
    } else if (role === "technician") {
      rows = await query(
        "SELECT c.*, u.name AS assigned_technician_name FROM complaints c JOIN assignments a ON a.complaint_id = c.id LEFT JOIN users u ON LOWER(u.email) = LOWER(c.assigned_technician_email) WHERE LOWER(a.technician_email) = LOWER(?) ORDER BY c.id DESC",
        [req.user.email]
      );
    } else {
      rows = await query(`${complaintSelect} ORDER BY c.id DESC`);
    }
    res.json(rows);
  } catch (error) {
    next(error);
  }
};

export const getComplaintLocationOptions = async (_req, res, next) => {
  try {
    const rows = await query("SELECT id, type, name FROM location_options ORDER BY type, name");
    res.json(rows);
  } catch (error) {
    next(error);
  }
};

export const updateComplaintStatus = async (req, res, next) => {
  try {
    await ensureWorkflowColumns();
    const { status } = req.body;
    const workflowStage = status === "completed" ? "completed" : "technician_assigned";
    await query("UPDATE complaints SET status = ?, workflow_stage = ?, updated_at = NOW() WHERE id = ?", [status, workflowStage, req.params.id]);
    const rows = await query("SELECT * FROM complaints WHERE id = ?", [req.params.id]);
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};

export const workflowAction = async (req, res, next) => {
  try {
    await ensureWorkflowColumns();
    const complaintId = Number(req.params.id);
    if (!Number.isInteger(complaintId) || complaintId <= 0) {
      const error = new Error("Invalid complaint id");
      error.status = 400;
      throw error;
    }

    const rows = await query("SELECT * FROM complaints WHERE id = ? LIMIT 1", [complaintId]);
    if (!rows.length) {
      const error = new Error("Complaint not found");
      error.status = 404;
      throw error;
    }

    const complaint = rows[0];
    const role = String(req.user.role || "").toLowerCase();
    const action = String(req.body?.action || "").trim().toLowerCase();
    const technicianEmail = String(req.body?.technicianEmail || "").trim().toLowerCase();
    const instruction = String(req.body?.instruction || "").trim();
    const completionProofType = String(req.body?.completionProofType || "none").trim().toLowerCase();
    const completionProofUrl = String(req.body?.completionProofUrl || "").trim();

    if (role === "caretaker" || role === "admin") {
      if (action === "forward_to_warden") {
        await query(
          "UPDATE complaints SET workflow_stage = 'warden_review', status = 'assigned', caretaker_decision_at = NOW(), updated_at = NOW() WHERE id = ?",
          [complaintId]
        );
      } else if (action === "assign_technician") {
        if (!technicianEmail) {
          const error = new Error("Technician email is required");
          error.status = 400;
          throw error;
        }
        const techRows = await query("SELECT id FROM users WHERE role = 'technician' AND LOWER(email) = LOWER(?) LIMIT 1", [technicianEmail]);
        if (!techRows.length) {
          const error = new Error("Technician not found");
          error.status = 404;
          throw error;
        }

        const assignmentRows = await query("SELECT id FROM assignments WHERE complaint_id = ? LIMIT 1", [complaintId]);
        if (assignmentRows.length) {
          await query(
            "UPDATE assignments SET technician_email = ?, status = 'new', service_proof = '', title = ? WHERE id = ?",
            [technicianEmail, complaint.title, assignmentRows[0].id]
          );
        } else {
          await query(
            "INSERT INTO assignments (complaint_id, title, technician_email, status, service_proof) VALUES (?, ?, ?, 'new', '')",
            [complaintId, complaint.title, technicianEmail]
          );
        }

        await query(
          "UPDATE complaints SET workflow_stage = 'technician_assigned', status = 'assigned', assigned_technician_email = ?, assigned_at = NOW(), caretaker_decision_at = NOW(), updated_at = NOW() WHERE id = ?",
          [technicianEmail, complaintId]
        );
      } else if (action === "upload_completion_proof") {
        if (String(complaint.status || "").toLowerCase() !== "completed") {
          const error = new Error("Completion proof can only be uploaded after complaint is completed");
          error.status = 400;
          throw error;
        }
        if (!["image", "video"].includes(completionProofType) || !completionProofUrl) {
          const error = new Error("Valid completion proof is required");
          error.status = 400;
          throw error;
        }
        if (completionProofUrl.length > 8_500_000) {
          const error = new Error("Completion proof is too large");
          error.status = 400;
          throw error;
        }
        const hasExistingProof = String(complaint.completion_proof_url || "").trim();
        if (hasExistingProof) {
          const error = new Error("Completion proof already uploaded");
          error.status = 409;
          throw error;
        }
        await query(
          "UPDATE complaints SET completion_proof_type = ?, completion_proof_url = ?, completion_proof_by = ?, completion_proof_at = NOW(), updated_at = NOW() WHERE id = ?",
          [completionProofType, completionProofUrl, req.user.email, complaintId]
        );
      } else {
        const error = new Error("Invalid caretaker action");
        error.status = 400;
        throw error;
      }
    } else if (role === "warden" || role === "admin") {
      if (action === "approve_and_return") {
        await query(
          "UPDATE complaints SET workflow_stage = 'caretaker_assignment', status = 'assigned', warden_instruction = ?, warden_decision_at = NOW(), updated_at = NOW() WHERE id = ?",
          [instruction || null, complaintId]
        );
      } else {
        const error = new Error("Invalid warden action");
        error.status = 400;
        throw error;
      }
    } else {
      const error = new Error("Unauthorized workflow action");
      error.status = 403;
      throw error;
    }

    const updated = await query("SELECT * FROM complaints WHERE id = ?", [complaintId]);
    res.json(updated[0]);
  } catch (error) {
    next(error);
  }
};

export const metrics = async (_req, res, next) => {
  try {
    const total = await query("SELECT COUNT(*) AS count FROM complaints");
    const activeTech = await query("SELECT COUNT(*) AS count FROM users WHERE role = 'technician'");
    const pending = await query("SELECT COUNT(*) AS count FROM complaints WHERE status IN ('new','assigned','in_progress')");
    const resolved = await query("SELECT COUNT(*) AS count FROM complaints WHERE status = 'completed'");

    res.json({
      totalComplaints: total[0].count,
      activeTechnicians: activeTech[0].count,
      pendingComplaints: pending[0].count,
      resolvedComplaints: resolved[0].count
    });
  } catch (error) {
    next(error);
  }
};
