import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import ArpsLoginPage from "./Components/ArpsLoginPage";
import ArpsForgotPassword from "./Components/ArpsForgotPassword";
import RegisterPage from "./Components/RegisterPage";
import ArpsHomePage from "./Components/ArpsHomePage";
import ArpsNotFound from "./Components/ArpsNotFound";
import ProtectedRoute from "./Components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import Dashboard from "./Components/Dashboard";

const App = () => {
  return (
    <Router>
      <AuthProvider>
        <div className="App font-sans text-gray-900">
          <Routes>
            {/* --- Public Routes (Accessible to everyone) --- */}
            <Route path="/" element={<ArpsHomePage />} />
            <Route path="/login" element={<ArpsLoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* PLACE IT HERE 👇 */}
            <Route path="/forgot-password" element={<ArpsForgotPassword />} />

            {/* --- Protected Routes (Login required) --- */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<ArpsNotFound />} />
          </Routes>
        </div>
      </AuthProvider>
    </Router>
  );
};

export default App;
