import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = () => {
  const { user, loading } = useAuth();
  // let user = { role: "participant", name: "Admin User", ID: "ARPS2026-0578" };

  // 1. Show loading spinner while checking auth status
  // if (loading) {
  //   return (
  //     <div className="min-h-screen flex items-center justify-center bg-gray-50">
  //       <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-blue-900"></div>
  //     </div>
  //   );
  // }

  // 2. If no user is found (not logged in), redirect to Login
  if (!user || Object.keys(user).length === 0) {
    return <Navigate to="/login" replace={true} />;
  }

  // 3. If user exists, allow access to the route (The Dashboard)
  return <Outlet />;
};

export default ProtectedRoute;
