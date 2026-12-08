import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { FiShield, FiUserCheck, FiLogOut, FiGrid } from "react-icons/fi";

const OPTIONS = [
    ["ADMIN", "Admin", "/admin", <FiShield size={22} color="#00c6ff" />],
    ["COUNSELLOR", "Counsellor", "/COUNSELLOR", <FiUserCheck size={22} color="#f5576c" />],
];

export default function SuperAdminRoleSelection() {
    const navigate = useNavigate();
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");

    const selectRole = async (role, path) => {
        setBusy(role); setError("");
        try {
            const response = await api.post("/auth/select-role", { role });
            const selectedRole = String(role).toUpperCase();
            if (!response.data.token) throw new Error("Role selection did not return an authentication token.");
            localStorage.setItem("token", response.data.token);
            localStorage.setItem("role", selectedRole);
            localStorage.setItem("activeRole", selectedRole);
            navigate(path, { replace: true });
        } catch (e) {
            setError(e.response?.data?.message || "Could not select this dashboard. Please log in again.");
        } finally { setBusy(""); }
    };

    const logout = async () => {
        try { await api.post("/auth/logout"); } catch (_) { /* Clear local session regardless. */ }
        localStorage.clear();
        navigate("/", { replace: true });
    };

    return (
        <div style={{ display: "flex", minHeight: "100vh", backgroundColor: "#f8fafc", fontFamily: "'Inter', sans-serif" }}>
            {/* Sidebar matching Evatics ERP style */}
            <aside style={{ width: "260px", backgroundColor: "#0f172a", color: "white", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "24px 16px" }}>
                <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "32px", paddingLeft: "8px" }}>
                        <div style={{ backgroundColor: "#2563eb", padding: "8px", borderRadius: "8px", display: "flex" }}>
                            <FiGrid size={22} color="white" />
                        </div>
                        <div>
                            <h2 style={{ fontSize: "18px", margin: 0, fontWeight: "700" }}>Evatics ERP</h2>
                            <span style={{ fontSize: "12px", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px" }}>Super Admin</span>
                        </div>
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748b", paddingLeft: "8px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px" }}>Portal Navigation</div>
                </div>

                <button
                    onClick={logout}
                    style={{
                        backgroundColor: "#ef4444",
                        color: "white",
                        border: "none",
                        padding: "12px 16px",
                        borderRadius: "8px",
                        fontWeight: "600",
                        fontSize: "14px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                        width: "100%",
                        transition: "background 0.2s"
                    }}
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = "#dc2626"}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = "#ef4444"}
                >
                    <FiLogOut size={18} /> Logout
                </button>
            </aside>

            {/* Main Content Area */}
            <main style={{ flex: 1, padding: "40px", boxSizing: "border-box", overflowY: "auto" }}>
                <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
                    <div style={{ marginBottom: "32px" }}>
                        <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#0f172a", margin: "0 0 6px 0" }}>SUPER_ADMIN Portal</h1>
                        <p style={{ fontSize: "15px", color: "#64748b", margin: 0 }}>Complete the initial setup by creating one Admin and one Counsellor employee.</p>
                    </div>

                    {error && (
                        <div role="alert" style={{ backgroundColor: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", padding: "12px 16px", borderRadius: "8px", marginBottom: "24px", fontSize: "14px", fontWeight: "500" }}>
                            {error}
                        </div>
                    )}

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "20px" }}>
                        {OPTIONS.map(([role, label, path, icon], index) => {
                            const borderColors = ["#00c6ff", "#f5576c", "#4facfe", "#43e97b"];
                            return (
                                <button
                                    key={role}
                                    disabled={!!busy}
                                    onClick={() => selectRole(role, path)}
                                    style={{
                                        textAlign: "left",
                                        padding: "24px",
                                        backgroundColor: "white",
                                        border: "1px solid #e2e8f0",
                                        borderTop: `4px solid ${borderColors[index % borderColors.length]}`,
                                        borderRadius: "12px",
                                        cursor: busy ? "wait" : "pointer",
                                        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                                        transition: "all 0.2s ease",
                                        display: "flex",
                                        flexDirection: "column",
                                        justifyContent: "space-between",
                                        minHeight: "130px",
                                        opacity: busy && busy !== role ? 0.6 : 1
                                    }}
                                    onMouseOver={(e) => { if(!busy) { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = "0 10px 15px -3px rgba(0,0,0,0.08)"; } }}
                                    onMouseOut={(e) => { if(!busy) { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.05)"; } }}
                                >
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", width: "100%" }}>
                    <span style={{ fontSize: "17px", fontWeight: "700", color: "#1e293b" }}>
                      {busy === role ? "Opening…" : label}
                    </span>
                                        {icon}
                                    </div>
                                    <div style={{ fontSize: "13px", fontWeight: "600", color: "#64748b", marginTop: "16px" }}>
                                        Open dashboard &rarr;
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    <div role="note" style={{ backgroundColor: "#fff7ed", border: "1px solid #fed7aa", color: "#9a3412", padding: "14px 16px", borderRadius: "10px", marginTop: "28px", fontSize: "14px", lineHeight: 1.5 }}>
                        <strong>Important:</strong> Only one Admin and one Counsellor can be created from this setup account.
                        After both employees are created, Super Admin login will be locked. A normal Admin can unlock it from Locker User.
                    </div>
                </div>
            </main>
        </div>
    );
}