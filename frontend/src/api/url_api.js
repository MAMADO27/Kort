import { apiRequest, ApiError } from "./client.js";

/**
 * @typedef {{ url: string, customAlias?: string }} ShortenRequest
 * @typedef {{ shortUrl: string, code: string }} ShortenResponse
 * @typedef {{ index: number, status: "created", code: string } | { index: number, status: "failed", error: string }} BulkResultItem
 * @typedef {{ urls: string[] }} BulkRequest
 * @typedef {{ "x-api-key": string }} BulkRequestHeaders
 * @typedef {{ total: number, created: number, failed: number, result: BulkResultItem[] }} BulkResponse
 * @typedef {{ error?: string }} BulkErrorResponse
 * @typedef {{ position: number, destination: string, succeeded: true, shortUrl: string } | { position: number, destination: string, succeeded: false, shortUrl: null, failureMessage: string }} BulkOutcome
 * @typedef {{ totalCount: number, createdCount: number, failedCount: number, items: BulkOutcome[] }} BulkShortenResult
 * @typedef {{ id: string, shortCode: string, longUrl: string, clicks: number, isActive: boolean, createdAt: string, expiresAt?: string | null }} LinkResponse
 * @typedef {{ urls: LinkResponse[] }} LinksResponse
 * @typedef {{ isActive: boolean }} UpdateLinkRequest
 * @typedef {{ code: string, destination: string, shortUrl: string }} ShortLink
 * @typedef {{ linkId: string, code: string, destination: string, clickCount: number, active: boolean, createdOn: string, expiresOn: string | null, shortUrl: string }} UserLink
 * @typedef {null} DeleteLinkResponse
 */

export function getPublicShortUrl(code) {
  return `/${code}`;
}

/**
 * @param {string} destination
 * @param {string} [alias]
 * @returns {Promise<ShortLink>}
 */
export async function shortenUrl(destination, alias, idempotencyKey) {
  /** @type {ShortenRequest} */
  const body = alias
    ? { url: destination, customAlias: alias }
    : { url: destination };
  /** @type {ShortenResponse} */
  const response = await apiRequest("/api/shorten", {
    method: "POST",
    body,
    headers: { "Idempotency-Key": idempotencyKey },
  });
  return {
    code: response.code,
    destination,
    shortUrl: response.shortUrl,
  };
}

/**
 * @param {string[]} urls
 * @param {string} apiKey
 * @returns {Promise<BulkShortenResult>}
 */
export async function shortenBulk(urls, apiKey) {
  /** @type {BulkRequest} */
  const body = { urls };
  /** @type {BulkRequestHeaders} */
  const headers = { "x-api-key": apiKey };
  /** @type {BulkResponse | BulkErrorResponse} */
  const response = await apiRequest("/api/shorten/bulk", {
    method: "POST",
    body,
    headers,
    acceptStatuses: [400],
    skipAuthRefresh: true,
    skipAuthToken: true,
  });
  if (response && !Array.isArray(response.results) && typeof response.error === "string") {
    throw new ApiError({
      status: 400,
      message: response.error,
    });
  }
  if (
    !response ||
    !Array.isArray(response.results) ||
    !Number.isInteger(response.total) ||
    !Number.isInteger(response.created) ||
    !Number.isInteger(response.failed)
  ) {
    throw new ApiError({
      status: 502,
      message: "The server returned an invalid batch response.",
    });
  }
  const items = response.results.map((item) => {
    const destination = urls[item.index];
    if (!Number.isInteger(item.index) || typeof destination !== "string") {
      throw new ApiError({
        status: 502,
        message: "The server returned a result with an invalid URL position.",
      });
    }
    if (item.status === "created" && typeof item.code === "string") {
      return {
        position: item.index,
        destination,
        succeeded: true,
        shortUrl: item.shortUrl,
      };
    }
    if (item.status === "failed" && typeof item.error === "string") {
      return {
        position: item.index,
        destination,
        succeeded: false,
        shortUrl: null,
        failureMessage: item.error,
      };
    }
    throw new ApiError({
      status: 502,
      message: "The server returned an invalid result item.",
    });
  });
  return {
    totalCount: response.total,
    createdCount: response.created,
    failedCount: response.failed,
    items,
  };
}

/** @returns {Promise<UserLink[]>} */
export async function listLinks() {
  const response = await apiRequest("/api/urls");
  return response.items.map((item) => ({
    linkId: item.code,
    code: item.code,
    destination: item.longUrl,
    clickCount: item.clickCount,
    active: item.isActive,
    createdOn: item.createdAt,
    expiresOn: item.expiresAt || null,
    shortUrl: item.shortUrl,
  })).sort((first, second) => Date.parse(second.createdOn) - Date.parse(first.createdOn));
}

/**
 * @param {string} id
 * @param {boolean} active
 * @returns {Promise<UserLink>}
 */
export async function updateLink(id, active) {
  /** @type {UpdateLinkRequest} */
  const body = { isActive: active };
  /** @type {LinkResponse} */
  const response = await apiRequest(`/api/urls/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body,
  });
  return {
    linkId: response.code,
    code: response.code,
    destination: response.longUrl,
    clickCount: response.clickCount,
    active: response.isActive,
    createdOn: response.createdAt,
    expiresOn: response.expiresAt || null,
    shortUrl: response.shortUrl,
  };
}

/** @param {string} id @returns {Promise<DeleteLinkResponse>} */
export function deleteLink(id) {
  return apiRequest(`/api/urls/${encodeURIComponent(id)}`, { method: "DELETE" });
}
