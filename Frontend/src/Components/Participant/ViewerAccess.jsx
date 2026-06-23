import React, { useState, useEffect, useCallback } from "react";
import {
  AlertCircle,
  Loader2,
  User as UserIcon,
  Users,
  Eye,
  MapPin,
  Download,
} from "lucide-react";
import * as XLSX from "xlsx";

const extractErrorMessage = async (response, defaultMessage) => {
  try {
    const errorData = await response.json();
    return errorData.detail || errorData.message || defaultMessage;
  } catch (parseError) {
    if (response.status === 401) return "Session expired. Please log in again.";
    if (response.status === 403)
      return "You don't have permission to perform this action.";
    if (response.status === 404) return "Record not found.";
    if (response.status >= 500)
      return "Internal server error. Please try again later.";
    return defaultMessage;
  }
};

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

  const isArabView = viewData?.type === "arab_view";

  const hasDataToExport = isArabView
    ? viewData?.data && Object.keys(viewData.data).length > 0
    : viewData?.data?.length > 0;

  // Calculate Total Participants for the Header
  const totalCount = isArabView
    ? Object.values(viewData?.data || {}).reduce(
        (acc, curr) => acc + curr.length,
        0,
      )
    : viewData?.data?.length || 0;

  // Handles Excel Export
  const handleExportExcel = () => {
    if (!hasDataToExport) return;

    const workbook = XLSX.utils.book_new();

    const formatDataForExcel = (participants) => {
      return participants.map((p) => ({
        "Full Name": p.full_name || "Unknown",
        "Badge ID": p.badge_id || "Unassigned",
        Pranth: p.pranth || "N/A",
        "Current Responsibility": p.current_responsibility || "Unassigned",
      }));
    };

    let allParticipants = [];

    if (isArabView) {
      Object.values(viewData.data).forEach((participantsArray) => {
        if (Array.isArray(participantsArray) && participantsArray.length > 0) {
          allParticipants = [...allParticipants, ...participantsArray];
        }
      });
    } else {
      allParticipants = viewData.data || [];
    }

    if (allParticipants.length > 0) {
      const formattedData = formatDataForExcel(allParticipants);
      const worksheet = XLSX.utils.json_to_sheet(formattedData);
      XLSX.utils.book_append_sheet(workbook, worksheet, "All Participants");
    }

    XLSX.writeFile(
      workbook,
      `Participant List_${new Date().toISOString().split("T")[0]}.xlsx`,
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
                  {[...Array(3)].map((_, i) => (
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
                      <div className="h-6 w-32 bg-slate-200 rounded animate-pulse"></div>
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
    <div className="animate-fadeIn pb-12 font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-10">
      {/* HEADER SECTION */}
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
            <Eye size={24} />
          </div>
          <div>
            <div className="flex items-center flex-wrap gap-2 sm:gap-3">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Directory Viewer
              </h2>
              {/* NEW: Total Participant Count Badge */}
              <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-full text-xs sm:text-sm font-bold">
                {totalCount} {totalCount === 1 ? "Participant" : "Participants"}
              </span>
            </div>
            <p className="text-slate-500 text-sm flex items-center gap-2 mt-1">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
              {isArabView ? "Global (Arab) Access" : "Regional (Pranth) Access"}
            </p>
          </div>
        </div>

        <button
          onClick={handleExportExcel}
          disabled={!hasDataToExport}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium py-3 sm:py-2.5 px-5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          <Download size={18} />
          Export Excel
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {/* --- MOBILE VIEW: Card Layout --- */}
        <div className="block md:hidden divide-y divide-slate-100">
          {isArabView
            ? Object.entries(viewData?.data || {}).map(
                ([pranthName, members]) => (
                  <div key={pranthName}>
                    {/* RESTORED: Mobile Pranth Header with Count */}
                    <div className="bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 uppercase tracking-wider border-y border-slate-200 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <MapPin size={14} className="text-blue-500" />
                        {pranthName}
                      </div>
                      <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full text-[10px] font-bold">
                        {members.length} Members
                      </span>
                    </div>
                    {members.map((p, idx) => (
                      <ParticipantCard key={idx} p={p} />
                    ))}
                  </div>
                ),
              )
            : (viewData?.data || []).map((p, idx) => (
                <ParticipantCard key={idx} p={p} showPranth={true} />
              ))}
          {(!viewData?.data ||
            (isArabView
              ? Object.keys(viewData.data).length === 0
              : viewData.data.length === 0)) && (
            <div className="p-8 text-center text-slate-400 flex flex-col items-center justify-center">
              <Users size={32} className="mb-2 opacity-20" />
              No participants available to view.
            </div>
          )}
        </div>

        {/* --- DESKTOP VIEW: Table Layout --- */}
        <div className="hidden md:block overflow-x-auto">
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
                  Responsibility
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {isArabView && viewData?.data ? (
                Object.entries(viewData.data).map(
                  ([pranthName, participants]) => (
                    <React.Fragment key={pranthName}>
                      {/* RESTORED: Desktop Pranth Header with Count */}
                      <tr className="bg-slate-50/80 border-y border-slate-200">
                        <td colSpan="3" className="px-6 py-3">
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
                    showPranth={true}
                  />
                ))
              ) : (
                <tr>
                  <td colSpan="3" className="px-6 py-12 text-center">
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

// Mobile Card Component
const ParticipantCard = ({ p, showPranth }) => (
  <div className="p-4 flex items-center gap-4 hover:bg-slate-50 transition-colors">
    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200 shrink-0">
      {p.profile_photo ? (
        <img
          src={`${import.meta.env.VITE_BACKEND_URL}/${p.profile_photo}`}
          className="w-full h-full object-cover"
        />
      ) : (
        <UserIcon size={20} className="text-slate-400" />
      )}
    </div>
    <div className="flex-1 min-w-0">
      <div className="font-bold text-slate-900 truncate">
        {p.full_name || "Unknown"}
      </div>
      <div className="text-xs text-slate-500 font-mono mt-0.5">
        {p.badge_id || "Unassigned"}
      </div>
      {showPranth && p.pranth && (
        <div className="text-xs text-blue-600 font-medium mt-0.5">
          {p.pranth}
        </div>
      )}
      <div className="text-xs text-slate-600 mt-1">
        {p.current_responsibility || "Unassigned"}
      </div>
    </div>
  </div>
);

// Desktop Row Component
const ParticipantTableRow = ({ p, showPranth }) => (
  <tr className="hover:bg-slate-50/50 transition-colors">
    <td className="px-6 py-4 whitespace-nowrap">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
          {p.profile_photo ? (
            <img
              src={`${import.meta.env.VITE_BACKEND_URL}/${p.profile_photo}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <UserIcon size={18} className="text-slate-400" />
          )}
        </div>
        <div>
          <div className="font-bold text-sm text-slate-900 truncate max-w-[200px]">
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
      <span className="text-sm text-slate-600 bg-slate-100 px-2 py-1 rounded border border-slate-200">
        {p.current_responsibility || "Unassigned"}
      </span>
    </td>
  </tr>
);

export default ViewerAccess;
