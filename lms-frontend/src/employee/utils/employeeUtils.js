// employeeUtils.js

export const getEmployeeFullName = (
    employee
) => {

    if (!employee) {
        return "";
    }

    return `

        ${employee.firstName || ""}

        ${employee.middleName || ""}

        ${employee.lastName || ""}

    `
        .replace(/\s+/g, " ")
        .trim();
};

export const getEmployeeInitials = (
    employee
) => {

    if (!employee) {
        return "";
    }

    const first =
        employee.firstName?.charAt(0) || "";

    const last =
        employee.lastName?.charAt(0) || "";

    return `${first}${last}`.toUpperCase();
};

export const formatEmployeeStatus = (
    status
) => {

    if (!status) {
        return "";
    }

    return status
        .toLowerCase()
        .replace("_", " ")
        .replace(/\b\w/g,
            (char) => char.toUpperCase()
        );
};

// Added by Shweta - 2026-11-02
export const calculateExperience = (joiningDate) => {
    if (!joiningDate) {
        return "0 Years";
    }

    const text = String(joiningDate).slice(0, 10);

    const joinDate = new Date(`${text}T00:00:00Z`);

    if (Number.isNaN(joinDate.getTime())) {
        return "0 Years";
    }

    const currentDate = new Date();

    let years =
        currentDate.getUTCFullYear() - joinDate.getUTCFullYear();

    const hasAnniversaryPassed =
        currentDate.getUTCMonth() > joinDate.getUTCMonth() ||
        (
            currentDate.getUTCMonth() === joinDate.getUTCMonth() &&
            currentDate.getUTCDate() >= joinDate.getUTCDate()
        );

    if (!hasAnniversaryPassed) {
        years--;
    }

    return `${Math.max(0, years)} Years`;
};

export const filterEmployees = (
    employees,
    search,
    departmentId
) => {

    let filteredEmployees = [...employees];

    if (search) {

        filteredEmployees =
            filteredEmployees.filter(
                (employee) =>

                    getEmployeeFullName(employee)
                        .toLowerCase()
                        .includes(
                            search.toLowerCase()
                        )
            );
    }

    if (departmentId) {

        filteredEmployees =
            filteredEmployees.filter(
                (employee) =>

                    String(employee.departmentId)
                    === String(departmentId)
            );
    }

    return filteredEmployees;
};