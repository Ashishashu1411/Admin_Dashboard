export const ROLE_ADMIN = "admin";
export const ROLE_VENDOR = "vendor";
export const ROLE_TECHNICIAN = "technician";
export const ROLE_STUDENT = "student";
export const ROLE_FACULTY = "faculty";
export const ROLE_CARETAKER = "caretaker";
export const ROLE_WARDEN = "warden";

export const REQUESTER_ROLES = [ROLE_STUDENT, ROLE_FACULTY, ROLE_CARETAKER, ROLE_WARDEN];

export const ALLOWED_REGISTER_ROLES = [
  ROLE_ADMIN,
  ROLE_VENDOR,
  ROLE_TECHNICIAN,
  ...REQUESTER_ROLES
];

export const normalizeRole = (role) => {
  const raw = String(role || "").trim().toLowerCase();
  if (raw === "user") return ROLE_STUDENT;
  return raw;
};
