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
} from "lucide-react";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { useAuth } from "../../context/AuthContext";
import ParticipantDashboardSkeleton from "./ParticipantDashboardSkeleton";
import DashboardErrorState from "./DashboardErrorState";

// Import your sub-components
import AccompanyView from "../Accompany/AccompanyView";
import ParticipantEditProfile from "./ParticipantEditProfile";
import ViewerAccess from "./ViewerAccess";

const ParticipantDashboard = () => {
  const { user, loading: authloding } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  console.log(dashboardData);

  // Tracks which module is currently open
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

  const handleDownloadBadge = async () => {
    try {
      const qrData = JSON.stringify({ badge_id: dashboardData.badge_id });
      const participantName = user?.name || "Participant";
      const badgeIdText = `ID: ${dashboardData.badge_id}`;

      const qrCodeDataUrl = await QRCode.toDataURL(qrData, {
        width: 400,
        margin: 2,
        errorCorrectionLevel: "H",
      });

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a6",
      });
      const pageWidth = doc.internal.pageSize.getWidth();
      const qrSize = 60;
      const xCenter = (pageWidth - qrSize) / 2;

      doc.addImage(qrCodeDataUrl, "PNG", xCenter, 15, qrSize, qrSize);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(30, 41, 59);
      doc.text(participantName, pageWidth / 2, 85, { align: "center" });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.setTextColor(100, 116, 139);
      doc.text(badgeIdText, pageWidth / 2, 95, { align: "center" });
      doc.save(`${participantName}_ARPS_Badge.pdf`);
    } catch (err) {
      console.error("Failed to generate PDF badge:", err);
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
  // CONDITIONAL RENDER: Active Module
  // =========================================================
  if (activeModule) {
    return (
      <div className="min-h-screen bg-slate-50 font-sans pb-10">
        <div className="p-4 md:p-6 max-w-7xl mx-auto">
          <button
            onClick={() => setActiveModule(null)}
            className="mb-6 flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 py-2.5 px-4 rounded-xl shadow-sm hover:shadow transition-all"
          >
            <ArrowLeft size={16} /> Back to Dashboard
          </button>

          {/* Module Routing */}
          {activeModule === "edit-profile" && (
            <ParticipantEditProfile user={user} dashboardData={dashboardData} />
          )}
          {activeModule === "accompany" && <AccompanyView />}
          {activeModule === "visa" && (
            <div className="p-8 bg-white rounded-xl border border-slate-200">
              Visa Module
            </div>
          )}
          {activeModule === "travel" && (
            <div className="p-8 bg-white rounded-xl border border-slate-200">
              Travel Module
            </div>
          )}
          {activeModule === "accommodation" && (
            <div className="p-8 bg-white rounded-xl border border-slate-200">
              Accommodation Module
            </div>
          )}
          {activeModule === "transport" && (
            <div className="p-8 bg-white rounded-xl border border-slate-200">
              Transport Module
            </div>
          )}
          {activeModule === "viewer-access" && (
            <ViewerAccess
              pranth_viewer={dashboardData.pranth_viewer}
              arab_viewer={dashboardData.arab_viewer}
            />
          )}
        </div>
      </div>
    );
  }

  // =========================================================
  // DEFAULT RENDER: Main Dashboard
  // =========================================================
  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-10">
      <div className="p-4 md:p-6 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4">
        {/* ⬅️ LEFT COLUMN */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="h-24 bg-gradient-to-r from-blue-600 to-indigo-600"></div>
            <div className="px-6 pb-6 relative">
              <div className="absolute -top-12 left-6">
                <div className="w-24 h-24 bg-white rounded-full p-1.5 shadow-sm">
                  <div className="w-full h-full bg-slate-100 rounded-full flex items-center justify-center overflow-hidden">
                    {dashboardData.photo_path ? (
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

              {/* 🔥 NEW: Edit Button now updates local state instead of URL */}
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
                  ID: {dashboardData.badge_id}
                </p>
              </div>

              <div className="w-full mt-6 pt-5 border-t border-slate-100">
                <div className="flex justify-between text-sm font-bold text-slate-600 mb-2">
                  <span>Profile Completion</span>
                  <span
                    className={
                      dashboardData.profile_completion === 100
                        ? "text-emerald-600"
                        : "text-amber-600"
                    }
                  >
                    {dashboardData.profile_completion || 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ${dashboardData.profile_completion === 100 ? "bg-emerald-500" : "bg-amber-500"}`}
                    style={{ width: `${dashboardData.profile_completion}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* QR CARD */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-center gap-5">
            <div className="bg-white border-2 border-slate-100 p-2 rounded-xl shrink-0">
              <QrCode size={64} className="text-slate-800" />
            </div>
            <div className="flex-1">
              <h3 className="text-base font-bold text-slate-800 mb-1">
                E-Badge Ready
              </h3>
              <p className="text-sm text-slate-500 mb-4">
                ARPS 2026 Entry Pass
              </p>
              <button
                onClick={handleDownloadBadge}
                className="text-sm font-bold bg-slate-900 hover:bg-slate-800 text-white py-2 px-4 rounded-xl transition-colors flex items-center gap-2 shadow-sm w-full justify-center"
              >
                <Download size={16} /> Download Badge
              </button>
            </div>
          </div>
        </div>

        {/* ➡️ RIGHT COLUMN */}
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between mb-5 px-1">
            <h2 className="text-xl font-bold text-slate-800">
              Logistics Overview
            </h2>
            <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-100 px-3 py-1 rounded-full uppercase tracking-wider">
              Modules Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* VISA CARD */}
            <div
              onClick={() => setActiveModule("visa")}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between h-44"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                  <CheckCircle size={24} className="text-emerald-600" />
                </div>
                <h3 className="text-base font-bold text-slate-700">
                  Visa Status
                </h3>
              </div>
              <div className="mt-auto">
                <div className="text-2xl font-bold text-slate-900">
                  {dashboardData.visa_status}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-sm text-slate-500 font-medium truncate pr-2">
                    {dashboardData.visa_file
                      ? "Download Available"
                      : dashboardData.visa_status === "---"
                        ? "Not Required"
                        : "Documentation Pending"}
                  </p>
                  <ChevronRight
                    size={18}
                    className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition-all shrink-0"
                  />
                </div>
                {dashboardData.visa_file && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownloadFile(
                        dashboardData.visa_file,
                        "My_Visa_Document.pdf",
                      );
                    }}
                    className="mt-3 text-sm font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors"
                  >
                    <Download size={14} /> Download PDF
                  </button>
                )}
              </div>
            </div>

            {/* TRAVEL ITINERARY CARD */}
            <div
              onClick={() => setActiveModule("travel")}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between h-44"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                  <Plane size={24} className="text-blue-600" />
                </div>
                <h3 className="text-base font-bold text-slate-700">
                  Travel Itinerary
                </h3>
              </div>
              <div className="mt-auto">
                <div className="text-2xl font-bold text-slate-900">{`Dep: ${dashboardData.travel?.departure || "TBD"}`}</div>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-sm text-slate-500 font-medium truncate pr-2">{`Arr: ${dashboardData.travel?.arrival || "TBD"}`}</p>
                  <ChevronRight
                    size={18}
                    className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition-all shrink-0"
                  />
                </div>
              </div>
            </div>

            {/* ACCOMMODATION CARD */}
            <div
              onClick={() => setActiveModule("accommodation")}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between h-44"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                  <Bed size={24} className="text-indigo-600" />
                </div>
                <h3 className="text-base font-bold text-slate-700">
                  Accommodation
                </h3>
              </div>
              <div className="mt-auto">
                <div className="text-2xl font-bold text-slate-900">
                  {dashboardData.accommodation?.room
                    ? `Room ${dashboardData.accommodation.room}`
                    : "Not Assigned"}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-sm text-slate-500 font-medium truncate pr-2">
                    {`Block ${dashboardData.accommodation?.block || "-"} Assigned`}
                  </p>
                  <ChevronRight
                    size={18}
                    className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition-all shrink-0"
                  />
                </div>
              </div>
            </div>

            {/* LOCAL TRANSPORT CARD */}
            <div
              onClick={() => setActiveModule("transport")}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between h-44"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center shrink-0">
                  <Bus size={24} className="text-orange-600" />
                </div>
                <h3 className="text-base font-bold text-slate-700">
                  Local Transport
                </h3>
              </div>
              <div className="mt-auto">
                <div className="text-2xl font-bold text-slate-900">
                  {dashboardData.transport?.bus_no
                    ? `Bus ${dashboardData.transport.bus_no}`
                    : "TBD"}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-sm text-slate-500 font-medium truncate pr-2">
                    {`Reporting: ${dashboardData.transport?.reporting_time || "TBD"}`}
                  </p>
                  <ChevronRight
                    size={18}
                    className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition-all shrink-0"
                  />
                </div>
              </div>
            </div>

            {/* ACCOMPANY CARD */}
            <div
              onClick={() => setActiveModule("accompany")}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between h-44"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
                  <Users size={24} className="text-purple-600" />
                </div>
                <h3 className="text-base font-bold text-slate-700">
                  Accompanying People
                </h3>
              </div>
              <div className="mt-auto">
                <div className="text-2xl font-bold text-slate-900">
                  {dashboardData.accompany?.count
                    ? `${dashboardData.accompany.count} Registered`
                    : "0 Registered"}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-sm text-slate-500 font-medium truncate pr-2">
                    Accompanying
                  </p>
                  <ChevronRight
                    size={18}
                    className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition-all shrink-0"
                  />
                </div>
              </div>
            </div>
            {(dashboardData?.pranth_viewer || dashboardData?.arab_viewer) && (
              <div
                onClick={() => setActiveModule("viewer-access")}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between h-44"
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
                  {/* Dynamically show which access they have since they cannot have both */}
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParticipantDashboard;
