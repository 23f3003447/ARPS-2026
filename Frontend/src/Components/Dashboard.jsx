// Components/Dashboard.jsx
import React from "react";
import { useAuth } from "../context/AuthContext";
import { LogOut, User, Shield, Users } from "lucide-react";

const Dashboard = () => {
  const { logout } = useAuth();
  let user = { role: "participant", name: "Admin User" }; // Mock user data for testing

  if (!user) return <p>Loading...</p>;

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar (Common for all) */}
      <aside className="w-64 bg-blue-900 text-white flex flex-col">
        <div className="p-6 text-center border-b border-blue-800">
          <h2 className="text-2xl font-bold">ARPS Portal</h2>
          <p className="text-blue-300 text-sm mt-1 capitalize">
            {user.role} View
          </p>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {/* Common Links */}
          <a href="#" className="block px-4 py-2 rounded hover:bg-blue-800">
            Profile
          </a>
          <a href="#" className="block px-4 py-2 rounded hover:bg-blue-800">
            Settings
          </a>

          {/* Role Specific Links */}
          {user.role === "admin" && (
            <a
              href="#"
              className="block px-4 py-2 rounded bg-blue-800 text-yellow-300 font-semibold"
            >
              User Management
            </a>
          )}
          {user.role === "karyakarta" && (
            <a
              href="#"
              className="block px-4 py-2 rounded bg-blue-800 text-green-300 font-semibold"
            >
              My Tasks
            </a>
          )}
        </nav>

        <div className="p-4 border-t border-blue-800">
          <button
            onClick={logout}
            className="flex items-center w-full px-4 py-2 hover:bg-red-600 rounded transition-colors"
          >
            <LogOut className="w-5 h-5 mr-2" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-8">
        <header className="mb-8 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-800">
            Welcome back, {user.name || "User"}!
          </h1>
          <div className="h-10 w-10 bg-blue-200 rounded-full flex items-center justify-center text-blue-800 font-bold">
            {user.name ? user.name.charAt(0) : "U"}
          </div>
        </header>

        {/* --- CONDITIONAL CONTENT RENDERING --- */}

        {/* 1. Admin Content */}
        {user.role === "admin" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-lg shadow border-l-4 border-purple-500">
              <h3 className="text-gray-500">Total Users</h3>
              <p className="text-3xl font-bold">1,245</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow border-l-4 border-purple-500">
              <h3 className="text-gray-500">Pending Approvals</h3>
              <p className="text-3xl font-bold">45</p>
            </div>
          </div>
        )}

        {/* 2. Karyakarta Content */}
        {user.role === "karyakarta" && (
          <div className="bg-white p-8 rounded-lg shadow-md border-t-4 border-green-500">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Shield className="w-6 h-6 text-green-600" /> Assigned
              Responsibilities
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-gray-700">
              <li>Coordinate with 15 participants in your Nagar.</li>
              <li>Verify documents for pending registrations.</li>
              <li>Update daily report by 6 PM.</li>
            </ul>
          </div>
        )}

        {/* 3. Participant Content */}
        {user.role === "participant" && (
          <div className="bg-white p-8 rounded-lg shadow-md border-t-4 border-blue-500">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Users className="w-6 h-6 text-blue-600" /> Registration Status
            </h2>
            <div className="bg-green-50 text-green-800 p-4 rounded mb-4">
              <strong>Status:</strong> Approved
            </div>
            <p className="text-gray-600">
              Your application has been successfully processed. Please download
              your ID card below.
            </p>
            <button className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
              Download ID Card
            </button>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
