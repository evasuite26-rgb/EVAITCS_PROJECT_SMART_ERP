import React from "react";

function WorkExperienceSection({
                                   formData,
                                   handleExperienceChange,
                                   addExperience,
                                   removeExperience,
                                   errors = {},
                               }) {
    const workExperiences = formData?.workExperiences || [];

    const handleChange = (index, field, value) => {
        handleExperienceChange(index, field, value);
    };

    const getError = (index, field) => {
        return errors?.[`experience_${index}_${field}`] || "";
    };

    const handleCurrentlyWorkingChange = (index, checked) => {
        handleExperienceChange(index, "currentlyWorking", checked);

        if (checked) {
            handleExperienceChange(index, "endDate", "");
        }
    };

    return (
        <>
            <h3 className="form-section-title">Work Experience</h3>

            <div className="form-grid">
                {workExperiences.map((experience, index) => {
                    const currentlyWorking = experience?.currentlyWorking === true;

                    return (
                        <React.Fragment
                            key={
                                experience?.experienceId ??
                                `experience-${index}`
                            }
                        >
                            {/* COMPANY NAME */}
                            <div className="form-group">
                                <label>Company Name</label>
                                <input
                                    type="text"
                                    value={experience?.companyName || ""}
                                    onChange={(e) =>
                                        handleChange(
                                            index,
                                            "companyName",
                                            e.target.value
                                        )
                                    }
                                    placeholder="Company Name"
                                    maxLength={150}
                                />
                                {getError(index, "companyName") && (
                                    <small style={{ color: "red" }}>
                                        {getError(index, "companyName")}
                                    </small>
                                )}
                            </div>

                            {/* DESIGNATION */}
                            <div className="form-group">
                                <label>Job Title</label>
                                <input
                                    type="text"
                                    value={experience?.designation || ""}
                                    onChange={(e) =>
                                        handleChange(
                                            index,
                                            "designation",
                                            e.target.value
                                        )
                                    }
                                    placeholder="Designation"
                                    maxLength={150}
                                />
                                {getError(index, "designation") && (
                                    <small style={{ color: "red" }}>
                                        {getError(index, "designation")}
                                    </small>
                                )}
                            </div>

                            {/* START DATE */}
                            <div className="form-group">
                                <label>Start Date</label>
                                <input
                                    type="date"
                                    value={experience?.startDate || ""}
                                    onChange={(e) =>
                                        handleChange(
                                            index,
                                            "startDate",
                                            e.target.value
                                        )
                                    }
                                />
                                {getError(index, "startDate") && (
                                    <small style={{ color: "red" }}>
                                        {getError(index, "startDate")}
                                    </small>
                                )}
                            </div>

                            {/* END DATE */}
                            <div className="form-group">
                                <label>End Date</label>
                                <input
                                    type="date"
                                    value={experience?.endDate || ""}
                                    onChange={(e) =>
                                        handleChange(
                                            index,
                                            "endDate",
                                            e.target.value
                                        )
                                    }
                                    disabled={currentlyWorking}
                                    min={experience?.startDate || undefined}
                                />
                                {getError(index, "endDate") && (
                                    <small style={{ color: "red" }}>
                                        {getError(index, "endDate")}
                                    </small>
                                )}
                                {currentlyWorking && (
                                    <small>
                                        End date is disabled because the employee is currently working.
                                    </small>
                                )}
                            </div>

                            {/* CURRENTLY WORKING */}
                            <div className="form-group">
                                <label>Currently Working</label>
                                <label
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "8px",
                                        marginTop: "10px",
                                        cursor: "pointer",
                                    }}
                                >
                                    <input
                                        type="checkbox"
                                        checked={currentlyWorking}
                                        onChange={(e) =>
                                            handleCurrentlyWorkingChange(
                                                index,
                                                e.target.checked
                                            )
                                        }
                                    />
                                    Currently Working
                                </label>
                            </div>

                            {/* SKILLS USED */}
                            <div className="form-group">
                                <label>Skills Used</label>
                                <input
                                    type="text"
                                    value={experience?.skillsUsed || ""}
                                    onChange={(e) =>
                                        handleChange(
                                            index,
                                            "skillsUsed",
                                            e.target.value
                                        )
                                    }
                                    placeholder="Java, Spring Boot, React"
                                />
                            </div>

                            {/* JOB DESCRIPTION */}
                            <div
                                className="form-group"
                                style={{ gridColumn: "span 3" }}
                            >
                                <label>Job Description</label>
                                <textarea
                                    rows={4}
                                    value={experience?.jobDescription || ""}
                                    onChange={(e) =>
                                        handleChange(
                                            index,
                                            "jobDescription",
                                            e.target.value
                                        )
                                    }
                                    placeholder="Describe your responsibilities..."
                                />
                            </div>
                        </React.Fragment>
                    );
                })}
            </div>
        </>
    );
}

export default WorkExperienceSection;