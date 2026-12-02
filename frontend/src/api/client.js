
/**
 * @typedef {{ status: number, message: string, retryAfter: number | null }} ApiErrorDetails
 * @typedef {{ error?: string }} ErrorResponse
 */

export class ApiError extends Error {
  constructor({ status, message, retryAfter = null }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

let authHandlers = null;
let refreshPromise = null;
let currentAccessToken = null;
export function setApiAccessToken(token) {
  currentAccessToken = token;
}

export function configureAuthHandlers(handlers) {
  authHandlers = handlers;
  currentAccessToken = handlers?.getAccessToken() ?? null;
}

export function refreshSessionOnce() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refresh = async () => {
      if (!authHandlers?.refresh) {
        throw new Error("Session refresh is unavailable");
      }

      const accessToken = await authHandlers.refresh();

      if (!accessToken) {
        throw new Error("Session refresh returned no access token");
      }

      currentAccessToken = accessToken;
      authHandlers.setAccessToken(accessToken);

      return accessToken;
    };

    if (typeof navigator !== "undefined" && navigator.locks?.request) {
      return navigator.locks.request("bitly-auth-refresh", refresh);
    }

    return refresh();
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

function getRetryAfter(response) {
  const value = Number(response.headers.get("Retry-After"));
  return Number.isFinite(value) && value > 0 ? Math.ceil(value) : null;
}

async function readJson(response) {
  if (response.status === 204) return null;

  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    if (response.ok) {
      throw new ApiError({
        status: response.status,
        message: "The server returned an invalid response.",
      });
    }
    return null;
  }
}

async function request(path, options, retried) {
  const {
    skipAuthRefresh = false,
    skipAuthToken = false,
    acceptStatuses = [],
    ...fetchOptions
  } = options;

  const headers = new Headers(fetchOptions.headers || {});
  const token = currentAccessToken ?? authHandlers?.getAccessToken();

  if (token && !skipAuthToken) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (
    fetchOptions.body !== undefined &&
    !(fetchOptions.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
    fetchOptions.body = JSON.stringify(fetchOptions.body);
  }

  let response;

  try {
    response = await fetch(path, {
      ...fetchOptions,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError({
      status: 0,
      message: "Something went wrong. Please try again.",
    });
  }

  const sentToken = headers.has("Authorization");

  if (
    response.status === 401 &&
    sentToken &&
    !skipAuthRefresh &&
    !retried &&
    authHandlers
  ) {
    try {
      await refreshSessionOnce();
      return request(path, options, true);
    } catch (error) {
      currentAccessToken = null;
      authHandlers.fullLogout?.();
      throw error;
    }
  }

  const data = await readJson(response);

  if (!response.ok) {
    if (acceptStatuses.includes(response.status)) return data;

    /** @type {ErrorResponse} */
    const body = data || {};

    throw new ApiError({
      status: response.status,
      message: body.error || `Request failed (${response.status})`,
      retryAfter: response.status === 429 ? getRetryAfter(response) : null,
    });
  }

  return data;
}

export function apiRequest(path, options = {}) {
  return request(path, options, false);
}
