import { apiRequest } from "./client.js";

/**
 * @typedef {{
 *   name: string,
 *   prefix: string,
 *   createdAt: string,
 *   expiresAt: string | null,
 *   lastUsedAt: string | null,
 *   revokedAt: string | null
 * }} ApiKey
 * @typedef {{ items: ApiKey[] }} ApiKeyListResponse
 * @typedef {{
 *   name: string,
 *   prefix: string,
 *   key: string,
 *   createdAt: string,
 *   expiresAt: string
 * }} CreateApiKeyResponse
 * @typedef {{ name: string, expiresInDays: number }} CreateApiKeyRequest
 */

/**
 * @param {CreateApiKeyRequest} input
 * @returns {Promise<CreateApiKeyResponse>}
 */
export function createApiKey(input) {
  return apiRequest("/api/keys", {
    method: "POST",
    body: input,
  });
}

/** @returns {Promise<ApiKey[]>} */
export async function listApiKeys() {
  /** @type {ApiKeyListResponse} */
  const response = await apiRequest("/api/keys");
  return response.items;
}

/** @param {string} prefix */
export function revokeApiKey(prefix) {
  return apiRequest(`/api/keys/${encodeURIComponent(prefix)}`, {
    method: "DELETE",
  });
}
