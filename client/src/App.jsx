import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import AdminDashboard from "./pages/dashboards/AdminDashboard";
import UserDashboard from "./pages/dashboards/UserDashboard";
import TechnicianDashboard from "./pages/dashboards/TechnicianDashboard";
import VendorDashboard from "./pages/dashboards/VendorDashboard";
import TechnicianManagementPage from "./pages/dashboards/TechnicianManagementPage";
import ProfilePage from "./pages/dashboards/ProfilePage";
import StudentsDataPage from "./pages/dashboards/StudentsDataPage";
import AdminComplaintsPage from "./pages/dashboards/complaints/AdminComplaintsPage";
import AllUsersPage from "./pages/dashboards/AllUsersPage";

const REQUESTER_ROLES = ["student", "faculty", "caretaker", "warden", "user"];

const App = () => {
  const { user } = useAuth();
  const targetPath = user ? `/${user.role === "user" ? "student" : user.role}` : "/login";

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/complaints" element={<AdminComplaintsPage />} />
        <Route path="/admin/technicians" element={<TechnicianManagementPage />} />
        <Route path="/admin/students-data" element={<StudentsDataPage />} />
        <Route path="/admin/all-users" element={<AllUsersPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={REQUESTER_ROLES} />}>
        <Route path="/student" element={<UserDashboard />} />
        <Route path="/faculty" element={<UserDashboard />} />
        <Route path="/caretaker" element={<UserDashboard />} />
        <Route path="/caretaker/technicians" element={<TechnicianManagementPage />} />
        <Route path="/warden" element={<UserDashboard />} />
        <Route path="/user" element={<Navigate to="/student" replace />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["technician"]} />}>
        <Route path="/technician" element={<TechnicianDashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["vendor"]} />}>
        <Route path="/vendor" element={<VendorDashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["admin", "student", "faculty", "caretaker", "warden", "technician", "vendor", "user"]} />}>
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to={targetPath} replace />} />
    </Routes>
  );
};

export default App;
