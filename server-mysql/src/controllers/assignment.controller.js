import { query } from "../config/db.js";

export const assignTechnician = async (req, res, next) => {
  try {
    const { complaintId, technicianEmail } = req.body;
    const parsedComplaintId = Number(complaintId);
    const normalizedTechnicianEmail = String(technicianEmail || "").trim().toLowerCase();

    if (!Number.isInteger(parsedComplaintId) || parsedComplaintId <= 0) {
      const error = new Error("Invalid complaint id");
      error.status = 400;
      throw error;
    }

    if (!normalizedTechnicianEmail) {
      const error = new Error("Technician email is required");
      error.status = 400;
      throw error;
    }

    const complaintRows = await query("SELECT id, title FROM complaints WHERE id = ? LIMIT 1", [parsedComplaintId]);
    if (!complaintRows.length) {
      const error = new Error("Complaint not found");
      error.status = 404;
      throw error;
    }

    const techRows = await query(
      "SELECT id, email FROM users WHERE role = 'technician' AND LOWER(email) = LOWER(?) LIMIT 1",
      [normalizedTechnicianEmail]
    );
    if (!techRows.length) {
      const error = new Error("Technician not found");
      error.status = 404;
      throw error;
    }

    const result = await query(
      "INSERT INTO assignments (complaint_id, title, technician_email, status, service_proof) VALUES (?, ?, ?, 'new', '')",
      [parsedComplaintId, complaintRows[0].title, normalizedTechnicianEmail]
    );

    await query(
      "UPDATE complaints SET status = 'assigned', workflow_stage = 'technician_assigned', assigned_technician_email = ?, assigned_at = NOW(), updated_at = NOW() WHERE id = ?",
      [normalizedTechnicianEmail, parsedComplaintId]
    );
    const rows = await query("SELECT * FROM assignments WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
};

export const getAssignments = async (req, res, next) => {
  try {
    const technicianEmail = String(req.user.email || "").trim().toLowerCase();
    const rows = req.user.role === "technician"
      ? await query(
          "SELECT a.*, c.description, c.priority, c.location_type, c.location_name, c.category, c.created_by_email, c.workflow_stage, c.caretaker_decision_at, c.warden_decision_at, c.assigned_at, c.warden_instruction FROM assignments a JOIN complaints c ON c.id = a.complaint_id WHERE LOWER(a.technician_email) = LOWER(?) ORDER BY a.id DESC",
          [technicianEmail]
        )
      : await query("SELECT * FROM assignments ORDER BY id DESC");
    res.json(rows);
  } catch (error) {
    next(error);
  }
};

export const updateAssignment = async (req, res, next) => {
  try {
    const assignmentId = Number(req.params.id);
    const { status, serviceProof = "" } = req.body;
    const allowedStatuses = new Set(["new", "in_progress", "completed"]);
    const normalizedStatus = String(status || "").trim().toLowerCase();
    if (!allowedStatuses.has(normalizedStatus)) {
      const error = new Error("Invalid assignment status");
      error.status = 400;
      throw error;
    }

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      const error = new Error("Invalid assignment id");
      error.status = 400;
      throw error;
    }

    const existingRows = await query("SELECT * FROM assignments WHERE id = ? LIMIT 1", [assignmentId]);
    if (!existingRows.length) {
      const error = new Error("Assignment not found");
      error.status = 404;
      throw error;
    }

    const assignment = existingRows[0];
    if (
      req.user.role === "technician" &&
      String(assignment.technician_email || "").toLowerCase() !== String(req.user.email || "").toLowerCase()
    ) {
      const error = new Error("You can only update your assigned tasks");
      error.status = 403;
      throw error;
    }

    const normalizedServiceProof = String(serviceProof || assignment.service_proof || "").trim();
    if (normalizedStatus === "completed" && !normalizedServiceProof) {
      const error = new Error("Upload service proof before marking complete");
      error.status = 400;
      throw error;
    }

    await query("UPDATE assignments SET status = ?, service_proof = ? WHERE id = ?", [
      normalizedStatus,
      normalizedServiceProof,
      assignmentId
    ]);

    const updatedRows = await query("SELECT * FROM assignments WHERE id = ?", [assignmentId]);
    if (updatedRows.length) {
      const complaintStatus = normalizedStatus === "completed" ? "completed" : "in_progress";
      const workflowStage = normalizedStatus === "completed" ? "completed" : "in_progress";
      if (normalizedStatus === "completed" && normalizedServiceProof) {
        await query(
          "UPDATE complaints SET status = ?, workflow_stage = ?, completion_proof_type = 'image', completion_proof_url = ?, completion_proof_by = ?, completion_proof_at = NOW(), updated_at = NOW() WHERE id = ?",
          [complaintStatus, workflowStage, normalizedServiceProof, req.user.email, updatedRows[0].complaint_id]
        );
      } else {
        await query(
          "UPDATE complaints SET status = ?, workflow_stage = ?, updated_at = NOW() WHERE id = ?",
          [complaintStatus, workflowStage, updatedRows[0].complaint_id]
        );
      }
    }

    res.json(updatedRows[0]);
  } catch (error) {
    next(error);
  }
};
