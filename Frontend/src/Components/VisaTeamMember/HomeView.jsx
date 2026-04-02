import React, { useState, useEffect, useCallback } from "react";
import {
  User,
  QrCode,
  Download,
  AlertCircle,
  RefreshCw,
  FileText,
  CheckCircle,
  Clock,
  Target,
  Loader2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import HomeLoadingSkeleton from "./HomeLoadingSkeleton"; // Assume you have this

const HomeView = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleDownloadBadge = async () => {
    try {
      const qrData = JSON.stringify({ badge_id: dashboardData.badge_id });
      const participantName =
        dashboardData.full_name || user?.name || "Volunteer";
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

      doc.save(`${participantName}_Volunteer_Badge.pdf`);
    } catch (err) {
      console.error("Failed to generate PDF badge:", err);
    }
  };

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Adjust the prefix (/volunteer) to match your exact FastAPI router prefix
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/visa-member/profile`,
        {
          method: "GET",
          credentials: "include",
        },
      );

      if (!response.ok) {
        let errorMessage = "An unexpected error occurred.";
        try {
          const errorData = await response.json();
          errorMessage =
            errorData.detail ||
            errorData.message ||
            `Server Error: ${response.status}`;
        } catch (parseError) {
          if (response.status === 401)
            errorMessage = "Session expired. Please log in again.";
          else if (response.status === 403)
            errorMessage = "Volunteer access required.";
          else if (response.status >= 500)
            errorMessage = "Internal server error. Please try again later.";
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      setDashboardData(data);
    } catch (err) {
      console.error("Error fetching profile data:", err);
      if (err.message === "Failed to fetch") {
        setError(
          "Network error: Unable to connect to the server. Please check your internet connection.",
        );
      } else {
        setError(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Calculate completion percentage
  const completionRate =
    dashboardData?.total_applications > 0
      ? Math.round(
          (dashboardData.completed / dashboardData.total_applications) * 100,
        )
      : 0;

  // =========================
  // SKELETON LOADER
  // =========================
  if (isLoading) {
    return <HomeLoadingSkeleton />;
  }

  // =========================
  // ERROR STATE
  // =========================
  if (error) {
    return (
      <div className="animate-fadeIn pb-10 font-sans flex flex-col items-center justify-center min-h-[60vh]">
        <div className="bg-red-50 border border-red-100 p-8 rounded-2xl max-w-md w-full text-center shadow-sm">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={32} />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">
            Oops! Something went wrong
          </h3>
          <p className="text-sm text-slate-600 mb-6">{error}</p>
          <button
            onClick={loadDashboard}
            className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium py-2.5 px-5 rounded-lg transition-colors"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // =========================
  // ACTUAL RENDER
  // =========================
  return (
    <div className="animate-fadeIn pb-12 font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
      <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-6 sm:mb-10">
        Welcome Back, {dashboardData?.full_name?.split(" ")[0] || "Volunteer"}
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile & QR Badge Section */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Using a teal/emerald gradient to visually distinguish volunteers from leads */}
            <div className="h-20 bg-gradient-to-r from-emerald-600 to-teal-500"></div>
            <div className="px-6 pb-6 relative">
              <div className="absolute -top-10 left-6">
                <div className="w-20 h-20 bg-white rounded-full p-1 shadow-sm">
                  <div className="w-full h-full bg-slate-100 rounded-full flex items-center justify-center overflow-hidden">
                    {dashboardData?.photo ? (
                      <img
                        src={`${import.meta.env.VITE_BACKEND_URL}/visa-member/file/preview?path=${encodeURIComponent(dashboardData.photo)}`}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User size={40} className="text-slate-300" />
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-14">
                <h3 className="text-xl font-bold text-slate-800 truncate">
                  {dashboardData?.full_name || "Volunteer"}
                </h3>
                <p className="text-sm text-slate-500 font-medium mt-1 font-mono">
                  ID: {dashboardData?.badge_id || "VOL-000"}
                </p>
                <span className="mt-3 inline-block bg-emerald-50 text-emerald-700 text-xs px-2.5 py-1 rounded-md font-bold border border-emerald-100 uppercase tracking-wider">
                  Visa Team Member
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center gap-4">
            <div className="bg-white border-2 border-slate-100 p-2 rounded-lg shrink-0">
              <QrCode size={70} className="text-slate-800" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-slate-800 mb-1">
                E-Badge Ready
              </h3>
              <p className="text-xs text-slate-500 mb-3">
                Official Access Pass
              </p>
              <button
                onClick={handleDownloadBadge}
                className="text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 px-3 rounded-md transition-colors flex items-center justify-center gap-1.5 w-full sm:w-max shadow-sm"
              >
                <Download size={14} /> Download PDF
              </button>
            </div>
          </div>
        </div>

        {/* Statistics Grid Section */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Total Allocated Tasks */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-center">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <FileText size={20} />
                </div>
                <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                  Total Tasks
                </p>
              </div>
              <p className="text-3xl font-bold text-slate-900 ml-11">
                {dashboardData?.total_applications || 0}
              </p>
            </div>

            {/* Pending Tasks */}
            <div className="bg-amber-50 p-6 rounded-xl shadow-sm border border-amber-100 flex flex-col justify-center">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
                  <Clock size={20} />
                </div>
                <p className="text-sm font-bold text-amber-700 uppercase tracking-wider">
                  Pending Action
                </p>
              </div>
              <p className="text-3xl font-bold text-amber-800 ml-11">
                {dashboardData?.pending || 0}
              </p>
            </div>

            {/* Completed Tasks */}
            <div className="bg-emerald-50 p-6 rounded-xl shadow-sm border border-emerald-100 flex flex-col justify-center">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                  <CheckCircle size={20} />
                </div>
                <p className="text-sm font-bold text-emerald-700 uppercase tracking-wider">
                  Visas Approved
                </p>
              </div>
              <p className="text-3xl font-bold text-emerald-800 ml-11">
                {dashboardData?.completed || 0}
              </p>
            </div>

            {/* Progress / Completion Rate */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-center">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                    <Target size={20} />
                  </div>
                  <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                    Completion Rate
                  </p>
                </div>
                <span className="text-xl font-bold text-indigo-600">
                  {completionRate}%
                </span>
              </div>

              <div className="ml-11 mt-3">
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-indigo-500 h-2.5 rounded-full transition-all duration-1000 ease-out"
                    style={{ width: `${completionRate}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomeView;
