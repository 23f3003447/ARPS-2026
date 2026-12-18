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
import ArpsLoginPage from "./Components/Auth/ArpsLoginPage";
import ArpsForgotPassword from "./Components/Auth/ArpsForgotPassword";
import RegisterPage from "./Components/Registration/RegisterPage";
import ArpsHomePage from "./Components/ArpsHomePage";
import ArpsNotFound from "./Components/Utils/ArpsNotFound";
import ProtectedRoute from "./Components/ProtectedRoute";
import Header from "./Components/Utils/Header";
import Footer from "./Components/Utils/Footer";
import Dashboard from "./Components/Dashboard";
import ResetPassword from "./Components/Auth/ResetPassword";
import QRCodeScanner from "./Components/QRCodeScanner";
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
        <Route path="/qr-scanner" element={<QRCodeScanner />} />
        <Route path="/accompany" element={<AccompanyView />} />

        {/* --- PROTECTED ROUTES --- */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>
        {/* Catch-all for 404s */}
        <Route path="*" element={<ArpsNotFound />} />
        <Route path="/api/*" element={<ArpsNotFound />} />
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
