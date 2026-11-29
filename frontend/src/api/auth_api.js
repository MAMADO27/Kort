import { apiRequest } from "./client.js";

/**
 * @typedef {{ name: string, email: string, password: string }} RegisterRequest
 * @typedef {{ email: string, password: string }} LoginRequest
 * @typedef {{ id: string, email: string, name: string, createdAt: string }} AuthUser
 * @typedef {{ accessToken: string, user?: AuthUser }} SessionResponse
 * @typedef {{ accessToken: string }} RefreshResponse
 * @typedef {{ token: string, user: { id: string, email: string, name: string } | null }} AuthSession
 * @typedef {{ token: string }} RefreshedSession
 */

/** @param {RegisterRequest} input @returns {Promise<AuthSession>} */
export async function registerAccount(input) {
  /** @type {SessionResponse} */
  const response = await apiRequest("/api/auth/register", {
    method: "POST",
    body: input,
    skipAuthRefresh: true,
  });
  return {
    token: response.accessToken,
    user: response.user
      ? {
          id: response.user.id,
          email: response.user.email,
          name: response.user.name,
        }
      : null,
  };
}

/** @param {LoginRequest} input @returns {Promise<AuthSession>} */
export async function loginAccount(input) {
  /** @type {SessionResponse} */
  const response = await apiRequest("/api/auth/login", {
    method: "POST",
    body: input,
    skipAuthRefresh: true,
  });
  return {
    token: response.accessToken,
    user: response.user
      ? {
          id: response.user.id,
          email: response.user.email,
          name: response.user.name,
        }
      : null,
  };
}

/** @returns {Promise<RefreshedSession>} */
export async function refreshAccountSession() {
  /** @type {RefreshResponse} */
  const response = await apiRequest("/api/auth/refresh", {
    method: "POST",
    skipAuthRefresh: true,
  });
  return { token: response.accessToken };
}

/** @returns {Promise<null>} */
export function logoutAccount() {
  return apiRequest("/api/auth/logout", {
    method: "POST",
    skipAuthRefresh: true,
  });
}

export function getCurrentAccount() {
  return apiRequest("/api/auth/me");
}

export function logoutAccountEverywhere() {
  return apiRequest("/api/auth/logout-all", {
    method: "POST",
  });
}
