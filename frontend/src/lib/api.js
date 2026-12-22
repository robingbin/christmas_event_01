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

// Shown when the server can't be reached (Wi-Fi drop, app restarting).
export const OFFLINE_MESSAGE = "இணைப்பு இல்லை. சில நொடிகள் காத்திருந்து மீண்டும் முயற்சிக்கவும்.";

export function apiErrorMessage(err) {
  const status = err?.response?.status;
  // No answer at all, or the gateway answered for a server that is down
  if ((err?.isAxiosError && !err.response) || [502, 503, 504].includes(status)) return OFFLINE_MESSAGE;
  const d = err?.response?.data?.detail;
  if (!d) return status >= 500 ? "ஏதோ தவறு நடந்தது. மீண்டும் முயற்சிக்கவும்." : err?.message || "Something went wrong";
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((e) => e?.msg || JSON.stringify(e)).join(", ");
  return typeof d === "object" ? JSON.stringify(d) : String(d);
}

export default api;
