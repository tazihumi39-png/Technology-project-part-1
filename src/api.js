import { useCallback, useEffect, useRef, useState } from "react";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export async function request(path, options = {}) {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json.data;
}

// All data comes from one route: GET /api/data
// Pages that load at the same moment share one request.
let lastLoad = { time: 0, promise: null };
export function getAllData() {
  const now = Date.now();
  if (!lastLoad.promise || now - lastLoad.time > 1500) {
    lastLoad = { time: now, promise: request("/data") };
    lastLoad.promise.catch(() => { lastLoad = { time: 0, promise: null }; });
  }
  return lastLoad.promise;
}

// Which part of /api/data each page needs
const dataParts = {
  "/readings/latest": (d) => d.latest,
  "/readings/today": (d) => d.today,
  "/readings/by-location": (d) => d.byLocation,
  "/telemetry": (d) => d.telemetry,
  "/map/points": (d) => d.map,
  "/alerts": (d) => d.alerts,
  "/missions": (d) => d.missions,
  "/profile/altitude": (d) => d.altitudeProfile,
};

function load(path) {
  if (path.startsWith("/readings?range=")) {
    const range = path.split("=")[1];
    return getAllData().then((d) => d.readings[range]);
  }
  if (dataParts[path]) return getAllData().then(dataParts[path]);
  return request(path);
}

export const api = {
  telemetry: () => getAllData().then((d) => d.telemetry),
  updateAlert: () => Promise.resolve(),
  createMission: (mission) => request("/missions", { method: "POST", body: mission }),
  signup: (form) => request("/auth/signup", { method: "POST", body: form }),
  login: (form) => request("/auth/login", { method: "POST", body: form }),
  me: () => request("/auth/me"),
  getUsers: () => request("/auth/users"),
  changeRole: (id, role) => request(`/auth/users/${id}/role`, { method: "PATCH", body: { role } }),
  deleteUser: (id) => request(`/auth/users/${id}`, { method: "DELETE" }),
  changePassword: (form) => request("/auth/password", { method: "PATCH", body: form }),
};

export function useApi(path, fallback, { interval } = {}) {
  const [state, setState] = useState({ data: fallback, live: false, loading: true });
  const fallbackRef = useRef(fallback);
  useEffect(() => { fallbackRef.current = fallback; });

  const reload = useCallback(() => load(path)
    .then((data) => setState({ data, live: true, loading: false }))
    .catch(() => setState({ data: fallbackRef.current, live: false, loading: false })), [path]);

  useEffect(() => {
    const first = setTimeout(reload, 0);
    const id = interval ? setInterval(reload, interval) : null;
    return () => { clearTimeout(first); if (id) clearInterval(id); };
  }, [reload, interval]);

  return { ...state, reload };
}

export function useBackendStatus() {
  const [online, setOnline] = useState(null);
  useEffect(() => {
    let alive = true;
    const check = () => getAllData().then(() => alive && setOnline(true)).catch(() => alive && setOnline(false));
    check();
    const id = setInterval(check, 10000);
    return () => { alive = false; clearInterval(id); };
  }, []);
  return online;
}