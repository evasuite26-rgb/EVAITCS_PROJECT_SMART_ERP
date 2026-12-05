
 // Added by Shweta - 2026-11-18

export const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(`${value}`.length === 10
        ? `${value}T00:00:00`
        : value
    );

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    }).format(date);
};

export const formatDateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    }).format(date);
};

export const formatScore = (value) => {
    if (value === null || value === undefined || value === "") {
        return "Pending";
    }

    const number = Number(value);
    return Number.isFinite(number) ? `${number.toFixed(2)}%` : "—";
};

export const titleCase = (value) => {
    if (!value) return "—";

    return String(value)
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

export const getErrorMessage = (error, fallback = "Something went wrong.") => {
    const data = error?.response?.data;

    if (typeof data === "string" && data.trim()) return data;

    return (
        data?.message ||
        data?.error ||
        data?.detail ||
        error?.message ||
        fallback
    );
};

export const getPageContent = (response) => {
    if (Array.isArray(response)) return response;
    return Array.isArray(response?.content) ? response.content : [];
};

export const getInitials = (name) => {
    if (!name) return "HR";

    return String(name)
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || "")
        .join("");
};
