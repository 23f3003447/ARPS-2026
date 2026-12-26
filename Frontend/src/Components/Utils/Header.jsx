import { Link, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

import { ArrowLeftRight } from "lucide-react";

const Header = () => {
  const location = useLocation();

  const navigate = useNavigate();

  const { user, logout, switchRole } = useAuth();

  const path = location.pathname;

  // ==========================================
  // USER ROLES
  // ==========================================

  const availableRoles = user?.availableRoles || [];

  const canSwitchRole =
    path === "/dashboard" &&
    availableRoles.length > 1 &&
    !Array.isArray(user?.role);

  // ==========================================
  // FORMAT ROLE LABEL
  // ==========================================

  const getRoleLabel = (role) => {
    if (role === "participant") {
      return "Participant";
    }

    if (role === "Team Lead" || role === "Team Member") {
      return `${user?.volunteerTeam || ""} ${role}`.trim();
    }

    return role;
  };

  // ==========================================
  // HEADER VISIBILITY
  // ==========================================

  const hideLogout =
    path === "/login" ||
    path === "/register" ||
    path === "/forgot-password" ||
    path === "/";

  const hideHome = path === "/";

  const handleLogout = () => {
    logout();
  };

  // ==========================================
  // HANDLE ROLE SWITCH
  // ==========================================

  const handleRoleSwitch = (selectedRole) => {
    switchRole(selectedRole);

    navigate("/dashboard");
  };

  return (
    <header
      className="
        sticky top-0 z-50 w-full
        bg-blue-700 text-white
        shadow-md border-b border-blue-800
      "
    >
      <div
        className="
          max-w-7xl mx-auto
          px-3 sm:px-4 md:px-8 py-3
          flex flex-wrap items-center
          justify-between gap-3
        "
      >
        {/* LOGO */}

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
            AR Portal
          </span>
        </Link>

        {/* RIGHT SIDE ACTIONS */}

        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          {/* SWITCH ROLE */}

          {canSwitchRole && (
            <div
              className="
                flex items-center gap-2
                rounded-lg bg-blue-800/60
                border border-blue-400/30
                px-2 sm:px-3 py-1
              "
            >
              <ArrowLeftRight size={16} className="text-blue-100 shrink-0" />

              <label
                htmlFor="role-switcher"
                className="hidden lg:block text-xs font-medium text-blue-100"
              >
                Switch Role
              </label>

              <select
                id="role-switcher"
                aria-label="Switch dashboard role"
                value={user.role}
                onChange={(e) => handleRoleSwitch(e.target.value)}
                className="
                  bg-transparent text-white
                  text-xs sm:text-sm font-semibold
                  py-1.5 pr-1
                  max-w-[145px] sm:max-w-none
                  outline-none cursor-pointer
                "
              >
                {availableRoles.map((role) => (
                  <option
                    key={role}
                    value={role}
                    className="bg-white text-slate-900"
                  >
                    {getRoleLabel(role)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* HOME BUTTON */}

          {!hideHome && (
            <Link
              to="/"
              className="
                px-3 sm:px-4 py-1.5
                bg-blue-600 hover:bg-blue-500
                rounded-md text-xs sm:text-sm
                font-semibold transition
              "
            >
              Home
            </Link>
          )}

          {/* LOGOUT BUTTON */}

          {!hideLogout && user && (
            <button
              type="button"
              onClick={handleLogout}
              className="
                px-3 sm:px-4 py-1.5
                bg-red-500 hover:bg-red-600
                rounded-md text-xs sm:text-sm
                font-semibold transition
              "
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
