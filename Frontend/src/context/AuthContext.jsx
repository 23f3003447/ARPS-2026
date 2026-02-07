// context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState({});
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const checkUserLoggedIn = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/me`, {
          method: "GET",
          credentials: "include", // Important for cookies
        });

        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
          // Optional: redirect to dashboard if on login page
          if (location.pathname === "/login") navigate("/dashboard");
        } else {
          setUser({});
        }
      } catch (error) {
        console.error("Auth check failed", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkUserLoggedIn();
  }, []);

  const login = (userData) => {
    setUser(userData);
    navigate("/dashboard"); // <--- ALWAYS GO TO DASHBOARD
  };

  const logout = async () => {
    try {
      await fetch(`${import.meta.env.VITE_BACKEND_URL}/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (e) {
      console.error(e);
    }
    setUser(null);
    navigate("/login");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
