import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
} from "react-router-dom";

import ArpsLoginPage from "./Components/ArpsLoginPage";
import ArpsForgotPassword from "./Components/ArpsForgotPassword";
import RegisterPage from "./Components/RegisterPage";
import ArpsHomePage from "./Components/ArpsHomePage";
import ArpsNotFound from "./Components/ArpsNotFound";
import ProtectedRoute from "./Components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import ShibirarthiDashboard from "./Components/ShibirarthiDashboard";
import EditProfile from "./Components/EditProfile";
import Header from "./Components/Header";
import Footer from "./Components/Footer";
import TravelDetails from "./Components/TravelDetails";
import VisaDepartmentDashboard from "./Components/VisaDepartmentDashboard";

const MainLayout = () => (
  <div className="flex flex-col min-h-screen">
    <Header />
    <main className="flex-grow">
      <Outlet /> {/* Child components render here */}
    </main>
    <Footer />
  </div>
);
const App = () => {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* --- 1. ROUTES WITHOUT LAYOUT (Disabled) --- */}
          <Route path="/login" element={<ArpsLoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ArpsForgotPassword />} />

          {/* --- 2. ROUTES WITH LAYOUT (Enabled) --- */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<ArpsHomePage />} />

            {/* Protected Routes inside the Layout */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<ShibirarthiDashboard />} />
              <Route path="/edit-profile" element={<EditProfile />} />
              <Route path="/travel-details" element={<TravelDetails />} />
            </Route>
            <Route
              path="/visa-dashboard"
              element={<VisaDepartmentDashboard />}
            />

            {/* Catch-all inside Layout (shows Header/Footer on 404) */}
            <Route path="*" element={<ArpsNotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
    </Router>
  );
};

export default App;
