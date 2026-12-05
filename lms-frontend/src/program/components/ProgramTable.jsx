import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function ProgramTable({ programs, onDeleteProgram }) {
    const navigate = useNavigate();
    const [activeDropdown, setActiveDropdown] = useState(null);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const close = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setActiveDropdown(null);
            }
        };
        document.addEventListener("mousedown", close);
        return () => document.removeEventListener("mousedown", close);
    }, []);

    const handleDelete = (id) => {
        setActiveDropdown(null);
        if (window.confirm("Are you sure you want to deactivate this program?")) {
            onDeleteProgram?.(id);
        }
    };

    if (!programs?.length) {
        return (
            <div className="table-empty">
                <h3>No Programs Found</h3>
                <p>Create a new program to see it here.</p>
            </div>
        );
    }

    return (
        <div className="table-container">
            <table className="program-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Program</th>
                        <th>Code</th>
                        <th>Duration</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody ref={dropdownRef}>
                    {programs.map(program => (
                        <tr key={program.programId}>
                            <td className="td-id">#{program.programId}</td>
                            <td className="td-name">{program.programName}</td>
                            <td><span className="code-badge">{program.programCode}</span></td>
                            <td className="td-duration">
                                {program.durationValue ?? program.durationMonths} {program.durationType || "MONTH"}
                            </td>
                            <td>
                                <span className={program.isActive ? "status-active" : "status-inactive"}>
                                    {program.isActive ? "Active" : "Inactive"}
                                </span>
                            </td>
                            <td className="action-cell">
                                <button
                                    className="curriculum-btn"
                                    onClick={() => navigate(`/admin/programs/${program.programId}/curriculums`)}
                                >
                                    Curriculum
                                </button>
                                <button
                                    className="launch-batch-btn"
                                    disabled={!program.isActive}
                                    onClick={() => navigate(`/admin/batches/create?programId=${program.programId}`)}
                                >
                                    Launch Batch
                                </button>
                                <div className="action-dropdown-wrapper">
                                    <button
                                        className="action-menu-btn"
                                        disabled={!program.isActive}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setActiveDropdown(activeDropdown === program.programId ? null : program.programId);
                                        }}
                                    >
                                        ⋮
                                    </button>
                                    {activeDropdown === program.programId && (
                                        <div className="dropdown-content-menu">
                                            <button onClick={() => navigate(`/admin/programs/edit/${program.programId}`)}>
                                                Edit Program
                                            </button>
                                            <button
                                                className="delete-dropdown-item"
                                                onClick={() => handleDelete(program.programId)}
                                            >
                                                Deactivate Program
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
