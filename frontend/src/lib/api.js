import axios from "axios";

// Empty = same address as the page (nginx forwards /api to the backend)
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "";
export const API_BASE = `${BACKEND_URL}/api`;

// Each role has its own panel and its own saved login. An admin login opens every panel.
export const PANELS = { admin: "/admin", registration: "/register-panel", judge: "/judge" };
const tokenKey = (role) => `ccms_token_${role}`;
export const getToken = (role) => localStorage.getItem(tokenKey(role));
export const setToken = (role, token) => localStorage.setItem(tokenKey(role), token);
export const clearToken = (role) => localStorage.removeItem(tokenKey(role));
export const currentPanel = () => Object.keys(PANELS).find((role) => window.location.pathname.startsWith(PANELS[role]));
/** Whose login is used on this page: admin if there is one, otherwise the panel's own role. */
export const sessionRole = () => (getToken("admin") ? "admin" : currentPanel());
localStorage.removeItem("ccms_token"); // the old session shared by all panels

const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use((config) => {
  const token = currentPanel() && getToken(sessionRole());
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      if (currentPanel()) clearToken(sessionRole());
    }
    return Promise.reject(err);
  }
);

export function apiErrorMessage(err) {
  const d = err?.response?.data?.detail;
  if (!d) return err?.message || "Something went wrong";
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((e) => e?.msg || JSON.stringify(e)).join(", ");
  return typeof d === "object" ? JSON.stringify(d) : String(d);
}

export default api;
