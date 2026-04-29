const DEFAULT_PORTS = [5000, 5001, 5002, 5003];

const getApiBases = () => {
  const fromEnv = import.meta.env.VITE_API_URL;
  const fromCache = localStorage.getItem("planner_api_base");
  const defaults = DEFAULT_PORTS.map((port) => `http://localhost:${port}/api`);
  return [...new Set([fromEnv, fromCache, ...defaults].filter(Boolean))];
};

const parseResponse = async (response) => {
  if (response.status === 204) return null;
  return response.json();
};

const request = async (path, options = {}, token) => {
  const bases = getApiBases();
  let lastError = null;

  for (const base of bases) {
    try {
      const response = await fetch(`${base}${path}`, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        ...options
      });

      if (response.ok) {
        localStorage.setItem("planner_api_base", base);
        return parseResponse(response);
      }

      let message = "Request failed";
      try {
        const data = await response.json();
        if (data.message) message = data.message;
      } catch {
        // Ignore parse errors and keep generic message.
      }

      const error = new Error(message);
      error.status = response.status;

      if (response.status === 404) {
        lastError = error;
        continue;
      }

      throw error;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error("Could not connect to backend API.");
};

export const api = {
  register: (payload) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  getMe: (token) => request("/auth/me", {}, token),

  getDashboard: (hoursPerDay = 3, token) =>
    request(`/dashboard?hoursPerDay=${hoursPerDay}`, {}, token),

  getSubjects: (token) => request("/subjects", {}, token),
  createSubject: (payload, token) =>
    request("/subjects", { method: "POST", body: JSON.stringify(payload) }, token),
  updateSubject: (id, payload, token) =>
    request(`/subjects/${id}`, { method: "PUT", body: JSON.stringify(payload) }, token),
  deleteSubject: (id, token) => request(`/subjects/${id}`, { method: "DELETE" }, token),

  getTasks: (token) => request("/tasks", {}, token),
  createTask: (payload, token) =>
    request("/tasks", { method: "POST", body: JSON.stringify(payload) }, token),
  updateTask: (id, payload, token) =>
    request(`/tasks/${id}`, { method: "PUT", body: JSON.stringify(payload) }, token),
  updateTaskStatus: (id, status, token) =>
    request(`/tasks/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status })
    }, token),
  deleteTask: (id, token) => request(`/tasks/${id}`, { method: "DELETE" }, token),

  getSessions: (token) => request("/sessions", {}, token),
  createSession: (payload, token) =>
    request("/sessions", { method: "POST", body: JSON.stringify(payload) }, token),
  deleteSession: (id, token) => request(`/sessions/${id}`, { method: "DELETE" }, token),

  getAnalytics: (token) => request("/analytics", {}, token),
  getPlan: (hoursPerDay = 3, token) => request(`/plan?hoursPerDay=${hoursPerDay}`, {}, token),

  generateWeekTasks: (token) => request("/automation/generate-week", { method: "POST" }, token),
  quickSession: (payload, token) =>
    request("/automation/quick-session", { method: "POST", body: JSON.stringify(payload) }, token)
};
