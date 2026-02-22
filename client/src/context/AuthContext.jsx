import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = async () => {
    const token = localStorage.getItem("scms_token");
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data.user);
    } catch {
      localStorage.removeItem("scms_token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const login = async (values) => {
    const { data } = await api.post("/auth/login", values);
    localStorage.setItem("scms_token", data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (values) => {
    const { data } = await api.post("/auth/register", values);
    localStorage.setItem("scms_token", data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem("scms_token");
    setUser(null);
  };

  const refreshProfile = async () => {
    const { data } = await api.get("/auth/profile");
    setUser((prev) => ({
      ...(prev || {}),
      id: data.id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: data.role,
      technicianType: data.technicianType,
      vendorId: data.vendorId,
      rating: data.rating,
      profilePicture: data.profilePicture
    }));
    return data;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
