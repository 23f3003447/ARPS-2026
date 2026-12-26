import { createContext, useContext, useState, useEffect } from "react";

import { useNavigate } from "react-router-dom";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  // ==========================================
  // CHECK CURRENT LOGIN
  // ==========================================

  useEffect(() => {
    const checkUserLoggedIn = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_BACKEND_URL}/auth/me`,
          {
            method: "GET",
            credentials: "include",
          },
        );

        if (response.ok) {
          const userData = await response.json();

          setUser(userData);
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error("Auth check failed:", error);

        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkUserLoggedIn();
  }, []);

  // ==========================================
  // SWITCH USER ROLE
  // ==========================================

  const switchRole = (selectedRole) => {
    setUser((prev) => {
      if (!prev) return prev;

      // Retain all roles received from the backend.

      const availableRoles = Array.isArray(prev.availableRoles)
        ? prev.availableRoles
        : Array.isArray(prev.role)
          ? prev.role
          : [prev.role].filter(Boolean);

      // Prevent switching to an unavailable role.

      if (!availableRoles.includes(selectedRole)) {
        return prev;
      }

      // Preserve the original volunteer team.

      const volunteerTeam = prev.volunteerTeam ?? prev.team ?? null;

      return {
        ...prev,

        availableRoles,

        volunteerTeam,

        role: selectedRole,

        team: ["participant", "Master", "Admin"].includes(selectedRole)
          ? null
          : volunteerTeam,
      };
    });
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const logout = async () => {
    try {
      await fetch(`${import.meta.env.VITE_BACKEND_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (e) {
      console.error("Logout request failed:", e);
    } finally {
      setUser(null);

      navigate("/login");
    }
  };

  // ==========================================
  // CONTEXT PROVIDER
  // ==========================================

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        logout,
        loading,
        switchRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};
