import { useEffect, useState } from "react";
import ProgramTable from "../components/ProgramTable";
import { getAllPrograms, deleteProgram } from "../services/programService";
import "../styles/program.css";
import { useNavigate } from "react-router-dom";
export default function ProgramListPage() {
    const [allPrograms, setAllPrograms] = useState([]);
    const [filteredPrograms, setFilteredPrograms] = useState([]);
    const [activeFilter, setActiveFilter] = useState("ALL");
    const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();
    const loadPrograms = async () => {
        try {
            setLoading(true);
            setError("");
            const res = await getAllPrograms();
            const data = Array.isArray(res.data) ? res.data : res.data?.content || [];
            setAllPrograms(data);
            setStats({
                total: data.length,
                active: data.filter(p => p.isActive).length,
                inactive: data.filter(p => !p.isActive).length
            });
            setFilteredPrograms(
                activeFilter === "ACTIVE"
                    ? data.filter(p => p.isActive)
                    : activeFilter === "INACTIVE"
                        ? data.filter(p => !p.isActive)
                        : data
            );
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || "Failed to load programs.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPrograms();
    }, []);

    const handleFilterChange = (filter) => {
        setActiveFilter(filter);
        setFilteredPrograms(
            filter === "ACTIVE"
                ? allPrograms.filter(p => p.isActive)
                : filter === "INACTIVE"
                    ? allPrograms.filter(p => !p.isActive)
                    : allPrograms
        );
    };

    const handleDeleteProgram = async (programId) => {
        try {
            await deleteProgram(programId);
            await loadPrograms();
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.message || "Failed to deactivate program.");
        }
    };

    if (loading) return <div className="program-page-state">Loading programs...</div>;

    return (
        <div className="program-layout">
            <div className="program-main">
                <div className="program-content">


                        <div className="program-page-header">
                            <div>
                                <h2>Program Management</h2>
                                <p>Create, manage and configure program curriculums.</p>
                            </div>

                            <button
                                type="button"
                                className="primary-button"
                                onClick={() => navigate("/admin/programs/create")}
                            >
                                + Create Program
                            </button>
                        </div>


                    {error && <div className="program-error">{error}</div>}

                    <div className="program-stats">
                        {[
                            ["ALL", "Total Programs", stats.total, "blue"],
                            ["ACTIVE", "Active Programs", stats.active, "green"],
                            ["INACTIVE", "Inactive Programs", stats.inactive, "red"]
                        ].map(([key, label, value, tone]) => (
                            <button
                                key={key}
                                className={`program-stat-card ${tone} ${activeFilter === key ? "selected" : ""}`}
                                onClick={() => handleFilterChange(key)}
                            >
                                <span>{label}</span>
                                <strong>{value}</strong>
                                <small>{activeFilter === key ? "Active View" : "Click to filter"}</small>
                            </button>
                        ))}
                    </div>

                    <div className="program-list-heading">
                        <div>
                            <h3>
                                {activeFilter === "ALL"
                                    ? "All Programs"
                                    : activeFilter === "ACTIVE"
                                        ? "Active Programs"
                                        : "Inactive Programs"}
                            </h3>
                            <p>Showing {filteredPrograms.length} entries</p>
                        </div>
                    </div>

                    <ProgramTable
                        programs={filteredPrograms}
                        onDeleteProgram={handleDeleteProgram}
                    />
                </div>
            </div>
        </div>
    );
}
