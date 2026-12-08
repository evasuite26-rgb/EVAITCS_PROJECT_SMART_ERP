import { Route } from "react-router-dom";

import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import SuperAdminRoleSelection from "../pages/SuperAdminRoleSelection";
import ProtectedRoute from "../ProtectedRoute";

import ChangePasswordPage
    from "../pages/ChangePasswordPage";

const AuthRoutes = (
    <>
        <Route path="/" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
            path="/super-admin/select-role"
            element={
                <ProtectedRoute allowedRole="SUPER_ADMIN">
                    <SuperAdminRoleSelection />
                </ProtectedRoute>
            }
        />
        <Route
            path="/change-password"
            element={<ChangePasswordPage />}
        />
    </>
);
export default AuthRoutes;