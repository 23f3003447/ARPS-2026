import { useState, useEffect } from "react";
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
  Users,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Clock,
  Link2,
} from "lucide-react";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { useAuth } from "../../context/AuthContext";
import ParticipantDashboardSkeleton from "./ParticipantDashboardSkeleton";
import DashboardErrorState from "./DashboardErrorState";
import Day1ShowFlow from "./Day1ShowFlow";
import Day2ShowFlow from "./Day2ShowFlow";

// Import your sub-components
import AccompanyView from "../Accompany/AccompanyView";
import ParticipantEditProfile from "./ParticipantEditProfile";
import ViewerAccess from "./ViewerAccess";

const ParticipantDashboard = () => {
  const { user, loading: authloding } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Tracks which active sub-module or layout view is currently mounted
  const [activeModule, setActiveModule] = useState(null);

  const handleDownloadFile = async (
    fileEndpoint,
    fileName = "ARPS VISA.pdf",
  ) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/download-visa/${fileEndpoint}`,
        { method: "GET", credentials: "include" },
      );

      if (!response.ok) throw new Error("File download failed");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", fileName);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download Error:", err);
      setError("Unable to download the file. Please try again later.");
    }
  };

  const fetchDashboard = async () => {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/dashboard`,
        { method: "GET", credentials: "include" },
      );

      if (response.ok) {
        const data = await response.json();
        setDashboardData(data);
      } else {
        setError("Failed to load dashboard data. Please try again.");
      }
    } catch (err) {
      setError("Connection error. Please check your internet.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading || authloding) return <ParticipantDashboardSkeleton />;
  if (error) return <DashboardErrorState onRetry={() => fetchDashboard()} />;

  // =========================================================
  // CONDITIONAL OVERLAY RENDER: Full screen sub-routing components
  // =========================================================
  if (activeModule === "edit-profile" || activeModule === "viewer-access") {
    return (
      <div className="min-h-screen bg-slate-50 font-sans pb-10">
        <div className="p-4 md:p-6 max-w-7xl mx-auto">
          <button
            onClick={() => setActiveModule(null)}
            className="mb-6 flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 py-2.5 px-4 rounded-xl shadow-sm hover:shadow transition-all"
          >
            <ArrowLeft size={16} /> Back to Dashboard
          </button>

          {activeModule === "edit-profile" && (
            <ParticipantEditProfile
              user={user}
              initialData={dashboardData}
              onRefreshData={fetchDashboard}
            />
          )}
          {activeModule === "viewer-access" && (
            <ViewerAccess
              pranth_viewer={dashboardData?.pranth_viewer}
              arab_viewer={dashboardData?.arab_viewer}
            />
          )}
        </div>
      </div>
    );
  }

  // =========================================================
  // DEFAULT GRID LAYOUT: Left Column Persistent Base Controls
  // =========================================================
  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-10">
      <div className="p-4 md:p-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4">
        {/* ⬅️ LEFT PERSISTENT BASE COLUMN */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="h-24 bg-gradient-to-r from-blue-600 to-indigo-600"></div>
            <div className="px-6 pb-6 relative">
              <div className="absolute -top-12 left-6">
                <div className="w-24 h-24 bg-white rounded-full p-1.5 shadow-sm">
                  <div className="w-full h-full bg-slate-100 rounded-full flex items-center justify-center overflow-hidden">
                    {dashboardData?.photo_path ? (
                      <img
                        src={`${import.meta.env.VITE_BACKEND_URL}/${dashboardData.photo_path}`}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User size={40} className="text-slate-300" />
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setActiveModule("edit-profile")}
                className="absolute top-4 right-6 text-sm text-blue-600 font-bold flex items-center gap-1.5 hover:text-blue-700 hover:bg-blue-100 transition-colors bg-blue-50 px-4 py-2 rounded-lg"
              >
                <Edit3 size={16} /> Edit Profile
              </button>

              <div className="pt-16">
                <h2 className="text-2xl font-bold text-slate-800 tracking-tight">
                  {user?.name || "Participant Name"}
                </h2>
                <p className="text-sm text-slate-500 font-mono mt-1 bg-slate-100 w-max px-2 py-0.5 rounded border border-slate-200">
                  ID: {dashboardData?.badge_id}
                </p>
              </div>

              <div className="w-full mt-6 pt-5 border-t border-slate-100">
                <div className="flex justify-between text-sm font-bold text-slate-600 mb-2">
                  <span>Profile Completion</span>
                  <span
                    className={
                      dashboardData?.profile_completion === 100
                        ? "text-emerald-600"
                        : "text-amber-600"
                    }
                  >
                    {dashboardData?.profile_completion || 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ${dashboardData?.profile_completion === 100 ? "bg-emerald-500" : "bg-amber-500"}`}
                    style={{
                      width: `${dashboardData?.profile_completion || 0}%`,
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* INTERACTIVE MEET MODULE */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-3 h-3 rounded-full animate-pulse shrink-0 ${dashboardData?.google_meet_link ? "bg-emerald-500" : "bg-amber-500"}`}
              ></div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  Virtual Check-In Room
                </h4>
                <p className="text-xs text-slate-400">
                  Live Coordinator Briefings
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-left">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Meet Date
                </p>
                <p className="text-xs font-semibold text-slate-700 font-mono mt-0.5">
                  {dashboardData?.meet_date
                    ? new Date(dashboardData.meet_date).toLocaleDateString(
                        "en-US",
                        { day: "numeric", month: "short", year: "numeric" },
                      )
                    : "To Be Announced"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Meet Time
                </p>
                <p className="text-xs font-semibold text-slate-700 font-mono mt-0.5">
                  {dashboardData?.meet_time || "To Be Announced"}
                </p>
              </div>
            </div>

            {dashboardData?.google_meet_link && (
              <a
                href={dashboardData.google_meet_link}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center text-xs font-bold text-white bg-blue-600 border border-blue-700 rounded-xl py-3 px-4 hover:bg-blue-700 transition-all shadow-sm animate-fade-in"
              >
                Join Google Meet Room
              </a>
            )}
          </div>
        </div>

        {/* ➡️ RIGHT MODULE SEGMENT WORKSPACE */}
        <div className="lg:col-span-8 space-y-6">
          {/* TAB BAR HEADER CONTROLS */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 px-1 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200 w-full sm:w-auto">
              <button
                onClick={() => setActiveModule(null)}
                className={`flex-1 sm:flex-none text-center text-sm font-bold py-2 px-6 rounded-lg transition-all ${
                  activeModule !== "day1" && activeModule !== "day2"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                Overview Feed
              </button>
              <button
                onClick={() => setActiveModule("day1")}
                className={`flex-1 sm:flex-none text-center text-sm font-bold py-2 px-6 rounded-lg transition-all ${
                  activeModule === "day1"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                Day 1 Flow
              </button>
              <button
                onClick={() => setActiveModule("day2")}
                className={`flex-1 sm:flex-none text-center text-sm font-bold py-2 px-6 rounded-lg transition-all ${
                  activeModule === "day2"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                Day 2 Flow
              </button>
            </div>
          </div>

          {/* DYNAMIC MODULE DISPLAY DESK */}
          <div className="space-y-6">
            {/* 1. If Day 1 tab active */}
            {activeModule === "day1" && (
              <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-sm animate-fade-in">
                <Day1ShowFlow />
              </div>
            )}

            {/* 2. If Day 2 tab active */}
            {activeModule === "day2" && (
              <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-sm animate-fade-in">
                <Day2ShowFlow />
              </div>
            )}

            {/* 3. Base Overview Tab: Renders Agenda, Viewer Access, & Announcements */}
            {activeModule !== "day1" && activeModule !== "day2" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-fade-in">
                {/* VIEWER ACCESS NOTIFICATION PASS */}
                {(dashboardData?.pranth_viewer ||
                  dashboardData?.arab_viewer) && (
                  <div
                    onClick={() => setActiveModule("viewer-access")}
                    className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between h-44 md:col-span-2"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center shrink-0">
                        <CheckCircle2 size={24} className="text-green-600" />
                      </div>
                      <h3 className="text-base font-bold text-slate-700">
                        Viewer Access
                      </h3>
                    </div>

                    <div className="mt-auto">
                      <div className="text-2xl font-bold text-slate-900">
                        {dashboardData.pranth_viewer
                          ? "Pranth Viewer"
                          : "Arab Viewer"}
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <p className="text-sm text-slate-500 font-medium truncate pr-2">
                          Access Granted
                        </p>
                        <ChevronRight
                          size={18}
                          className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition-all shrink-0"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* AGENDA TIMELINE CARD */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:col-span-2 space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <div className="p-1.5 bg-amber-50 rounded-lg text-amber-600">
                      <FileText size={18} />
                    </div>
                    <h3 className="text-base font-bold text-slate-800">
                      Agenda
                    </h3>
                  </div>
                  <div className="space-y-3">
                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                          AR 2026 Update
                        </span>
                        <span className="text-[12px] font-medium text-slate-700 font-mono">
                          {dashboardData?.agenda_date
                            ? new Date(
                                dashboardData.agenda_date,
                              ).toLocaleDateString("en-US", {
                                day: "numeric",
                                month: "short",
                                year: "2-digit",
                              })
                            : "Recent"}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-700">
                        {dashboardData?.agenda_title ||
                          "No Scheduled Agenda Items"}
                      </p>
                      <p className="text-sm text-slate-600 leading-normal whitespace-pre-line">
                        {dashboardData?.agenda_content ||
                          "There are no active timeline tracks pushed to your agenda feed at this moment."}
                      </p>
                    </div>
                  </div>
                </div>

                {/* OFFICIAL ANNOUNCEMENTS MATRIX CARD */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:col-span-2 space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <div className="p-1.5 bg-blue-50 rounded-lg text-blue-600">
                      <FileText size={18} />
                    </div>
                    <h3 className="text-base font-bold text-slate-800">
                      Official Announcements
                    </h3>
                  </div>
                  <div className="space-y-3">
                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                          AR 2026 Announcement
                        </span>
                        <span className="text-[12px] font-medium text-slate-700 font-mono">
                          {dashboardData?.announcement_date
                            ? new Date(
                                dashboardData.announcement_date,
                              ).toLocaleDateString("en-US", {
                                day: "numeric",
                                month: "short",
                                year: "2-digit",
                              })
                            : "Recent"}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-700">
                        {dashboardData?.announcement_title ||
                          "No Current Announcements"}
                      </p>
                      <p className="text-sm text-slate-600 leading-normal whitespace-pre-line">
                        {dashboardData?.announcement_content ||
                          "There are no active notification alerts pushed to your workspace feed at this moment."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParticipantDashboard;
