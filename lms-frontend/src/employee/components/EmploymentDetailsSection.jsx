import React, { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { EMPLOYMENT_TYPES } from "../utils/employeeConstants";
import { getPasswordIssues } from "../utils/employeeValidation";

function EmploymentDetailsSection({
  formData,
  handleChange,
  departments,
  designations,
  workModes,

  locations,
  starStyle,
  isUpdate = false,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const passwordIssues = formData.password
    ? getPasswordIssues(formData.password)
    : [];
  const passwordMismatch =
    Boolean(formData.confirmPassword) &&
    formData.password !== formData.confirmPassword;
  const errorStyle = { color: "#dc2626", fontSize: "12px", margin: "4px 0 0" };

  const filteredDesignations = (designations || []).filter(
    (designation) =>
      String(designation.departmentId ?? "") ===
        String(formData.departmentId ?? "") && Boolean(formData.departmentId),
  );

  return (
    <div className="form-grid">
      <h3 style={{ gridColumn: "span 3" }}>Employment Details</h3>

      <div className="form-group">
        <label>
          Company Email <span style={starStyle}>*</span>
        </label>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <input
            type="text"
            name="workEmailLocal"
            value={formData.workEmailLocal || ""}
            onChange={handleChange}
            placeholder="firstname.lastname"
            required={!isUpdate}
            readOnly={isUpdate}
            disabled={isUpdate}
            autoComplete="off"
            maxLength={64}
            pattern="[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+"
            title="Enter the part before @evaitcs.com"
            style={{ minWidth: 0, flex: 1 }}
          />
          <span style={{ whiteSpace: "nowrap", color: "#475569" }}>
            @evaitcs.com
          </span>
        </div>
        {isUpdate && (
          <small style={{ color: "#64748b" }}>
            Company login ID is fixed after employee account creation.
          </small>
        )}
      </div>

      {!isUpdate && (
        <>
          <div className="form-group">
            <label>
              Password <span style={starStyle}>*</span>
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password || ""}
                onChange={handleChange}
                placeholder="Enter password"
                autoComplete="new-password"
                maxLength={64}
                required
                style={{ minWidth: 0, flex: 1 }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                }}
              >
                {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            </div>
            {passwordIssues.map((message) => (
              <p key={message} style={errorStyle}>
                {message}
              </p>
            ))}
          </div>

          <div className="form-group">
            <label>
              Confirm Password <span style={starStyle}>*</span>
            </label>
            <input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword || ""}
              onChange={handleChange}
              placeholder="Re-enter password"
              autoComplete="new-password"
              maxLength={64}
              required
            />
            {passwordMismatch && (
              <p style={errorStyle}>
                Password and Confirm Password do not match.
              </p>
            )}
          </div>
        </>
      )}

      <div className="form-group">
        <label>Employee Code</label>
        <input
          type="text"
          name="employeeCode"
          value={formData.employeeCode || ""}
          onChange={handleChange}
          placeholder="Employee Code"
        />
      </div>

      <div className="form-group">
        <label>
          Joining Date <span style={starStyle}>*</span>
        </label>
        <input
          type="date"
          name="joiningDate"
          value={formData.joiningDate || ""}
          onChange={handleChange}
          required
        />
      </div>

      <div className="form-group">
        <label>
          Department <span style={starStyle}>*</span>
        </label>
        <select
          name="departmentId"
          value={formData.departmentId || ""}
          onChange={handleChange}
          required
        >
          <option value="">Select Department</option>
          {departments?.map((department) => (
            <option
              key={department.departmentId}
              value={department.departmentId}
            >
              {department.departmentName}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>
          Designation <span style={starStyle}>*</span>
        </label>
        <select
          name="designationId"
          value={formData.designationId || ""}
          onChange={handleChange}
          required
        >
          <option value="">
            {formData.departmentId
              ? "Select Designation"
              : "Select Department First"}
          </option>
          {filteredDesignations.map((designation) => (
            <option
              key={designation.designationId}
              value={designation.designationId}
            >
              {designation.designationName}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>
          Employment Type <span style={starStyle}>*</span>
        </label>
        <select
          name="employmentType"
          value={formData.employmentType || ""}
          onChange={handleChange}
          required
        >
          <option value="">Select Employment Type</option>
          {EMPLOYMENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>Work Mode</label>
        <select
          name="workModeId"
          value={formData.workModeId || ""}
          onChange={handleChange}
        >
          <option value="">Select Work Mode</option>
          {workModes?.map((mode) => (
            <option key={mode.modeId} value={mode.modeId}>
              {mode.modeName}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>Location</label>
        <select
          name="locationId"
          value={formData.locationId || ""}
          onChange={handleChange}
        >
          <option value="">Select Location</option>
          {locations?.map((location) => (
            <option key={location.locationId} value={location.locationId}>
              {location.locationName}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default EmploymentDetailsSection;
