import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AppShell from "../../components/layout/AppShell";
import DataTable from "../../components/ui/DataTable";
import api from "../../api/axios";

const ROLE_OPTIONS = ["student", "faculty", "caretaker", "warden", "technician", "vendor", "admin"];

const formatRoleLabel = (role) => {
  const value = String(role || "").toLowerCase();
  if (value === "caretaker") return "Care Taker";
  if (value === "user") return "Student";
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "-";
};

const AllUsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleForm, setRoleForm] = useState({ userId: "", role: "student" });

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const usersRes = await api.get("/auth/users");
      setUsers(usersRes.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const updateUserRole = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/auth/users/${roleForm.userId}/role`, { role: roleForm.role });
      toast.success("User role updated");
      setRoleForm({ userId: "", role: "student" });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Role update failed");
    }
  };

  const deleteUser = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
      return;
    }
    try {
      await api.delete(`/admin/users/${id}`);
      toast.success("User deleted successfully");
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete user");
    }
  };

  return (
    <AppShell role="admin">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="glass rounded-2xl p-4 shadow-glass">
          <p className="text-sm text-slate-500">Total Users</p>
          <p className="text-2xl font-bold">{users.length}</p>
        </div>
        <div className="glass rounded-2xl p-4 shadow-glass">
          <p className="text-sm text-slate-500">Students</p>
          <p className="text-2xl font-bold">{users.filter((u) => u.role === "student").length}</p>
        </div>
        <div className="glass rounded-2xl p-4 shadow-glass">
          <p className="text-sm text-slate-500">Technicians</p>
          <p className="text-2xl font-bold">{users.filter((u) => u.role === "technician").length}</p>
        </div>
      </div>

      <div className="mt-5">
        <form onSubmit={updateUserRole} className="glass rounded-2xl p-4 shadow-glass">
          <h3 className="mb-3 font-semibold">Edit User Role</h3>
          <div className="grid gap-2 md:grid-cols-3">
            <select
              className="rounded-xl border p-2 dark:bg-slate-900/40"
              value={roleForm.userId}
              onChange={(e) => setRoleForm({ ...roleForm, userId: e.target.value })}
              required
            >
              <option value="">Select User</option>
              {users.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.name} ({entry.email}) - {formatRoleLabel(entry.role)}
                </option>
              ))}
            </select>
            <select
              className="rounded-xl border p-2 dark:bg-slate-900/40"
              value={roleForm.role}
              onChange={(e) => setRoleForm({ ...roleForm, role: e.target.value })}
            >
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {formatRoleLabel(role)}
                </option>
              ))}
            </select>
            <button className="btn-ripple rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-2 text-white transition-all-smooth">
              Update Role
            </button>
          </div>
        </form>
      </div>

      <div className="mt-5">
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "name", label: "Name" },
            { key: "email", label: "Email" },
            { key: "phone", label: "Phone" },
            {
              key: "role",
              label: "Role",
              render: (value) => (
                <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                  value === "admin" ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300" :
                  value === "technician" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" :
                  value === "vendor" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300" :
                  value === "caretaker" ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300" :
                  value === "warden" ? "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300" :
                  "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}>
                  {formatRoleLabel(value)}
                </span>
              )
            },
            {
              key: "technician_type",
              label: "Tech Type",
              render: (value, row) => row.role === "technician" ? (value || "general") : "-"
            },
            {
              key: "rating",
              label: "Rating",
              render: (value, row) => row.role === "technician" ? (value || "0") : "-"
            },
            {
              key: "actions",
              label: "Actions",
              render: (_, row) => (
                <button
                  onClick={() => deleteUser(row.id)}
                  className="rounded-lg bg-rose-500 px-3 py-1 text-xs text-white transition-all-smooth hover:bg-rose-600"
                >
                  Delete
                </button>
              )
            }
          ]}
          data={users}
          placeholder="Filter users..."
          loading={loading}
        />
      </div>
    </AppShell>
  );
};

export default AllUsersPage;
