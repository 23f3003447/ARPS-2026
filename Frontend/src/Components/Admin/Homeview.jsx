import { useState, useEffect, useCallback } from "react";
import {
  User,
  QrCode,
  Download,
  AlertCircle,
  RefreshCw,
  BarChart3,
  FileSpreadsheet,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import HomeLoadingSkeleton from "./HomeLoadingSkeleton";

const HomeView = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleDownloadBadge = async () => {
    try {
      const qrData = JSON.stringify({
        badge_id: dashboardData?.badge_id || "N/A",
      });
      const participantName = user?.name || "Participant";
      const badgeIdText = `ID: ${dashboardData?.badge_id || "ADM-000"}`;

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
      console.log(data);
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
  // PRANTH SUMMARY DATA
  // =========================
  const pranthSummary =
    dashboardData?.pranth_summary?.length > 0
      ? dashboardData.pranth_summary
      : [
          { pranth: "Bahrain", female: "-", male: "-" },
          { pranth: "KSA Madhyam", female: "-", male: "-" },
          { pranth: "KSA Paschim", female: "-", male: "-" },
          { pranth: "KSA Poorvam", female: "-", male: "-" },
          { pranth: "Kuwait", female: "-", male: "-" },
          { pranth: "Muscat", female: "-", male: "-" },
          { pranth: "Qatar", female: "-", male: "-" },
          { pranth: "Salalah", female: "-", male: "-" },
          { pranth: "UAE Dakshinam", female: "-", male: "-" },
          { pranth: "UAE Madhyam", female: "-", male: "-" },
          { pranth: "UAE Utharam", female: "-", male: "-" },
        ];

  const parseValue = (val) => {
    const num = Number(val);
    return isNaN(num) ? 0 : num;
  };

  const totalFemale = pranthSummary.reduce(
    (sum, row) => sum + parseValue(row.female),
    0,
  );
  const totalMale = pranthSummary.reduce(
    (sum, row) => sum + parseValue(row.male),
    0,
  );
  const grandTotal = totalFemale + totalMale;

  // =========================
  // EXPORT TO EXCEL FUNCTION
  // =========================
  const handleExportSummary = () => {
    // 1. Define Headers
    const headers = ["Pranth", "Female", "Male", "Grand Total"];

    // 2. Map Table Data
    const csvRows = pranthSummary.map((row) => {
      const fData = parseValue(row.female);
      const mData = parseValue(row.male);
      const rowTotal = fData + mData;
      // Wrap pranth in quotes to prevent issues with commas in names
      return `"${row.pranth}",${fData},${mData},${rowTotal}`;
    });

    // 3. Append Grand Total Row
    csvRows.push(`"Grand Total",${totalFemale},${totalMale},${grandTotal}`);

    // 4. Combine into a CSV string
    const csvContent = [headers.join(","), ...csvRows].join("\n");

    // 5. Create Blob and trigger download
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;

    // Create a dynamic filename with today's date
    const dateStr = new Date().toISOString().split("T")[0];
    link.download = `Approval_Status_Summary_${dateStr}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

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
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {dashboardData?.total_participants || 0}
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <p className="text-sm font-medium text-slate-500">
                Total Volunteers
              </p>
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {dashboardData?.total_volunteers || 0}
              </p>
            </div>

            <div className="bg-orange-50 p-6 rounded-xl shadow-sm border border-orange-100">
              <p className="text-sm font-medium text-orange-600">
                Pending Participant Approvals
              </p>
              <p className="text-3xl font-bold text-orange-700 mt-2">
                {dashboardData?.pending_participants || 0}
              </p>
            </div>

            <div className="bg-orange-50 p-6 rounded-xl shadow-sm border border-orange-100">
              <p className="text-sm font-medium text-orange-600">
                Pending Volunteer Approvals
              </p>
              <p className="text-3xl font-bold text-orange-700 mt-2">
                {dashboardData?.pending_volunteers || 0}
              </p>
            </div>
            <div className="bg-orange-50 p-6 rounded-xl shadow-sm border border-orange-100 sm:col-span-2">
              <p className="text-sm font-medium text-orange-600">
                Rejected Participants
              </p>
              <p className="text-3xl font-bold text-orange-700 mt-2">
                {dashboardData?.pending_rejections || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ========================= */}
      {/* PRANTH SUMMARY TABLE */}
      {/* ========================= */}
      <div className="mt-8 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {/* Table Header Area with Export Button */}
        <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg shrink-0">
              <BarChart3 size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">
                Approval Status Summary
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Pranth-wise breakdown of approvals by gender.
              </p>
            </div>
          </div>

          <button
            onClick={handleExportSummary}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 sm:py-2 px-4 rounded-lg transition-colors text-sm shadow-sm"
          >
            <FileSpreadsheet size={16} />
            Export to Excel
          </button>
        </div>

        {/* Responsive Table Wrapper */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-bold tracking-wide uppercase text-xs">
                  Pranth
                </th>
                <th className="px-6 py-4 font-bold tracking-wide uppercase text-xs text-center">
                  Mahila
                </th>
                <th className="px-6 py-4 font-bold tracking-wide uppercase text-xs text-center">
                  Tharuna
                </th>
                <th className="px-6 py-4 font-bold tracking-wide uppercase text-xs text-center">
                  Grand Total
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {pranthSummary.map((row, index) => {
                const fData = parseValue(row.female);
                const mData = parseValue(row.male);
                const rowTotal = fData + mData;

                return (
                  <tr
                    key={index}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-6 py-3.5 font-medium text-slate-700">
                      {row.pranth}
                    </td>
                    <td className="px-6 py-3.5 text-center text-slate-600">
                      {row.female}
                    </td>
                    <td className="px-6 py-3.5 text-center text-slate-600">
                      {row.male}
                    </td>
                    <td className="px-6 py-3.5 text-center font-semibold text-slate-800 bg-slate-50/50">
                      {rowTotal > 0 ? rowTotal : "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>

            {/* Footer / Grand Total Row */}
            <tfoot className="bg-slate-100 border-t-2 border-slate-200">
              <tr>
                <td className="px-6 py-4 font-bold text-slate-900">
                  Grand Total
                </td>
                <td className="px-6 py-4 font-bold text-slate-900 text-center">
                  {totalFemale > 0 ? totalFemale : "-"}
                </td>
                <td className="px-6 py-4 font-bold text-slate-900 text-center">
                  {totalMale > 0 ? totalMale : "-"}
                </td>
                <td className="px-6 py-4 font-bold text-blue-700 text-center text-base">
                  {grandTotal > 0 ? grandTotal : "-"}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};

export default HomeView;
