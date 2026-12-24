const FALLBACK_REASON_LABELS = {
  not_configured: "API key not configured",
  timeout: "LLM request timed out",
  rate_limited: "LLM rate limit reached",
  provider_error: "LLM provider error",
  invalid_json: "LLM returned malformed JSON",
  schema_validation_failed: "LLM output failed schema validation",
};

export function formatTimestamp(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatFallbackReason(reason) {
  if (!reason) return null;
  return FALLBACK_REASON_LABELS[reason] || reason.replaceAll("_", " ");
}

export function shortenId(id) {
  if (!id) return "—";
  return id.length > 12 ? `${id.slice(0, 8)}…` : id;
}
