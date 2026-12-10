import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, "");

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("wms_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isLoginEndpoint = error.config?.url?.includes("/auth/login");

    if (status === 401 && !isLoginEndpoint) {
      localStorage.removeItem("wms_token");
      localStorage.removeItem("wms_user");
      window.dispatchEvent(new Event("wms:unauthorized"));
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
