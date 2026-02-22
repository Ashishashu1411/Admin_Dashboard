import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AppShell from "../../components/layout/AppShell";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

const ProfilePage = () => {
  const { user, refreshProfile } = useAuth();
  const role = String(user?.role || "").toLowerCase();
  const isStudentLike = ["student", "faculty", "user"].includes(role);
  const showRollNumber = role !== "admin";
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    rollNumber: "",
    rollNumberLocked: false,
    profilePicture: "",
    currentPassword: "",
    newPassword: ""
  });

  const compressImageToDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxWidth = 720;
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
          let quality = 0.8;
          let dataUrl = canvas.toDataURL("image/jpeg", quality);
          while (dataUrl.length > 3_500_000 && quality > 0.35) {
            quality -= 0.08;
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          }
          if (dataUrl.length > 3_500_000) {
            reject(new Error("Profile image too large"));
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

  const loadProfile = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/auth/profile");
      setForm((prev) => ({
        ...prev,
        name: data.name || "",
        email: data.email || "",
        phone: data.phone || "",
        rollNumber: data.rollNumber || "",
        rollNumberLocked: Boolean(data.rollNumberLocked),
        profilePicture: data.profilePicture || "",
        currentPassword: "",
        newPassword: ""
      }));
      await refreshProfile();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const onProfileImageChange = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Only image file is allowed");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("Image too large (max 4MB)");
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setForm((prev) => ({ ...prev, profilePicture: dataUrl }));
      toast.success("Profile picture selected");
    } catch (error) {
      toast.error(error.message || "Unable to process image");
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        name: form.name,
        email: form.email,
        phone: form.phone,
        rollNumber: showRollNumber ? form.rollNumber : undefined,
        profilePicture: form.profilePicture,
        currentPassword: form.currentPassword || undefined,
        newPassword: form.newPassword || undefined
      };
      await api.patch("/auth/profile", payload);
      const profile = await refreshProfile();
      toast.success("Profile updated");
      setForm((prev) => ({
        ...prev,
        currentPassword: "",
        newPassword: "",
        rollNumber: profile.rollNumber || prev.rollNumber,
        rollNumberLocked: Boolean(profile.rollNumberLocked)
      }));
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update profile");
    } finally {
      setSaving(false);
    }
  };

  const fetchByRollNumber = async () => {
    try {
      const roll = String(form.rollNumber || "").trim();
      if (!roll) {
        toast.error("Enter roll number first");
        return;
      }
      const { data } = await api.get(`/auth/students/by-roll/${encodeURIComponent(roll)}`);
      setForm((prev) => ({
        ...prev,
        rollNumber: data.rollNumber || prev.rollNumber,
        name: data.name || prev.name,
        email: data.email || prev.email,
        phone: data.phone || prev.phone
      }));
      toast.success("Student data loaded from roll number");
    } catch (error) {
      toast.error(error.response?.data?.message || "Roll number lookup failed");
    }
  };

  return (
    <AppShell role={role}>
      <div className="glass rounded-2xl p-5 shadow-glass">
        <h2 className="mb-4 text-xl font-semibold">Profile Settings</h2>
        {loading ? (
          <p className="text-sm text-slate-500">Loading profile...</p>
        ) : (
          <form onSubmit={saveProfile} className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2 flex items-center gap-4">
              {form.profilePicture ? (
                <img
                  src={form.profilePicture}
                  alt="Profile"
                  className="h-24 w-24 rounded-2xl border border-slate-200 object-cover dark:border-slate-700"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-xl font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {String(form.name || "U").charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <input type="file" accept="image/*" onChange={(e) => onProfileImageChange(e.target.files?.[0])} className="rounded-xl border p-2 text-sm dark:bg-slate-900/40" />
                {form.profilePicture && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, profilePicture: "" }))}
                    className="ml-2 rounded-lg bg-rose-500 px-2 py-1 text-xs text-white transition-all-smooth hover:bg-rose-600"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <input className="rounded-xl border p-3 dark:bg-slate-900/40" placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <input className="rounded-xl border p-3 dark:bg-slate-900/40" placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            <input className="rounded-xl border p-3 dark:bg-slate-900/40" placeholder="Phone (10 digits)" pattern="[0-9]{10}" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            {showRollNumber && (
              <>
                <div className="flex gap-2">
                  <input
                    className="flex-1 rounded-xl border p-3 dark:bg-slate-900/40"
                    placeholder="Roll Number"
                    value={form.rollNumber}
                    onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                    disabled={isStudentLike && form.rollNumberLocked}
                  />
                  {isStudentLike && (
                    <button
                      type="button"
                      onClick={fetchByRollNumber}
                      disabled={form.rollNumberLocked}
                      className="btn-ripple rounded-xl bg-cyan-500 px-3 text-sm text-white transition-all-smooth disabled:opacity-60"
                    >
                      Auto Fill
                    </button>
                  )}
                </div>
                <p className="md:col-span-2 text-xs text-slate-500">
                  {isStudentLike
                    ? form.rollNumberLocked
                      ? "Roll number is locked for student profile."
                      : "Roll number can be set only once from student profile."
                    : "Roll number is editable for this role."}
                </p>
              </>
            )}
            <input className="rounded-xl border p-3 dark:bg-slate-900/40" placeholder="Current Password (for password change)" type="password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
            <input className="rounded-xl border p-3 dark:bg-slate-900/40" placeholder="New Password" type="password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />

            <div className="md:col-span-2">
              <button disabled={saving} className="btn-ripple rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-4 py-3 text-white transition-all-smooth disabled:opacity-70">
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
};

export default ProfilePage;
