
import React from "react";

export default function ExecutiveMetricCard({
    label,
    value,
    helper,
    icon = "•",
    tone = "blue"
}) {
    return (
        <div className={`hr-stat-card hr-stat-${tone}`}>
            <div className="hr-stat-top">
                <span>{label}</span>
                <span className="hr-stat-icon">{icon}</span>
            </div>

            <strong>{value ?? "—"}</strong>

            {helper && <small>{helper}</small>}
        </div>
    );
}
