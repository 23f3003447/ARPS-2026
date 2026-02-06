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

const App = () => {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Redirect root URL to Login */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Define Routes */}
          <Route path="/login" element={<ArpsLoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ArpsForgotPassword />} />

          {/* Catch-all route for 404s (optional) */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </div>
    </Router>
  );
};

export default App;
