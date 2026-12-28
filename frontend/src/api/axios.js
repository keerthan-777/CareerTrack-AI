
import axios from "axios";

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  const skipAuth = config.skipAuth;
  delete config.skipAuth;

  if (token && !skipAuth) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
