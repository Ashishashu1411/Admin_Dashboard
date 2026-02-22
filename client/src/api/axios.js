import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5001/api"
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("scms_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const isNetworkError = !error.response;
    const currentBase = api.defaults.baseURL || "";
    if (isNetworkError && currentBase.includes("127.0.0.1")) {
      api.defaults.baseURL = currentBase.replace("127.0.0.1", "localhost");
      return api.request(error.config);
    }
    throw error;
  }
);

export default api;
