import React from "react";
import { QUALIFICATIONS } from "../../utils/employeeConstants";

const CURRENT_YEAR = new Date().getUTCFullYear();

const PASSING_YEARS = Array.from(
    { length: CURRENT_YEAR - 1950 + 1 },
    (_, index) => CURRENT_YEAR - index
);

function EducationSection({
                              formData,
                              handleEducationChange,
                              addEducation,
                              removeEducation,
                              starStyle,
                              errors = {},
                          }) {
    const educations = formData?.educations || [];

    const handleChange = (index, field, value) => {
        handleEducationChange(index, field, value);
    };

    const getError = (index, field) => {
        return errors?.[`edu_${index}_${field}`] || "";
    };

    return (
        <>
            <h3 className="form-section-title">
                Education Information
            </h3>

            <div className="form-grid">
                {educations.map((education, index) => (
                    <React.Fragment
                        key={
                            education?.educationId ||
                            `education-${index}`
                        }
                    >
                        <div className="form-group">
                            <label>
                                Qualification{" "}
                                <span style={starStyle}>*</span>
                            </label>

                            <select
                                value={
                                    education?.qualification || ""
                                }
                                onChange={(e) =>
                                    handleChange(
                                        index,
                                        "qualification",
                                        e.target.value
                                    )
                                }
                            >
                                <option value="">
                                    Select Qualification
                                </option>

                                {QUALIFICATIONS.map(
                                    (qualification) => (
                                        <option
                                            key={qualification}
                                            value={qualification}
                                        >
                                            {qualification}
                                        </option>
                                    )
                                )}
                            </select>

                            {getError(index, "qualification") && (
                                <small style={{ color: "red" }}>
                                    {getError(
                                        index,
                                        "qualification"
                                    )}
                                </small>
                            )}
                        </div>

                        <div className="form-group">
                            <label>
                                Institute Name{" "}
                                <span style={starStyle}>*</span>
                            </label>

                            <input
                                type="text"
                                value={
                                    education?.instituteName || ""
                                }
                                onChange={(e) =>
                                    handleChange(
                                        index,
                                        "instituteName",
                                        e.target.value
                                    )
                                }
                                placeholder="Institute Name"
                                maxLength={150}
                            />

                            {getError(index, "instituteName") && (
                                <small style={{ color: "red" }}>
                                    {getError(
                                        index,
                                        "instituteName"
                                    )}
                                </small>
                            )}
                        </div>

                        <div className="form-group">
                            <label>
                                Field Of Study <span style={starStyle}>*</span>
                            </label>

                            <input
                                type="text"
                                value={
                                    education?.fieldOfStudy || ""
                                }
                                onChange={(e) =>
                                    handleChange(
                                        index,
                                        "fieldOfStudy",
                                        e.target.value
                                    )
                                }
                                placeholder="Computer Science"
                                maxLength={150}
                            />

                            {getError(index, "fieldOfStudy") && (
                                <small style={{ color: "red" }}>
                                    {getError(
                                        index,
                                        "fieldOfStudy"
                                    )}
                                </small>
                            )}
                        </div>

                        <div className="form-group">
                            <label>
                                Passing Year{" "}
                                <span style={starStyle}>*</span>
                            </label>

                            <select
                                value={
                                    education?.passingYear || ""
                                }
                                onChange={(e) =>
                                    handleChange(
                                        index,
                                        "passingYear",
                                        e.target.value
                                    )
                                }
                            >
                                <option value="">
                                    Select Passing Year
                                </option>

                                {PASSING_YEARS.map((year) => (
                                    <option
                                        key={year}
                                        value={year}
                                    >
                                        {year}
                                    </option>
                                ))}
                            </select>

                            {getError(index, "passingYear") && (
                                <small style={{ color: "red" }}>
                                    {getError(
                                        index,
                                        "passingYear"
                                    )}
                                </small>
                            )}
                        </div>

                        {educations.length > 1 && (
                            <div
                                className="form-group"
                                style={{
                                    display: "flex",
                                    alignItems: "end",
                                }}
                            >
                                <button
                                    type="button"
                                    className="btn btn-danger"
                                    onClick={() =>
                                        removeEducation(index)
                                    }
                                >
                                    Remove
                                </button>
                            </div>
                        )}

                        <hr
                            style={{
                                gridColumn: "span 3",
                                margin: "20px 0",
                            }}
                        />
                    </React.Fragment>
                ))}

                <div style={{ gridColumn: "span 3" }}>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={addEducation}
                    >
                        + Add Education
                    </button>
                </div>
            </div>
        </>
    );
}

export default EducationSection;