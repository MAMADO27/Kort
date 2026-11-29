import { apiRequest } from "./client.js";

/**
 * @typedef {{ date: string, count: number }} DailyClicksResponse
 * @typedef {{ country: string | null, _count: number }} CountryClicksResponse
 * @typedef {{ device: string | null, _count: number }} DeviceClicksResponse
 * @typedef {{ browser: string | null, _count: number }} BrowserClicksResponse
 * @typedef {{ totalClicks: number, clicksByDay: DailyClicksResponse[], country: CountryClicksResponse[], device: DeviceClicksResponse[], browser: BrowserClicksResponse[] }} AnalyticsResponse
 * @typedef {{ code: string }} AnalyticsRequest
 * @typedef {{ day: string, clickCount: number }} DailyClicks
 * @typedef {{ label: string, clickCount: number }} ClickBreakdown
 * @typedef {{ clickTotal: number, dailyCounts: DailyClicks[], countryCounts: ClickBreakdown[], deviceCounts: ClickBreakdown[], browserCounts: ClickBreakdown[] }} LinkAnalytics
 */

/** @param {AnalyticsRequest["code"]} code @returns {Promise<LinkAnalytics>} */
export async function getLinkAnalytics(code) {
  /** @type {AnalyticsResponse} */
  const response = await apiRequest(`/api/analytics/${encodeURIComponent(code)}`);
  return {
    clickTotal: response.totalClicks,
    dailyCounts: response.clicksByDay.map((item) => ({
      day: item.date,
      clickCount: item.count,
    })),
    countryCounts: response.country.map((item) => ({
      label: item.country || "Unknown",
      clickCount: item._count,
    })),
    deviceCounts: response.device.map((item) => ({
      label: item.device || "Unknown",
      clickCount: item._count,
    })),
    browserCounts: response.browser.map((item) => ({
      label: item.browser || "Unknown",
      clickCount: item._count,
    })),
  };
}
