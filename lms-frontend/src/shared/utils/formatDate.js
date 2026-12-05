
export default function formatDate(date) {
  if (!date) return "-";
  return formatUtcDate(date);
}

// Added by Shweta - 2026-11-02
export const parseUtcDateTime = (value) => {
  if (!value) return null;

  const text = String(value).trim();
  const normalized = text.includes("T")
      ? text
      : text.replace(" ", "T");

  const hasTimezone =
      /[zZ]$|[+-]\d{2}:\d{2}$/.test(normalized);

  const date = new Date(
      hasTimezone ? normalized : `${normalized}Z`
  );

  return Number.isNaN(date.getTime()) ? null : date;
};

// Added by Shweta - 2026-11-02
export const formatUtcDateTime = (value, options = {}) => {
  const date = parseUtcDateTime(value);

  if (!date) return "-";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    ...options
  }).format(date);
};

export const formatUtcDate = (value, options = {}) => {
  if (!value) return "-";

  const text = String(value).trim();

  // DATE columns are calendar dates, not timestamps.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(text)
      ? new Date(`${text}T00:00:00Z`)
      : parseUtcDateTime(text);

  if (!date) return "-";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
    ...options
  }).format(date);
};

export const getUtcToday = () => {
  return new Date().toISOString().slice(0, 10);
};

// Added by Srishti Nigam - 25/Nov/2026
// Common phone number formatter for LMS pages.
// Display format: +1 XXX-XXX-XXXX
export const formatPhoneNumber = (phone) => {
  if (!phone) return "-";

  const original = String(phone).trim();
  const digits = original.replace(/\D/g, "");

  // Format 10-digit numbers with default country code +1.
  if (digits.length === 10) {
    return `+1 ${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  // Format 11-digit numbers starting with 1.
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+1 ${digits.slice(1, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
  }

  // Keep other international or unrecognized numbers unchanged.
  return original;
};
