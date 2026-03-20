import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const path = location.pathname;

  // Pages where logout should NOT show
  const hideLogout =
    path === "/login" ||
    path === "/register" ||
    path === "/forgot-password" ||
    path === "/";

  // Home button hidden only on homepage
  const hideHome = path === "/";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-blue-700 text-white shadow-md border-b border-blue-800">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-3 flex items-center justify-between">
        {/* LEFT SIDE → LOGO */}
        <Link
          to="/"
          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
        >
          <img
            src="/logo.jpeg"
            alt="ARPS Logo"
            className="h-10 w-auto object-contain"
          />

          <span className="hidden sm:block text-lg font-semibold tracking-wide">
            ARPS Portal
          </span>
        </Link>

        {/* RIGHT SIDE BUTTONS */}
        <div className="flex items-center gap-4">
          {/* HOME BUTTON */}
          {!hideHome && (
            <Link
              to="/"
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-md text-sm font-semibold transition"
            >
              Home
            </Link>
          )}

          {/* LOGOUT BUTTON */}
          {!hideLogout && user && (
            <button
              onClick={handleLogout}
              className="px-4 py-1.5 bg-red-500 hover:bg-red-600 rounded-md text-sm font-semibold transition"
            >
              Logout
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
