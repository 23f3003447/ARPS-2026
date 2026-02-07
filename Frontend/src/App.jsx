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
import ArpsUnauthorized from "./Components/ArpsUnauthorized";

const App = () => {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Redirect root URL to Login */}
          <Route path="/" element={<ArpsHomePage />} />

          {/* Define Routes */}
          <Route path="/login" element={<ArpsLoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ArpsForgotPassword />} />
          <Route path="/unauthorised" element={<ArpsUnauthorized />} />

          {/* Catch-all route for 404s (optional) */}
          <Route path="*" element={<ArpsNotFound />} />
        </Routes>
      </div>
    </Router>
  );
};

export default App;
