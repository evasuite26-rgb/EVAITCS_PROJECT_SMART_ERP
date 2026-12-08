import api from "../../api/axios";

const BASE_URL = "/api/roles";

const getAllRoles = async () => {
    const response = await api.get(BASE_URL);
    const roles = Array.isArray(response.data) ? response.data : [];
    return {
        ...response,
        data: roles.filter(
            (role) => String(role?.roleName || "").trim().toUpperCase() !== "SUPER_ADMIN"
        ),
    };
};

const roleService = {
    getAllRoles
};

export default roleService;