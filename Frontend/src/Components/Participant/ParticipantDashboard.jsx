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
} from "lucide-react";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import ParticipantDashboardSkeleton from "./ParticipantDashboardSkeleton";
import DashboardErrorState from "./DashboardErrorState";

const ParticipantDashboard = () => {
  const { user, loading: authloding } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const handleDownloadFile = async (
    fileEndpoint,
    fileName = "ARPS VISA.pdf",
  ) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/download-visa/${fileEndpoint}`,
        {
          method: "GET",
          credentials: "include",
        },
      );

      if (!response.ok) throw new Error("File download failed");

      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;

      // 4. Set the download attribute (filename the user sees)
      link.setAttribute("download", fileName);

      // 5. Append, click, and cleanup
      document.body.appendChild(link);
      link.click();

      // Cleanup: remove element and revoke URL to save memory
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download Error:", err);
      setError("Unable to download the file. Please try again later.");
    }
  };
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
  const fetchDashboard = async () => {
    setError(null); // Reset previous errors
    setLoading(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/dashboard`,
        {
          method: "GET",
          credentials: "include",
        },
      );

      if (response.ok) {
        const data = await response.json();
        setDashboardData(data);
      } else {
        // Handle HTTP errors like 401 or 500
        setError("Failed to load dashboard data. Please try again.");
      }
    } catch (err) {
      // Handle Network/CORS errors
      setError("Connection error. Please check your internet.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading || authloding) {
    return <ParticipantDashboardSkeleton />;
  }

  // Fallback if data fails to load
  if (error) {
    return <DashboardErrorState onRetry={() => fetchDashboard()} />;
  }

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
                    {dashboardData.photo_path ? (
                      <img
                        src={`${import.meta.env.VITE_BACKEND_URL}/${dashboardData.photo_path}`}
                        alt="Profile photo"
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      <User size={40} className="text-slate-300" />
                    )}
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
                  {user?.name || "User"}
                </h2>
                <p className="text-sm text-slate-500 font-medium">
                  ID: {dashboardData.badge_id}{" "}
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
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer group flex flex-col justify-between h-40">
              {/* Top Row */}
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center shrink-0`}
                >
                  <CheckCircle size={22} className="text-green-600" />
                </div>
                <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider">
                  Visa Status
                </h3>
              </div>

              {/* Bottom */}
              <div className="mt-auto">
                <div className="text-xl font-bold text-slate-800">
                  {dashboardData.visa_status}
                </div>

                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-slate-500 font-medium truncate pr-2">
                    {dashboardData.visa_file
                      ? "Download Available"
                      : dashboardData.visa_status === "---"
                        ? "Not Required"
                        : "Documentation Pending"}
                  </p>

                  <ChevronRight
                    size={16}
                    className="text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </div>

                {/* 🔥 NEW: DOWNLOAD BUTTON */}
                {dashboardData.visa_file && (
                  <button
                    onClick={() =>
                      handleDownloadFile(
                        dashboardData.visa_file,
                        "My_Visa_Document.pdf",
                      )
                    }
                    className="mt-2 text-xs text-blue-600 underline bg-transparent border-none cursor-pointer"
                  >
                    Download Visa
                  </button>
                )}
              </div>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer group flex flex-col justify-between h-40">
              {/* Top Row */}
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center shrink-0`}
                >
                  <Plane size={22} className="text-blue-600" />
                </div>
                <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider">
                  Travel Itinerary
                </h3>
              </div>

              {/* Bottom */}
              <div className="mt-auto">
                <div className="text-xl font-bold text-slate-800">
                  {`Dep: ${dashboardData.travel?.departure || "TBD"}`}
                </div>

                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-slate-500 font-medium truncate pr-2">
                    {`Arr: ${dashboardData.travel?.arrival || "TBD"}`}
                  </p>

                  <ChevronRight
                    size={16}
                    className="text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </div>
              </div>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer group flex flex-col justify-between h-40">
              {/* Top Row */}
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0`}
                >
                  <Bed size={22} className="text-indigo-600" />
                </div>
                <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider">
                  Accomodation
                </h3>
              </div>

              {/* Bottom */}
              <div className="mt-auto">
                <div className="text-xl font-bold text-slate-800">
                  {dashboardData.accommodation?.room
                    ? `Room ${dashboardData.accommodation.room}`
                    : "Not Assigned"}
                </div>

                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-slate-500 font-medium truncate pr-2">
                    {`Block ${dashboardData.accommodation?.block || "-"} Assigned`}
                  </p>

                  <ChevronRight
                    size={16}
                    className="text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </div>
              </div>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer group flex flex-col justify-between h-40">
              {/* Top Row */}
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center shrink-0`}
                >
                  <Bus size={22} className="text-orange-600" />
                </div>
                <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider">
                  Local Transport
                </h3>
              </div>

              {/* Bottom */}
              <div className="mt-auto">
                <div className="text-xl font-bold text-slate-800">
                  {dashboardData.transport?.bus_no
                    ? `Bus ${dashboardData.transport.bus_no}`
                    : "TBD"}
                </div>

                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-slate-500 font-medium truncate pr-2">
                    {`Reporting: ${dashboardData.transport?.reporting_time || "TBD"}`}
                  </p>

                  <ChevronRight
                    size={16}
                    className="text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </div>
              </div>
            </div>
            <Link
              to="/accompany"
              className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer group flex flex-col justify-between h-40"
            >
              {/* Top Row */}
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0`}
                >
                  <Users size={22} className="text-indigo-600" />
                </div>
                <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider">
                  Accompany
                </h3>
              </div>

              {/* Bottom */}
              <div className="mt-auto">
                <div className="text-xl font-bold text-slate-800">
                  {dashboardData.accompany?.count
                    ? `Accompanying: ${dashboardData.accompany.count}`
                    : "0"}
                </div>

                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-slate-500 font-medium truncate pr-2">
                    Accompanying Person Info
                  </p>

                  <ChevronRight
                    size={16}
                    className="text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParticipantDashboard;
