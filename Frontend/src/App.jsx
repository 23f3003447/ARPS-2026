import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

// Auth Context
import { AuthProvider, useAuth } from "./context/AuthContext";

// Components
import ArpsLoginPage from "./Components/ArpsLoginPage";
import ArpsForgotPassword from "./Components/ArpsForgotPassword";
import RegisterPage from "./Components/Registration/RegisterPage";
import ArpsHomePage from "./Components/ArpsHomePage";
import ArpsNotFound from "./Components/ArpsNotFound";
import ProtectedRoute from "./Components/ProtectedRoute";
import Header from "./Components/Header";
import Footer from "./Components/Footer";
import TravelDetails from "./Components/TravelDetails";
import VisaDepartmentDashboard from "./Components/VisaDepartmentDashboard";
import Dashboard from "./Components/Dashboard";
import AdminDashboard from "./Components/AdminDashboard";
import VisaTeamPage from "./Components/VisaTeamPage";
import TeamMemberUsers from "./Components/TeamMemberUser";
import ResetPassword from "./Components/ResetPassword";
import ParticipantEditProfile from "./Components/Participant/ParticipantEditProfile";
import VisaTeam from "./Components/VisaTeam";
import TeamsList from "./Components/TeamsList";
import MemberParticipants from "./Components/MemberParticipants";
import VolunteersApproval from "./Components/VolunteersApproval";
// import TeamLeadDashboard from "./Components/TeamLeadDashboard";
import TeamMemberDashboard from "./Components/TeamMemberDashboard";
import AccompanyView from "./Components/Accompany/AccompanyView";

// Layout Component
const MainLayout = () => (
  <div className="flex flex-col min-h-screen">
    <Header />
    <main className="flex-grow">
      <Outlet />
    </main>
    <Footer />
  </div>
);

// Inner component to handle Auth-aware routing
const AppContent = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <Routes>
      <Route element={<MainLayout />}>
        {/* --- PUBLIC ROUTES --- */}
        {/* Redirect logged-in users away from Auth pages */}
        <Route path="/" element={<ArpsHomePage />} />
        <Route
          path="/login"
          element={
            user ? <Navigate to="/dashboard" replace /> : <ArpsLoginPage />
          }
        />
        <Route
          path="/register"
          element={
            user ? <Navigate to="/dashboard" replace /> : <RegisterPage />
          }
        />
        <Route path="/forgot-password" element={<ArpsForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        {/* --- PROTECTED ROUTES --- */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/edit-profile" element={<ParticipantEditProfile />} />
          <Route path="/travel-details" element={<TravelDetails />} />
          <Route path="/visa/team/:id" element={<VisaDepartmentDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/visa" element={<VisaTeamPage />} />
          <Route path="/admin/visa/:memberId" element={<TeamMemberUsers />} />
          <Route path="/admin/teams" element={<TeamsList />} />
          <Route path="/admin/team/visa" element={<VisaTeam />} />
          <Route path="/admin/volunteers" element={<VolunteersApproval />} />
          <Route path="/accompany" element={<AccompanyView />} />
          {/* <Route path="/lead/dashboard" element={<TeamLeadDashboard />} /> */}
          <Route path="/member/dashboard" element={<TeamMemberDashboard />} />
          <Route
            path="/admin/visa/member/:id"
            element={<MemberParticipants />}
          />
        </Route>

        {/* Catch-all for 404s */}
        <Route path="*" element={<ArpsNotFound />} />
      </Route>
    </Routes>
  );
};

// Main App Entry
const App = () => {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
};

export default App;
