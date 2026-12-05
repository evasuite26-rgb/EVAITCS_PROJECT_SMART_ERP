import { formatUtcDate } from "../../shared/utils/formatDate";

export const formatDate = (date) => {
    if (!date) return "-";
    return formatUtcDate(date);
};