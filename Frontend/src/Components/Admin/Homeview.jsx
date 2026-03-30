import React, { useState, useEffect, useCallback } from "react";
import { User, QrCode, Download, AlertCircle, RefreshCw } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import HomeLoadingSkeleton from "./HomeLoadingSkeleton";

const HomeView = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  console.log(user);
  const handleDownloadBadge = async () => {
    try {
      // 1. Prepare the Data
      const qrData = JSON.stringify({ badge_id: dashboardData.badge_id });
      const participantName = user?.name || "Participant";
      const badgeIdText = `ID: ${dashboardData.badge_id}`;

      // 2. Generate QR Code as a Base64 Image
      // We use a high error correction level (H) for better scanning reliability
      const qrCodeDataUrl = await QRCode.toDataURL(qrData, {
        width: 400,
        margin: 2,
        errorCorrectionLevel: "H",
      });

      // 3. Initialize jsPDF (Standard A4 or custom size)
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a6", // Smaller size suitable for badges
      });

      const pageWidth = doc.internal.pageSize.getWidth();

      // 4. Add QR Code to PDF
      // (image, x, y, width, height)
      const qrSize = 60;
      const xCenter = (pageWidth - qrSize) / 2;
      doc.addImage(qrCodeDataUrl, "PNG", xCenter, 15, qrSize, qrSize);

      // 5. Add Text Details
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(30, 41, 59); // Slate-800
      doc.text(participantName, pageWidth / 2, 85, { align: "center" });

      // Change "medium" to "normal" here 👇
      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.setTextColor(100, 116, 139); // Slate-500
      doc.text(badgeIdText, pageWidth / 2, 95, { align: "center" });

      // 6. Finalize and Save
      doc.save(`${participantName}_ARPS_Badge.pdf`);
    } catch (err) {
      console.error("Failed to generate PDF badge:", err);
    }
  };
  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/dashboard`,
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
            errorMessage = "Admin access required.";
          else if (response.status >= 500)
            errorMessage = "Internal server error. Please try again later.";
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      setDashboardData(data);
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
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
    <div className="animate-fadeIn pb-10 font-sans">
      <h2 className="text-2xl font-bold text-slate-900 mb-6">
        Welcome Back, {user?.name || "Admin"}
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile & QR Badge Section */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="h-20 bg-gradient-to-r from-slate-800 to-slate-600"></div>
            <div className="px-6 pb-6 relative">
              <div className="absolute -top-10 left-6">
                <div className="w-20 h-20 bg-white rounded-full p-1 shadow-sm">
                  <div className="w-full h-full bg-slate-100 rounded-full flex items-center justify-center overflow-hidden">
                    {/* ✅ Corrected to flat mapping: dashboardData?.photo_path */}
                    {dashboardData?.photo_path ? (
                      <img
                        src={`${import.meta.env.VITE_BACKEND_URL}/${dashboardData.photo_path}`}
                        alt="Admin Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User size={40} className="text-slate-300" />
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-14">
                <h3 className="text-xl font-bold text-slate-800">
                  {user?.name || "Administrator"}
                </h3>
                {/* ✅ Corrected to flat mapping: dashboardData?.badge_id */}
                <p className="text-sm text-slate-500 font-medium mt-1">
                  ID: {dashboardData?.badge_id || "ADM-000"}
                </p>
                <span className="mt-3 inline-block bg-blue-50 text-blue-700 text-xs px-2.5 py-1 rounded-md font-semibold border border-blue-100">
                  System Administrator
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
                Admin E-Badge
              </h3>
              <p className="text-xs text-slate-500 mb-3">Master Entry Pass</p>
              <button
                onClick={handleDownloadBadge}
                className="text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 px-3 rounded-md transition-colors flex items-center gap-1.5 w-max"
              >
                <Download size={14} /> Download
              </button>
            </div>
          </div>
        </div>

        {/* Statistics Grid Section */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <p className="text-sm font-medium text-slate-500">
                Total Participants
              </p>
              {/* ✅ Corrected flat mapping */}
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {dashboardData?.total_participants || 0}
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <p className="text-sm font-medium text-slate-500">
                Total Volunteers
              </p>
              {/* ✅ Corrected flat mapping */}
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {dashboardData?.total_volunteers || 0}
              </p>
            </div>

            <div className="bg-orange-50 p-6 rounded-xl shadow-sm border border-orange-100">
              <p className="text-sm font-medium text-orange-600">
                Pending Participant Approvals
              </p>
              {/* ✅ Corrected flat mapping */}
              <p className="text-3xl font-bold text-orange-700 mt-2">
                {dashboardData?.pending_participants || 0}
              </p>
            </div>

            <div className="bg-orange-50 p-6 rounded-xl shadow-sm border border-orange-100">
              <p className="text-sm font-medium text-orange-600">
                Pending Volunteer Approvals
              </p>
              {/* ✅ Corrected flat mapping */}
              <p className="text-3xl font-bold text-orange-700 mt-2">
                {dashboardData?.pending_volunteers || 0}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomeView;
