import { apiRequest } from "./client.js";

/**
 * @typedef {{ id: string, prefix: string, createdAt: string, revokedAt: string | null }} ApiKeyResponse
 * @typedef {{ keys: ApiKeyResponse[] }} ApiKeyListResponse
 * @typedef {{ id: string, prefix: string, createdAt: string, revokedAt: string | null }} ApiKey
 */

/** @returns {Promise<ApiKey[]>} */
export async function listApiKeys() {
  /** @type {ApiKeyListResponse} */
  const response = await apiRequest("/api/keys");
  return response.keys.map((item) => ({
    id: item.id,
    prefix: item.prefix,
    createdAt: item.createdAt,
    revokedAt: item.revokedAt,
  }));
}
