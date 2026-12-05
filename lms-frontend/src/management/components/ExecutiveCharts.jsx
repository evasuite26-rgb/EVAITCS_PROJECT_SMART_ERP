import React from "react";

// Added by Shweta - 2026-11-24
// Lightweight charts (pure SVG / CSS) - no extra library needed.

export const CHART_COLORS = [
    "#3978C8",
    "#15966A",
    "#E08A1E",
    "#7B57C9",
    "#D63A45",
    "#1AA3B8",
    "#C2569B",
    "#8F99A8"
];

// Excellent = green, Good = blue, Average = orange, Poor = red
export const PERFORMANCE_LEVELS = {
    EXCELLENT: { label: "Excellent", color: "#15966A" },
    GOOD: { label: "Good", color: "#3978C8" },
    AVERAGE: { label: "Average", color: "#E08A1E" },
    POOR: { label: "Poor", color: "#D63A45" },
    UNSCORED: { label: "Not scored", color: "#8F99A8" }
};

const fmt = (value) =>
    Number(value ?? 0).toLocaleString("en-IN");

/* ------------------------------------------------------------------ */
/* Donut / Pie                                                         */
/* ------------------------------------------------------------------ */

/**
 * data: [{ label, value, color? }]
 * variant: "donut" (default) | "pie"
 */
export function DonutChart({
    data,
    variant = "donut",
    size = 150,
    centerValue,
    centerLabel,
    emptyText = "No data available."
}) {
    const items = (data ?? [])
        .map((item, index) => ({
            ...item,
            value: Number(item.value ?? 0),
            color: item.color || CHART_COLORS[index % CHART_COLORS.length]
        }))
        .filter((item) => item.value > 0);

    const total = items.reduce((sum, item) => sum + item.value, 0);

    if (total === 0) {
        return <div className="em-empty-state">{emptyText}</div>;
    }

    const isPie = variant === "pie";
    const stroke = isPie ? size / 2 : size * 0.17;
    const radius = isPie ? size / 4 : (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;

    let offset = 0;

    return (
        <div className="em-donut">
            <div className="em-donut-figure" style={{ width: size, height: size }}>
                <svg
                    width={size}
                    height={size}
                    viewBox={`0 0 ${size} ${size}`}
                    role="img"
                >
                    <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
                        {items.map((item) => {
                            const length = (item.value / total) * circumference;
                            const circle = (
                                <circle
                                    key={item.label}
                                    cx={size / 2}
                                    cy={size / 2}
                                    r={radius}
                                    fill="none"
                                    stroke={item.color}
                                    strokeWidth={stroke}
                                    strokeDasharray={`${length} ${circumference - length}`}
                                    strokeDashoffset={-offset}
                                >
                                    <title>
                                        {`${item.label}: ${fmt(item.value)} (${((item.value / total) * 100).toFixed(1)}%)`}
                                    </title>
                                </circle>
                            );

                            offset += length;
                            return circle;
                        })}
                    </g>
                </svg>

                {!isPie && (
                    <div className="em-donut-center">
                        <strong>{centerValue ?? fmt(total)}</strong>
                        <span>{centerLabel ?? "Total"}</span>
                    </div>
                )}
            </div>

            <ul className="em-donut-legend">
                {items.map((item) => (
                    <li key={item.label}>
                        <i style={{ background: item.color }} />
                        <span>{item.label}</span>
                        <strong>{fmt(item.value)}</strong>
                        <small>
                            {((item.value / total) * 100).toFixed(0)}%
                        </small>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* Vertical bar chart                                                  */
/* ------------------------------------------------------------------ */

/**
 * data: [{ label, value, color?, tooltip? }]
 * Values are drawn against `max` (default = largest value).
 */
export function BarChart({
    data,
    max,
    height = 150,
    color = "#3978C8",
    format = fmt,
    emptyText = "No data available."
}) {
    const items = data ?? [];

    if (items.length === 0) {
        return <div className="em-empty-state">{emptyText}</div>;
    }

    const top = Math.max(
        1,
        max ?? Math.max(...items.map((item) => Number(item.value ?? 0)))
    );

    return (
        <div className="em-bar-chart" style={{ "--em-chart-height": `${height}px` }}>
            {items.map((item) => {
                const value = Number(item.value ?? 0);

                return (
                    <div
                        className="em-bar-col"
                        key={item.label}
                        title={item.tooltip ?? `${item.label}: ${format(value)}`}
                    >
                        <span className="em-bar-value">{format(value)}</span>

                        <div className="em-bar-plot">
                            <div
                                className="em-bar-fill"
                                style={{
                                    height: `${Math.min(100, (value / top) * 100)}%`,
                                    background: item.color || color
                                }}
                            />
                        </div>

                        <span className="em-bar-label">{item.label}</span>
                    </div>
                );
            })}
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* Horizontal bars (label - bar - value)                               */
/* ------------------------------------------------------------------ */

export function HorizontalBars({
    data,
    color = "#3978C8",
    format = fmt,
    emptyText = "No data available."
}) {
    const items = data ?? [];

    if (items.length === 0) {
        return <div className="em-empty-state">{emptyText}</div>;
    }

    const top = Math.max(
        1,
        ...items.map((item) => Number(item.value ?? 0))
    );

    return (
        <div className="em-hbars">
            {items.map((item) => {
                const value = Number(item.value ?? 0);

                return (
                    <div className="em-hbar-row" key={item.label}>
                        <span className="em-hbar-label" title={item.label}>
                            {item.label}
                        </span>

                        <span className="em-hbar-track">
                            <span
                                style={{
                                    width: `${(value / top) * 100}%`,
                                    background: item.color || color
                                }}
                            />
                        </span>

                        <strong>{format(value)}</strong>
                    </div>
                );
            })}
        </div>
    );
}