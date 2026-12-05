import React, { useEffect, useMemo, useState } from "react";

import managementService from "../services/managementService";
import { DonutChart, BarChart } from "./ExecutiveCharts";
import {
    formatDate,
    formatDateTime,
    getInitials,
    getErrorMessage
} from "../utils/managementFormatters";

// Added by Shweta - 2026-11-20
// Rebuilt by Shweta - 2026-11-25 : clear employee-wise interview report

const number = (value) =>
    Number(value ?? 0).toLocaleString("en-IN");

// selected / (selected + rejected)
const selectionRate = (selected, rejected) => {
    const decided = Number(selected ?? 0) + Number(rejected ?? 0);

    return decided === 0
        ? "—"
        : `${((Number(selected) / decided) * 100).toFixed(0)}%`;
};

const shortDate = (value) =>
    new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short"
    });

function StatCard({ label, value, helper, tone }) {
    return (
        <article className={`em-metric-card em-${tone}`}>
            <span className="em-metric-label">{label}</span>
            <strong>{number(value)}</strong>
            <small>{helper}</small>
        </article>
    );
}

export function EmployeeModal({ employees, initialId, onClose }) {
    const [selectedId, setSelectedId] = useState(initialId);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === "Escape") onClose();
        };

        window.addEventListener("keydown", handleKeyDown);
        return () =>
            window.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    const employee = employees.find(
        (item) => item.personId === selectedId
    );

    if (!employee) return null;

    const upcoming = employee.upcomingInterviewDetails ?? [];
    const placements = employee.placementDetails ?? [];

    const metrics = [
        ["Interviews done", employee.completedInterviewRecords, ""],
        ["Candidates interviewed", employee.uniqueCandidatesInterviewed, ""],
        ["Selected", employee.selectedInterviews, "hrs-green"],
        ["Rejected", employee.rejectedInterviews, "hrs-red"],
        ["Candidate no-shows", employee.candidateNoShows, "hrs-orange"],
        ["Result pending", employee.pendingFeedbackCount, "hrs-orange"],
        ["Upcoming interviews", employee.upcomingInterviews, "hrs-blue"],
        ["Placed (15 days)", employee.placements, "hrs-green"],
        ["Placed (all time)", employee.allTimePlacedCandidates, "hrs-green"]
    ];

    return (
        <div
            className="em-modal-backdrop"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                className="em-candidate-modal em-modal-wide"
                role="dialog"
                aria-modal="true"
                aria-labelledby="hrs-modal-title"
            >
                <header>
                    <div>
                        <span>Sales employee report</span>
                        <h2 id="hrs-modal-title">{employee.employeeName}</h2>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        ×
                    </button>
                </header>

                <div className="em-modal-body">
                    <div className="hrs-modal-top">
                        <span className="hrs-avatar">
                            {getInitials(employee.employeeName)}
                        </span>

                        <div>
                            <strong>{employee.employeeName}</strong>
                            <small>
                                {employee.employeeCode || "—"}
                                {" · "}
                                {employee.designationName || "Sales"}
                            </small>
                        </div>

                        <select
                            value={selectedId}
                            onChange={(event) =>
                                setSelectedId(Number(event.target.value))}
                            aria-label="Switch employee"
                        >
                            {employees.map((item) => (
                                <option
                                    key={item.personId}
                                    value={item.personId}
                                >
                                    {item.employeeName}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="hrs-metrics">
                        {metrics.map(([label, value, tone]) => (
                            <div key={label}>
                                <span>{label}</span>
                                <strong className={tone}>{number(value)}</strong>
                            </div>
                        ))}
                    </div>

                    <h3 className="hrs-subtitle">
                        Placements ({placements.length})
                    </h3>

                    {placements.length === 0 ? (
                        <p className="hrs-muted">
                            No confirmed placements in this period.
                        </p>
                    ) : (
                        <ul className="hrs-list">
                            {placements.map((item) => (
                                <li key={item.interviewId}>
                                    <div>
                                        <strong>{item.candidateName}</strong>
                                        <small>{item.clientCompanyName || "—"}</small>
                                    </div>
                                    <span>{formatDate(item.offerReceivedDate)}</span>
                                </li>
                            ))}
                        </ul>
                    )}

                    <h3 className="hrs-subtitle">
                        Upcoming interviews ({upcoming.length})
                    </h3>

                    {upcoming.length === 0 ? (
                        <p className="hrs-muted">
                            No interviews scheduled in the next 15 days.
                        </p>
                    ) : (
                        <ul className="hrs-list">
                            {upcoming.map((item) => (
                                <li key={item.interviewId}>
                                    <div>
                                        <strong>{item.candidateName}</strong>
                                        <small>
                                            {item.clientCompanyName || "—"}
                                            {" · "}
                                            {item.roundType || "—"}
                                        </small>
                                    </div>
                                    <span>{formatDateTime(item.scheduledStart)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </section>
        </div>
    );
}

export default function ExecutiveSalesPerformance() {

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedId, setSelectedId] = useState(null);

    useEffect(() => {
        let active = true;

        const load = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await managementService.getSalesPerformance();
                if (active) setData(response);
            } catch (err) {
                if (active) {
                    setError(
                        getErrorMessage(err, "Unable to load Sales performance.")
                    );
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        load();

        return () => {
            active = false;
        };
    }, []);

    const employees = useMemo(
        () => [...(data?.employees ?? [])].sort(
            (a, b) =>
                Number(b.completedInterviewRecords)
                - Number(a.completedInterviewRecords)
        ),
        [data]
    );

    // Totals that the response does not carry are summed per employee.
    const totals = useMemo(() => {
        const sum = (key) =>
            employees.reduce((total, item) => total + Number(item[key] ?? 0), 0);

        return {
            pendingResult: sum("pendingFeedbackCount"),
            noShows: sum("candidateNoShows"),
            upcoming: sum("upcomingInterviews")
        };
    }, [employees]);

    const outcomeSlices = [
        { label: "Selected", value: data?.totalSelectedInterviews, color: "#15966A" },
        { label: "Rejected", value: data?.totalRejectedInterviews, color: "#D63A45" },
        { label: "Candidate no-show", value: totals.noShows, color: "#E08A1E" },
        { label: "Result pending", value: totals.pendingResult, color: "#8F99A8" }
    ];

    const dailyBars = (data?.dailyActivity ?? []).map((day) => ({
        label: shortDate(day.date),
        value: Number(day.completedInterviewRecords ?? 0),
        tooltip: `${shortDate(day.date)}: ${day.completedInterviewRecords} interviews, ${day.selectedInterviews} selected`
    }));

    return (
        <section className="em-panel">

            <div className="em-panel-heading">
                <div>
                    <h2>Sales Performance</h2>
                    <p>
                        Interviews completed, results pending and
                        placements for every Sales employee.
                    </p>
                </div>

                <span className="em-period-label">
                    Latest 15 working days
                </span>
            </div>

            {loading ? (
                <div className="em-empty-state">Loading Sales performance…</div>
            ) : error ? (
                <div className="em-error">{error}</div>
            ) : (
                <>
                    <div className="em-metric-grid em-compact">
                        <StatCard
                            label="Interviews completed"
                            value={data.totalCompletedInterviewRecords}
                            helper={`${number(data.totalCandidatesInterviewed)} different candidates`}
                            tone="blue"
                        />
                        <StatCard
                            label="Selected"
                            value={data.totalSelectedInterviews}
                            helper={`${number(data.totalRejectedInterviews)} rejected`}
                            tone="green"
                        />
                        <StatCard
                            label="Placed"
                            value={data.totalPlacements}
                            helper={`${number(data.totalAllTimePlacements)} placed all time`}
                            tone="green"
                        />
                        <StatCard
                            label="Result pending"
                            value={totals.pendingResult}
                            helper="Interview done, result not entered yet"
                            tone="orange"
                        />
                        <StatCard
                            label="Upcoming interviews"
                            value={data.totalUpcomingInterviews}
                            helper="Scheduled in the next 15 days"
                            tone="purple"
                        />
                        <StatCard
                            label="Candidate no-shows"
                            value={totals.noShows}
                            helper="Candidate did not attend"
                            tone="orange"
                        />
                    </div>

                    <div className="em-chart-grid hrs-charts">
                        <div className="em-chart-card">
                            <h3>Interview Results</h3>
                            <p>Donut: what happened to the interviews</p>
                            <DonutChart
                                data={outcomeSlices}
                                size={140}
                                centerLabel="Interviews"
                                emptyText="No interview results in this period."
                            />
                        </div>

                        <div className="em-chart-card">
                            <h3>Interviews per Day</h3>
                            <p>Bar: completed interview rounds</p>
                            <BarChart
                                data={dailyBars}
                                height={120}
                                color="#3978C8"
                                emptyText="No interviews in this period."
                            />
                        </div>
                    </div>

                    <div className="hrs-table-title">
                        <h3>Employee-wise Report</h3>
                        <span>Select an employee for candidate-level details</span>
                    </div>

                    {employees.length === 0 ? (
                        <div className="em-empty-state">
                            No active Sales employees found.
                        </div>
                    ) : (
                        <div className="em-table-wrap hrs-scroll">
                            <table className="em-detail-table hrs-table">
                                <thead>
                                    <tr>
                                        <th>Employee</th>
                                        <th title="Interview rounds completed in the last 15 working days">Done</th>
                                        <th>Selected</th>
                                        <th>Rejected</th>
                                        <th title="Interview happened but result is not entered">Result pending</th>
                                        <th title="Scheduled in the next 15 days">Upcoming</th>
                                        <th title="Selected out of selected + rejected">Selection rate</th>
                                        <th title="Confirmed offers in the last 15 working days">Placed</th>
                                        <th>Placed (all time)</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {employees.map((employee) => (
                                        <tr
                                            key={employee.personId}
                                            className="hrs-row"
                                            onClick={() => setSelectedId(employee.personId)}
                                        >
                                            <td>
                                                <strong>{employee.employeeName}</strong>
                                                <small>{employee.employeeCode || "—"}</small>
                                            </td>
                                            <td>{number(employee.completedInterviewRecords)}</td>
                                            <td className="hrs-green">{number(employee.selectedInterviews)}</td>
                                            <td className="hrs-red">{number(employee.rejectedInterviews)}</td>
                                            <td className="hrs-orange">{number(employee.pendingFeedbackCount)}</td>
                                            <td className="hrs-blue">{number(employee.upcomingInterviews)}</td>
                                            <td>
                                                {selectionRate(
                                                    employee.selectedInterviews,
                                                    employee.rejectedInterviews
                                                )}
                                            </td>
                                            <td className="hrs-green">
                                                <strong>{number(employee.placements)}</strong>
                                            </td>
                                            <td>{number(employee.allTimePlacedCandidates)}</td>
                                        </tr>
                                    ))}
                                </tbody>

                                <tfoot>
                                    <tr className="hrs-total">
                                        <td>Total</td>
                                        <td>{number(data.totalCompletedInterviewRecords)}</td>
                                        <td>{number(data.totalSelectedInterviews)}</td>
                                        <td>{number(data.totalRejectedInterviews)}</td>
                                        <td>{number(totals.pendingResult)}</td>
                                        <td>{number(totals.upcoming)}</td>
                                        <td>
                                            {selectionRate(
                                                data.totalSelectedInterviews,
                                                data.totalRejectedInterviews
                                            )}
                                        </td>
                                        <td>{number(data.totalPlacements)}</td>
                                        <td>{number(data.totalAllTimePlacements)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    )}

                    <p className="hrs-footnote">
                        Reporting period {formatDate(data.fromDate)} –{" "}
                        {formatDate(data.toDate)} ·{" "}
                        {number(data.totalSalesEmployees)} active Sales employees.
                        Placed = confirmed offers.
                    </p>
                </>
            )}

            {selectedId != null && (
                <EmployeeModal
                    employees={employees}
                    initialId={selectedId}
                    onClose={() => setSelectedId(null)}
                />
            )}
        </section>
    );
}