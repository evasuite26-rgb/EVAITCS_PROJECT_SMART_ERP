export const LEAD_STATUS = [
  "NEW",
  "CONTACTED",
  "INTERESTED",
  "NOT_INTERESTED",
  "CALLBACK",
  "NO_RESPONSE",
  "INSERTED",
  "CONVERTED",
  "CLOSED",
];

export const PRIORITIES = ["HOT", "WARM", "COLD"];

export const FOLLOWUP_TYPES = ["CALL", "EMAIL", "SMS"];

export const ROLES = {
  ADMIN: "ADMIN",
  COUNSELLOR: "COUNSELLOR",
  // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
  COUNSELLOR_TEAM_LEAD: "COUNSELLOR_TEAM_LEAD",
};

// Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
// COUNSELLOR_TEAM_LEAD has the same access as COUNSELLOR.
export const isCounsellorRole = (role) =>
  role === "COUNSELLOR" || role === "COUNSELLOR_TEAM_LEAD";
