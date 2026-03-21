import React, { useState, useEffect } from "react";
import {
  CheckCircle,
  Plane,
  Bed,
  Bus,
  QrCode,
  User,
  Download,
  ChevronRight,
  Edit3,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext"; // Import your Auth hook

const ParticipantDashboard = () => {
  const { user } = useAuth(); // Access global user state
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const handleDownloadBadge = () => {
    if (!dashboardData?.badge_id) return;

    // Data to be placed in the file
    const fileContent = `ARPS 2026 Entry Pass\nName: ${user?.full_name}\nBadge ID: ${dashboardData.badge_id}`;

    // Create the blob
    const blob = new Blob([fileContent], { type: "text/plain" });

    // Create a link element
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Badge_${dashboardData.badge_id}.txt`; // Filename

    // Trigger download
    document.body.appendChild(link);
    link.click();

    // Cleanup
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_BACKEND_URL}/participant/dashboard`,
          {
            method: "GET",
            credentials: "include", // Required to send session cookies to FastAPI
          },
        );

        if (response.ok) {
          const data = await response.json();
          setDashboardData(data);
        }
      } catch (error) {
        console.error("Failed to fetch dashboard:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Fallback if data fails to load
  if (!dashboardData)
    return <p className="p-8 text-center">Error loading dashboard.</p>;

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-10">
      <div className="p-4 md:p-6 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4">
        {/* ⬅️ LEFT COLUMN */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="h-20 bg-gradient-to-r from-blue-600 to-blue-500"></div>
            <div className="px-6 pb-6 relative">
              <div className="absolute -top-10 left-6">
                <div className="w-20 h-20 bg-white rounded-full p-1 shadow-sm">
                  <div className="w-full h-full bg-slate-100 rounded-full flex items-center justify-center">
                    <User size={32} className="text-slate-400" />
                  </div>
                </div>
              </div>

              <Link
                to="/edit-profile"
                className="absolute top-4 right-6 text-sm text-blue-600 font-medium flex items-center gap-1 hover:text-blue-700 transition-colors bg-blue-50 px-3 py-1.5 rounded-md"
              >
                <Edit3 size={14} /> Edit
              </Link>

              <div className="pt-14">
                <h2 className="text-xl font-bold text-slate-800">
                  {user?.name || "User"} {/* Name from useAuth */}
                </h2>
                <p className="text-sm text-slate-500 font-medium">
                  ID: {dashboardData.badge_id}{" "}
                  {/* ID from /participant/dashboard */}
                </p>
              </div>

              <div className="w-full mt-5 pt-4 border-t border-slate-100">
                <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5">
                  <span>Profile Completion</span>
                  <span className="text-green-600">
                    {dashboardData.profile_completion || 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className="bg-green-500 h-1.5 rounded-full"
                    style={{ width: `${dashboardData.profile_completion}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* QR CARD */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center gap-4">
            <div className="bg-white border-2 border-slate-100 p-2 rounded-lg shrink-0">
              <QrCode size={70} className="text-slate-800" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-slate-800 mb-1">
                E-Badge Ready
              </h3>
              <p className="text-xs text-slate-500 mb-3">
                ARPS 2026 Entry Pass
              </p>

              {/* ✅ Updated Button */}
              <button
                onClick={handleDownloadBadge}
                className="text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 px-3 rounded-md transition-colors flex items-center gap-1.5 w-max"
              >
                <Download size={14} /> Download
              </button>
            </div>
          </div>
        </div>

        {/* ➡️ RIGHT COLUMN */}
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-lg font-bold text-slate-800">
              Logistics Overview
            </h2>
            <span className="text-xs font-medium text-slate-500 bg-slate-200 px-2.5 py-1 rounded-full">
              Modules Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ModuleCard
              icon={<CheckCircle size={22} className="text-green-600" />}
              title="Visa Status"
              value={dashboardData.visa_status}
              subValue={
                dashboardData.visa_file
                  ? "Download Available"
                  : dashboardData.visa_status === "---"
                  ? "Not Required"
                  : "Documentation Pending"
              }
              bgColor="bg-green-50"
              file={dashboardData.visa_file}
            />

            <ModuleCard
              icon={<Plane size={22} className="text-blue-600" />}
              title="Travel Itinerary"
              value={`Dep: ${dashboardData.travel?.departure || "TBD"}`}
              subValue={`Arr: ${dashboardData.travel?.arrival || "TBD"}`}
              bgColor="bg-blue-50"
            />

            <ModuleCard
              icon={<Bed size={22} className="text-indigo-600" />}
              title="Accommodation"
              value={
                dashboardData.accommodation?.room
                  ? `Room ${dashboardData.accommodation.room}`
                  : "Not Assigned"
              }
              subValue={`Block ${dashboardData.accommodation?.block || "-"} Assigned`}
              bgColor="bg-indigo-50"
            />

            <ModuleCard
              icon={<Bus size={22} className="text-orange-600" />}
              title="Local Transport"
              value={
                dashboardData.transport?.bus_no
                  ? `Bus ${dashboardData.transport.bus_no}`
                  : "TBD"
              }
              subValue={`Reporting: ${dashboardData.transport?.reporting_time || "TBD"}`}
              bgColor="bg-orange-50"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// ... ModuleCard remains the same
// --- Reusable Compact Module Component ---
const ModuleCard = ({ icon, title, value, subValue, bgColor, file }) => (
  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer group flex flex-col justify-between h-40">

    {/* Top Row */}
    <div className="flex items-center gap-3">
      <div className={`w-10 h-10 rounded-lg ${bgColor} flex items-center justify-center shrink-0`}>
        {icon}
      </div>
      <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider">
        {title}
      </h3>
    </div>

    {/* Bottom */}
    <div className="mt-auto">
      <div className="text-xl font-bold text-slate-800">{value}</div>

      <div className="flex items-center justify-between mt-1">
        <p className="text-xs text-slate-500 font-medium truncate pr-2">
          {subValue}
        </p>

        <ChevronRight
          size={16}
          className="text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0"
        />
      </div>

      {/* 🔥 NEW: DOWNLOAD BUTTON */}
      {file && (
        <a
          href={`${import.meta.env.VITE_BACKEND_URL}/${file}`}
          target="_blank"
          className="mt-2 inline-block text-xs text-blue-600 underline"
        >
          Download Visa
        </a>
      )}
    </div>
  </div>
);

export default ParticipantDashboard;
