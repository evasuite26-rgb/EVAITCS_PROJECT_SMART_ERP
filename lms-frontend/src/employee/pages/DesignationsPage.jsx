import React, { useEffect, useMemo, useState } from "react";

import designationService from "../services/designationService";
import roleService from "../services/roleService";
import departmentService from "../services/departmentService";
import organizationalLevelService from "../services/organizationalLevelService";
import PageTitle from "../../shared/components/PageTitle";
import { useToast } from "../../shared/components/ToastContext";
import "../styles/employee.css";

const EMPTY_FORM = {
    designationName: "",
    organizationalLevelId: "",
    roleId: "",
    departmentId: "",
};

const getErrorMessage = (error) => {
    const data = error?.response?.data;
    if (typeof data === "string") return data;
    return data?.message || data?.error || error?.message || "Operation failed. Please try again.";
};

function DesignationsPage() {
    const { showToast } = useToast();
    const [designations, setDesignations] = useState([]);
    const [roles, setRoles] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [levels, setLevels] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState(EMPTY_FORM);

    useEffect(() => {
        loadPageData();
        // Initial page load only.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const loadPageData = async () => {
        setLoading(true);
        try {
            const [designationResponse, roleResponse, departmentResponse, levelResponse] = await Promise.all([
                designationService.getAllDesignations(),
                roleService.getAllRoles(),
                departmentService.getAllDepartments(),
                organizationalLevelService.getActiveLevels(),
            ]);
            setDesignations(Array.isArray(designationResponse.data) ? designationResponse.data : []);
            setRoles(Array.isArray(roleResponse.data) ? roleResponse.data : []);
            setDepartments(Array.isArray(departmentResponse.data) ? departmentResponse.data : []);
            setLevels(Array.isArray(levelResponse.data) ? levelResponse.data : []);
        } catch (error) {
            console.error("Failed to load designation management data", error);
            showToast(getErrorMessage(error), "error");
        } finally {
            setLoading(false);
        }
    };

    const selectedDepartment = useMemo(
        () => departments.find((department) => String(department.departmentId) === String(formData.departmentId)),
        [departments, formData.departmentId]
    );

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((current) => ({ ...current, [name]: value }));
    };

    const resetForm = () => {
        setFormData(EMPTY_FORM);
        setEditingId(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!formData.departmentId || !formData.organizationalLevelId || !formData.roleId) {
            showToast("Select a department, organizational level and system role.", "error");
            return;
        }

        const payload = {
            designationName: formData.designationName.trim(),
            organizationalLevelId: Number(formData.organizationalLevelId),
            departmentId: Number(formData.departmentId),
            roleId: Number(formData.roleId),
        };

        setSaving(true);
        try {
            if (editingId) {
                await designationService.updateDesignation(editingId, payload);
                showToast("Designation updated successfully.", "success");
            } else {
                await designationService.createDesignation(payload);
                showToast("Designation created successfully.", "success");
            }
            resetForm();
            await loadPageData();
        } catch (error) {
            console.error("Failed to save designation", error);
            showToast(getErrorMessage(error), "error");
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (designation) => {
        setEditingId(designation.designationId);
        setFormData({
            designationName: designation.designationName || "",
            organizationalLevelId: designation.organizationalLevelId
                ? String(designation.organizationalLevelId)
                : String(levels.find((level) => level.levelCode === designation.designationLevel)?.organizationalLevelId || ""),
            roleId: designation.roleId ? String(designation.roleId) : "",
            departmentId: designation.departmentId ? String(designation.departmentId) : "",
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleDelete = async (designationId) => {
        if (!window.confirm("Delete this designation? Employees already assigned to it may prevent deletion.")) return;
        try {
            await designationService.deleteDesignation(designationId);
            showToast("Designation deleted successfully.", "success");
            await loadPageData();
            if (editingId === designationId) resetForm();
        } catch (error) {
            console.error("Failed to delete designation", error);
            showToast(getErrorMessage(error), "error");
        }
    };

    return (
        <div className="designations-page">
            <div className="page-header">
                <PageTitle title="Designations" />
            </div>

            <form className="master-form" onSubmit={handleSubmit}>
                <input
                    type="text"
                    name="designationName"
                    placeholder="Designation Name"
                    value={formData.designationName}
                    onChange={handleChange}
                    maxLength={100}
                    required
                />

                <select name="departmentId" value={formData.departmentId} onChange={handleChange} required>
                    <option value="">Select Department</option>
                    {departments.map((department) => (
                        <option key={department.departmentId} value={department.departmentId}>
                            {department.departmentName}
                        </option>
                    ))}
                </select>

                <select name="organizationalLevelId" value={formData.organizationalLevelId} onChange={handleChange} required>
                    <option value="">Select Organizational Level</option>
                    {levels.map((level) => (
                        <option key={level.organizationalLevelId} value={level.organizationalLevelId}>
                            {level.levelCode} - {level.levelName}
                        </option>
                    ))}
                </select>

                <select name="roleId" value={formData.roleId} onChange={handleChange} required>
                    <option value="">Select System Role</option>
                    {roles.map((role) => (
                        <option key={role.roleId} value={role.roleId}>{role.roleName}</option>
                    ))}
                </select>

                {selectedDepartment && (
                    <small className="form-help-text">
                        This designation will belong to {selectedDepartment.departmentName}.
                    </small>
                )}

                <div className="form-actions">
                    <button type="submit" disabled={saving || loading}>
                        {saving ? "Saving..." : editingId ? "Update Designation" : "Add Designation"}
                    </button>
                    {editingId && (
                        <button type="button" className="secondary-button" onClick={resetForm} disabled={saving}>
                            Cancel Edit
                        </button>
                    )}
                </div>
            </form>

            <div className="table-responsive">
                <table className="employee-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Designation</th>
                            <th>Department</th>
                            <th>Organizational Level</th>
                            <th>System Role</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="6">Loading designations...</td></tr>
                        ) : designations.length === 0 ? (
                            <tr><td colSpan="6">No designations found.</td></tr>
                        ) : designations.map((designation) => (
                            <tr key={designation.designationId}>
                                <td>{designation.designationId}</td>
                                <td>{designation.designationName}</td>
                                <td>{designation.departmentName || "Not assigned"}</td>
                                <td>
                                    {designation.organizationalLevelCode || designation.designationLevel || "Not assigned"}
                                    {designation.organizationalLevelName ? ` - ${designation.organizationalLevelName}` : ""}
                                </td>
                                <td>{designation.roleName || "Not assigned"}</td>
                                <td>
                                    <button type="button" onClick={() => handleEdit(designation)}>Edit</button>
                                    <button type="button" onClick={() => handleDelete(designation.designationId)}>Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default DesignationsPage;
