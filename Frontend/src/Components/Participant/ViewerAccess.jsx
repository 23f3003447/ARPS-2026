import React, { useState, useEffect, useCallback } from "react";
import {
  AlertCircle,
  Loader2,
  User as UserIcon,
  Users,
  Eye,
  MapPin,
  Bed,
  Bus,
  Download,
} from "lucide-react";
import * as XLSX from "xlsx";

const ViewerAccess = () => {
  const [viewData, setViewData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAccessData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/view-access`,
        { credentials: "include" },
      );

      if (!res.ok) {
        if (res.status === 403)
          throw new Error("You do not have viewer permissions.");
        throw new Error("Failed to fetch participant data.");
      }

      const data = await res.json();
      setViewData(data);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccessData();
  }, [fetchAccessData]);

  const getStatusStyle = (status) => {
    switch (status?.toLowerCase()) {
      case "approved":
      case "confirmed":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "pending":
      case "assigned":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "rejected":
      case "cancelled":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-slate-50 text-slate-500 border-slate-200";
    }
  };

  const isArabView = viewData?.type === "arab_view";

  // Check if there is data to export to enable/disable the button
  const hasDataToExport = isArabView
    ? viewData?.data && Object.keys(viewData.data).length > 0
    : viewData?.data?.length > 0;

  // Handles Excel Export
  const handleExportExcel = () => {
    if (!hasDataToExport) return;

    const workbook = XLSX.utils.book_new();

    // Helper to format rows
    const formatDataForExcel = (participants) => {
      return participants.map((p) => ({
        "Full Name": p.full_name || "Unknown",
        "Badge ID": p.badge_id || "Unassigned",
        Pranth: p.pranth || "N/A",
        "Visa Status": p.visa_status || "Pending",
        "Accompanying Count": p.accompany_count || 0,
        Accommodation: p.accommodation_status || "Not Assigned",
        Transportation: p.transportation_status || "Not Assigned",
      }));
    };

    if (isArabView) {
      // Create a separate sheet for each Pranth
      Object.entries(viewData.data).forEach(([pranthName, participants]) => {
        if (participants.length > 0) {
          const formattedData = formatDataForExcel(participants);
          const worksheet = XLSX.utils.json_to_sheet(formattedData);
          const safeSheetName = pranthName
            .replace(/[\\/*?:\[\]]/g, "")
            .substring(0, 31);

          XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            safeSheetName || "Pranth",
          );
        }
      });
    } else {
      // Create a single sheet for the Pranth Viewer
      const formattedData = formatDataForExcel(viewData.data);
      const worksheet = XLSX.utils.json_to_sheet(formattedData);
      XLSX.utils.book_append_sheet(workbook, worksheet, "Participants");
    }

    // Trigger Download
    XLSX.writeFile(
      workbook,
      `Directory_Export_${new Date().toISOString().split("T")[0]}.xlsx`,
    );
  };

  if (isLoading) {
    return (
      <div className="pb-12 font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-slate-200 rounded-xl animate-pulse shrink-0"></div>
            <div className="space-y-2">
              <div className="h-8 w-48 bg-slate-200 rounded animate-pulse"></div>
              <div className="h-4 w-32 bg-slate-200 rounded animate-pulse"></div>
            </div>
          </div>
          <div className="h-10 w-32 bg-slate-200 rounded-lg animate-pulse"></div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <div className="h-10 w-full max-w-md bg-slate-200 rounded-lg animate-pulse"></div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  {[...Array(6)].map((_, i) => (
                    <th key={i} className="px-6 py-4">
                      <div className="h-4 w-20 bg-slate-200 rounded animate-pulse"></div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {[...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-200 animate-pulse"></div>
                        <div className="h-4 w-32 bg-slate-200 animate-pulse"></div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="h-6 w-24 bg-slate-200 rounded animate-pulse"></div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="h-6 w-20 bg-slate-200 rounded-full animate-pulse"></div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="h-6 w-8 bg-slate-200 rounded-full animate-pulse mx-auto"></div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="h-4 w-16 bg-slate-200 rounded animate-pulse"></div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="h-4 w-16 bg-slate-200 rounded animate-pulse"></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-3 m-6 border border-red-100 shadow-sm max-w-3xl mx-auto mt-10">
        <AlertCircle size={20} className="shrink-0" />
        <p className="font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn pb-12 font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
      {/* HEADER SECTION */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
            <Eye size={24} />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Directory Viewer
            </h2>
            <p className="text-slate-500 text-sm sm:text-base flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
              {isArabView ? "Global (Arab) Access" : "Regional (Pranth) Access"}
            </p>
          </div>
        </div>

        <button
          onClick={handleExportExcel}
          disabled={!hasDataToExport}
          className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium py-2.5 px-5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          <Download size={18} />
          Export Excel
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Participant
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Badge ID
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Visa
                </th>
                <th className="px-6 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Accomp.
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Accommodation
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Transportation
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {isArabView && viewData?.data ? (
                Object.entries(viewData.data).map(
                  ([pranthName, participants]) => (
                    <React.Fragment key={pranthName}>
                      <tr className="bg-slate-50/80 border-y border-slate-200">
                        <td colSpan="6" className="px-6 py-3">
                          <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                            <MapPin size={16} className="text-blue-500" />
                            {pranthName}
                            <span className="ml-2 bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full text-xs font-semibold">
                              {participants.length} Members
                            </span>
                          </div>
                        </td>
                      </tr>
                      {participants.map((p, idx) => (
                        <ParticipantTableRow
                          key={p.badge_id || idx}
                          p={p}
                          getStatusStyle={getStatusStyle}
                          showPranth={false}
                        />
                      ))}
                    </React.Fragment>
                  ),
                )
              ) : viewData?.data?.length > 0 ? (
                viewData.data.map((p, idx) => (
                  <ParticipantTableRow
                    key={p.badge_id || idx}
                    p={p}
                    getStatusStyle={getStatusStyle}
                    showPranth={true}
                  />
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <Users size={40} className="mb-3 opacity-20" />
                      <p>No participants available to view.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const ParticipantTableRow = ({ p, getStatusStyle, showPranth }) => (
  <tr className="hover:bg-slate-50/50 transition-colors">
    <td className="px-6 py-4 whitespace-nowrap">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
          {p.profile_photo ? (
            <img
              src={`${import.meta.env.VITE_BACKEND_URL}/${p.profile_photo}`}
              alt={p.full_name}
              className="w-full h-full object-cover"
            />
          ) : (
            <UserIcon size={18} className="text-slate-400" />
          )}
        </div>
        <div>
          <div className="font-bold text-sm text-slate-900 truncate max-w-[180px]">
            {p.full_name || "Unknown"}
          </div>
          {showPranth && p.pranth && (
            <div className="text-[10px] text-slate-500 mt-0.5">{p.pranth}</div>
          )}
        </div>
      </div>
    </td>
    <td className="px-6 py-4 whitespace-nowrap">
      <span className="text-sm font-mono text-slate-600 bg-slate-100 px-2 py-1 rounded border border-slate-200">
        {p.badge_id || "Unassigned"}
      </span>
    </td>
    <td className="px-6 py-4 whitespace-nowrap">
      <span
        className={`px-2.5 py-1 inline-flex text-[10px] uppercase font-bold tracking-wider rounded-md border ${getStatusStyle(p.visa_status)}`}
      >
        {p.visa_status || "Pending"}
      </span>
    </td>
    <td className="px-6 py-4 whitespace-nowrap text-center">
      <span
        className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${p.accompany_count > 0 ? "bg-blue-100 text-blue-700 border border-blue-200" : "bg-slate-100 text-slate-400"}`}
      >
        {p.accompany_count || 0}
      </span>
    </td>
    <td className="px-6 py-4 whitespace-nowrap">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
        <Bed size={14} className="text-slate-400" />
        <span
          className={
            p.accommodation_status ? "text-slate-900" : "text-slate-400"
          }
        >
          {p.accommodation_status || "Not Assigned"}
        </span>
      </div>
    </td>
    <td className="px-6 py-4 whitespace-nowrap">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
        <Bus size={14} className="text-slate-400" />
        <span
          className={
            p.transportation_status ? "text-slate-900" : "text-slate-400"
          }
        >
          {p.transportation_status || "Not Assigned"}
        </span>
      </div>
    </td>
  </tr>
);

export default ViewerAccess;
