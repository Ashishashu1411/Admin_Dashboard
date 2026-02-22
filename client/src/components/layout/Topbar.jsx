import { Moon, Sun, LogOut } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";

const formatRole = (role) => {
  const value = String(role || "").toLowerCase();
  if (value === "caretaker") return "Care Taker";
  if (value === "user") return "Student";
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "User";
};

const Topbar = () => {
  const { mode, toggleMode } = useTheme();
  const { user, logout } = useAuth();

  return (
    <header className="glass spark-card m-3 flex items-center justify-between rounded-2xl p-4 shadow-glass">
      <div>
        <h1 className="text-lg font-semibold">{formatRole(user?.role)} Dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Welcome back, {user?.name}</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={toggleMode}
          className="rounded-xl bg-white/70 p-2 hover:scale-105 dark:bg-slate-800/60"
        >
          {mode === "light" ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <button
          onClick={logout}
          className="rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 px-3 py-2 text-sm text-white"
        >
          <LogOut size={14} className="mr-1 inline" /> Logout
        </button>
      </div>
    </header>
  );
};

export default Topbar;
