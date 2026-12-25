/**
 * HTTP client aligned with bounty_board_backend (NestJS + PostgreSQL + JWT).
 * When REACT_APP_API_URL is configured, requests target the live API with Bearer JWT auth.
 * When unset (e.g. standalone Vercel preview), callers fall back cleanly to localStorage state.
 */

const REQUEST_TIMEOUT_MS = 6000;

export function getApiBaseUrl() {
  const raw = process.env.REACT_APP_API_URL || "";
  return raw.trim().replace(/\/+$/, "");
}

export function isBackendConfigured() {
  return getApiBaseUrl().length > 0;
}

export function getStoredToken() {
  return localStorage.getItem("token") || sessionStorage.getItem("token") || "";
}

export function hasRealJwtToken() {
  const token = getStoredToken();
  return Boolean(token && !token.startsWith("mock-token-"));
}

export class ApiError extends Error {
  constructor(message, { status = 0, isNetworkError = false, details = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.isNetworkError = isNetworkError;
    this.details = details;
  }
}

export async function apiRequest(path, { method = "GET", body, auth = false, headers = {} } = {}) {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError("Backend URL is not configured", { isNetworkError: true });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const reqHeaders = { ...headers };
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isFormData && !reqHeaders["Content-Type"]) {
    reqHeaders["Content-Type"] = "application/json";
  }
  if (auth) {
    const token = getStoredToken();
    if (token) {
      reqHeaders.Authorization = `Bearer ${token}`;
    }
  }

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: reqHeaders,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
      signal: controller.signal,
    });

    const contentType = res.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await res.json().catch(() => null)
      : await res.text().catch(() => null);

    if (!res.ok) {
      const msg =
        (data && (Array.isArray(data.message) ? data.message.join(", ") : data.message)) ||
        `Request failed with status ${res.status}`;
      throw new ApiError(msg, { status: res.status, details: data });
    }
    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(err.message || "Network error contacting API", { isNetworkError: true });
  } finally {
    clearTimeout(timer);
  }
}

export function buildQueryString(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null && item !== "") {
          search.append(key, String(item));
        }
      });
    } else {
      search.append(key, String(value));
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export const authApi = {
  register({ firstName, lastName, email, username, password }) {
    return apiRequest("/auth/register", {
      method: "POST",
      body: { firstName, lastName, email, username, password },
    });
  },
  login(email, password) {
    return apiRequest("/auth/login", {
      method: "POST",
      body: { email, password },
    });
  },
  verifyEmail(token) {
    return apiRequest(`/auth/verify-email${buildQueryString({ token })}`);
  },
  resendVerification(email) {
    return apiRequest("/auth/resend-verification", {
      method: "POST",
      body: { email },
    });
  },
  forgotPassword(email) {
    return apiRequest("/auth/forgot-password", {
      method: "POST",
      body: { email },
    });
  },
  resetPassword(token, newPassword) {
    return apiRequest("/auth/reset-password", {
      method: "POST",
      body: { token, newPassword },
    });
  },
};

export const bountyApi = {
  list(filters = {}) {
    return apiRequest(`/bounties${buildQueryString(filters)}`);
  },
  getById(id) {
    return apiRequest(`/bounties/${encodeURIComponent(id)}`);
  },
  create(formData) {
    return apiRequest("/bounties", {
      method: "POST",
      body: formData,
      auth: true,
    });
  },
  apply(bountyId) {
    return apiRequest(`/bounties/${encodeURIComponent(bountyId)}/apply`, {
      method: "POST",
      auth: true,
    });
  },
};

export const profileApi = {
  updatePersonal(payload) {
    return apiRequest("/profile/personal", {
      method: "PATCH",
      body: payload,
      auth: true,
    });
  },
  updateProfile(payload) {
    return apiRequest("/profile/profile", {
      method: "PATCH",
      body: payload,
      auth: true,
    });
  },
  updateContact(payload) {
    return apiRequest("/profile/contact", {
      method: "PATCH",
      body: payload,
      auth: true,
    });
  },
};

export const metricsApi = {
  landingStats() {
    return apiRequest("/metrics/landing-stats");
  },
  health() {
    return apiRequest("/health");
  },
};
