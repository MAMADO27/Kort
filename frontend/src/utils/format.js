export function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatRetryMessage(seconds) {
  return seconds
    ? `Too many requests. Try again in ${seconds} seconds.`
    : "Too many requests. Try again shortly.";
}

export function getErrorMessage(error) {
  if (error?.status === 429) return formatRetryMessage(error.retryAfter);
  if (!error?.status || error.status >= 500) {
    return "Something went wrong. Please try again.";
  }
  return error.message || "Request failed.";
}
