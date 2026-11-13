import React from "react";
import { Navigate } from "react-router";
import { useAuth } from "./context/AuthContext";

interface PrivateRouteProps {
    children: React.ReactNode;
    allowedRoles: string[];
}

export default function PrivateRoute({ children, allowedRoles }: PrivateRouteProps) {
    const { isAuthenticated, user } = useAuth();

    if (!isAuthenticated || !user) return <Navigate to="/signin" replace />;
    const userRole = (user.role || "").toLowerCase();
    const hasAccess = allowedRoles.some((r) => r.toLowerCase() === userRole);
    if (!hasAccess) return <Navigate to="/" replace />;

    return children;
}
