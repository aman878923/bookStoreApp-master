import axios from "axios";

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "https://bookstoreapp-master.onrender.com"
).replace(/\/+$/, "");

const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("Token");
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem("Token")) {
      localStorage.removeItem("Token");
      localStorage.removeItem("Users");
      delete axios.defaults.headers.common["Authorization"];
      window.dispatchEvent(new Event("auth:expired"));
    }
    return Promise.reject(error);
  }
);

export default apiClient;
