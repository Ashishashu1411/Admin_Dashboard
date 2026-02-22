import { useState } from "react";
import { Home, Menu, User, Wrench, Building2, Shield, IdCard, ClipboardList, Users } from "lucide-react";
import { NavLink } from "react-router-dom";

const navByRole = {
  admin: [
    { to: "/admin", label: "Admin", icon: Shield },
    { to: "/admin/complaints", label: "Complaints", icon: ClipboardList },
    { to: "/admin/technicians", label: "Technician", icon: Wrench },
    { to: "/admin/students-data", label: "Students Data", icon: User },
    { to: "/admin/all-users", label: "All Users Access", icon: Users },
    { to: "/profile", label: "Profile", icon: IdCard }
  ],
  student: [
    { to: "/student", label: "Student", icon: User },
    { to: "/profile", label: "Profile", icon: IdCard }
  ],
  faculty: [
    { to: "/faculty", label: "Faculty", icon: User },
    { to: "/profile", label: "Profile", icon: IdCard }
  ],
  caretaker: [
    { to: "/caretaker", label: "Care Taker", icon: User },
    { to: "/caretaker/technicians", label: "Technician", icon: Wrench },
    { to: "/profile", label: "Profile", icon: IdCard }
  ],
  warden: [
    { to: "/warden", label: "Warden", icon: User },
    { to: "/profile", label: "Profile", icon: IdCard }
  ],
  user: [
    { to: "/student", label: "Student", icon: User },
    { to: "/profile", label: "Profile", icon: IdCard }
  ],
  technician: [
    { to: "/technician", label: "Technician", icon: Wrench },
    { to: "/profile", label: "Profile", icon: IdCard }
  ],
  vendor: [
    { to: "/vendor", label: "Vendor", icon: Building2 },
    { to: "/profile", label: "Profile", icon: IdCard }
  ],
};

const Sidebar = ({ role }) => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`glass spark-card m-3 hidden h-[calc(100vh-1.5rem)] rounded-2xl p-3 shadow-glass lg:block transition-all-smooth ${
        collapsed ? "w-20" : "w-64"
      }`}
    >
      <button
        onClick={() => setCollapsed((prev) => !prev)}
        className="mb-6 flex h-10 w-10 items-center justify-center rounded-xl bg-white/60 transition-all-smooth hover:bg-white/80 dark:bg-slate-800/50 dark:hover:bg-slate-800/70"
      >
        <Menu size={18} className="transition-transform hover:rotate-90" />
      </button>
      <div className="mb-8 flex items-center gap-2 px-2">
        <div className="rounded-lg bg-gradient-to-br from-cyan-500 to-emerald-500 p-2 text-white transition-transform hover:scale-110">
          <Home size={16} />
        </div>
        {!collapsed && <p className="font-semibold transition-opacity">GBU Service Desk</p>}
      </div>
      <nav className="space-y-2">
        {(navByRole[role] || []).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `sidebar-item-hover flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all-smooth ${
                  isActive
                    ? "bg-gradient-to-r from-cyan-500 to-emerald-500 text-white"
                    : "hover:bg-white/70 hover:translate-x-1 dark:hover:bg-slate-800/60"
                }`
              }
            >
              <Icon size={16} className="transition-transform" />
              {!collapsed && <span className="transition-opacity">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;
