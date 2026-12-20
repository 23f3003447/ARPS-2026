import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  AlertCircle,
  Loader2,
  User as UserIcon,
  Download,
  Upload,
  Building,
  MapPin,
  CheckCircle,
  Clock,
  Eye,
  Save,
  ShieldCheck,
  ClipboardList,
} from "lucide-react";
import { getFileUrl, getDownloadUrl } from "../../utils/fileUrls";
import VisaIssuesPanel from "../VisaIssues/VisaIssuesPanel";

const VolunteerTeamOverviewView = () => {
  const [lead, setLead] = useState(null);
  const [myProfile, setMyProfile] = useState(null); // Replaced teamMembers array with single object
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOverviewData = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/visa-member/team-overview`,
        {
          credentials: "include",
          cache: "no-store",
        },
      );

      if (!res.ok) throw new Error("Failed to load team overview.");

      const data = await res.json();
      setLead(data.lead || null);
      setMyProfile(data.members || null);
    } catch (err) {
      console.error(err);
      if (!silent) {
        setError("Unable to connect to the server. Please check your network.");
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverviewData(false);

    const refreshApplications = () => {
      if (document.visibilityState === "visible") {
        fetchOverviewData(true);
      }
    };

    window.addEventListener("focus", refreshApplications);

    const interval = setInterval(refreshApplications, 30000);

    return () => {
      window.removeEventListener("focus", refreshApplications);

      clearInterval(interval);
    };
  }, [fetchOverviewData]);

  if (isLoading) {
    return (
      <div className="animate-fadeIn p-6 sm:p-10 flex flex-col items-center justify-center min-h-[50vh] text-slate-500">
        <Loader2 size={40} className="animate-spin mb-4 text-blue-500" />
        <p className="font-medium text-sm sm:text-base">
          Loading your assignments...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-3 m-4 sm:m-10 border border-red-100 shadow-sm">
        <AlertCircle size={20} className="shrink-0" />
        <p className="font-medium text-sm sm:text-base">{error}</p>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn pb-12 font-sans max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-6 sm:mt-10">
      <div className="mb-6 sm:mb-10 px-1 sm:px-0">
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2 sm:gap-3">
          <Users className="text-blue-600 shrink-0" size={28} />
          My Operations
        </h2>
        <p className="text-slate-500 mt-1 sm:mt-2 text-sm sm:text-lg">
          Manage your assigned visa applications and coordinate with your Team
          Lead.
        </p>
      </div>

      <div className="space-y-6">
        {/* ========================================== */}
        {/* TEAM LEAD BANNER */}
        {/* ========================================== */}
        {lead && (
          <div className="bg-blue-50/50 border border-blue-100 rounded-xl sm:rounded-2xl p-4 sm:p-5 flex items-center gap-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white border-2 border-blue-200 text-blue-600 rounded-full flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
              {lead.photo ? (
                <img
                  src={getFileUrl(lead.photo)}
                  alt={lead.full_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ShieldCheck size={24} />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-slate-900 text-base sm:text-lg">
                  {lead.full_name}
                </h4>
                <span className="bg-blue-600 text-white text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full">
                  Team Lead
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-mono">
                ID: {lead.badge_id || "No ID"}
              </p>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* MY ASSIGNMENTS LIST */}
        {/* ========================================== */}
        <div className="pt-4">
          <div className="flex items-center gap-2 mb-4 px-1">
            <ClipboardList className="text-slate-500" size={20} />
            <h3 className="text-lg sm:text-xl font-bold text-slate-800">
              My Assigned Tasks
            </h3>
            <span className="bg-slate-200 text-slate-700 text-xs font-bold px-2.5 py-0.5 rounded-full ml-1">
              {myProfile?.assigned_count || 0}
            </span>
          </div>

          {myProfile && myProfile.applications?.length > 0 ? (
            <div className="flex flex-col gap-3 sm:gap-4">
              {myProfile.applications.map((app) => (
                <ApplicationOperationRow
                  key={`${app.type}-${app.id}`}
                  application={app}
                  refreshData={() => fetchOverviewData(true)}
                />
              ))}
            </div>
          ) : (
            <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 sm:p-16 text-center">
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-full flex items-center justify-center mx-auto shadow-sm border border-slate-100 mb-4 sm:mb-5">
                <CheckCircle size={32} className="text-emerald-500" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-800">
                You're all caught up!
              </h3>
              <p className="text-slate-500 mt-2 text-sm sm:text-base max-w-md mx-auto">
                You have no pending visa applications assigned to you at the
                moment.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// SUB-COMPONENT: SPLIT BUTTON
// ==========================================
const FileActionSplitButton = ({ filePath, label }) => {
  if (!filePath) {
    return (
      <div className="flex items-center justify-center bg-slate-50 border border-slate-100 text-slate-400 rounded-md px-3 h-[36px] text-xs font-bold cursor-not-allowed w-full sm:w-auto shrink-0">
        {label} Missing
      </div>
    );
  }

  const previewUrl = getFileUrl(filePath);
  const downloadUrl = getDownloadUrl(filePath);

  return (
    <div className="flex rounded-md shadow-sm border border-slate-200 h-[36px] w-full sm:w-auto shrink-0">
      <a
        href={previewUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 flex items-center justify-center gap-1.5 px-3 bg-white hover:bg-slate-50 text-slate-700 rounded-l-md border-r border-slate-200 transition-colors min-w-0"
      >
        <Eye size={14} className="shrink-0" />
        <span className="text-xs font-bold truncate">{label}</span>
      </a>
      <a
        href={downloadUrl}
        className="flex items-center justify-center px-3 bg-slate-50 hover:bg-slate-100 text-blue-600 rounded-r-md transition-colors shrink-0"
      >
        <Download size={14} />
      </a>
    </div>
  );
};

// ==========================================
// SUB-COMPONENT: APPLICATION OPERATION ROW
// ==========================================
const ApplicationOperationRow = ({ application, refreshData }) => {
  const [agency, setAgency] = useState(application.agency || "");
  const [locality, setLocality] = useState(application.locality || "");
  const [isSavingMeta, setIsSavingMeta] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [actionError, setActionError] = useState(null);

  const isApproved = application.visa_status === "Approved";
  const hasMetaChanged =
    agency !== (application.agency || "") ||
    locality !== (application.locality || "");

  const canEdit = application.can_edit;

  const handleMetaSubmit = async () => {
    if (!hasMetaChanged || !canEdit) return;
    setActionError(null);
    setIsSavingMeta(true);

    try {
      const submitData = new FormData();
      submitData.append("id", application.id);
      submitData.append("type", application.type);
      if (agency) submitData.append("agency", agency);
      if (locality) submitData.append("locality", locality);

      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/visa-member/update-meta`,
        {
          method: "POST",
          credentials: "include",
          body: submitData,
        },
      );

      if (!res.ok) throw new Error("Failed to save agency/locality details");
      await refreshData();
    } catch (err) {
      console.error(err);
      setActionError("Failed to save details. Please try again.");
    } finally {
      setIsSavingMeta(false);
    }
  };

  const handleVisaUpload = async (e) => {
    if (!canEdit) return;

    const file = e.target.files[0];
    if (!file) return;

    setActionError(null);
    setIsUploading(true);

    try {
      const submitData = new FormData();
      submitData.append("id", application.id);
      submitData.append("type", application.type);
      submitData.append("visaFile", file);

      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/visa-member/upload-visa`,
        {
          method: "POST",
          credentials: "include",
          body: submitData,
        },
      );

      if (!res.ok) throw new Error("Visa upload failed");
      await refreshData();
    } catch (err) {
      console.error(err);
      setActionError("Failed to upload visa. Please try again.");
    } finally {
      setIsUploading(false);
      e.target.value = null;
    }
  };

  return (
    <div
      className={`w-full min-w-0 bg-white border rounded-xl shadow-sm flex flex-col relative overflow-hidden transition-all hover:shadow-md ${
        canEdit ? "border-slate-200" : "border-slate-100 opacity-90"
      }`}
    >
      {/* ========================================== */}
      {/* INLINE ERROR */}
      {/* ========================================== */}

      {actionError && (
        <div className="bg-red-50 text-red-600 text-xs px-3 sm:px-4 py-2.5 border-b border-red-100 flex items-start justify-between gap-2">
          <span className="min-w-0 break-words">{actionError}</span>

          <button
            type="button"
            onClick={() => setActionError(null)}
            className="font-bold shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* ========================================== */}
      {/* APPLICATION DETAILS */}
      {/* ========================================== */}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] items-start gap-3 sm:gap-4 p-3 sm:p-4 w-full min-w-0">
        {/* ========================================== */}
        {/* 1. IDENTITY COLUMN */}
        {/* ========================================== */}

        <div className="flex items-center gap-3 w-full min-w-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-slate-100 rounded-full flex items-center justify-center shrink-0 overflow-hidden border border-slate-200">
            {application.photo ? (
              <img
                src={getFileUrl(application.photo)}
                alt={application.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon size={20} className="text-slate-400 sm:w-6 sm:h-6" />
            )}
          </div>

          <div className="flex flex-col min-w-0 flex-1">
            <h5 className="font-bold text-slate-900 text-sm [overflow-wrap:anywhere]">
              {application.name}
            </h5>

            <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 mt-1">
              {/* Badge ID */}

              <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">
                {application.badge}
              </span>

              {/* Application Type */}

              <span
                className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider ${
                  application.type === "participant"
                    ? "bg-indigo-50 text-indigo-700 border-indigo-100"
                    : "bg-amber-50 text-amber-700 border-amber-100"
                }`}
              >
                {application.type === "participant"
                  ? "Primary"
                  : "Accompanying"}
              </span>

              {/* Visa Status */}

              <div
                className={`px-1.5 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                  isApproved
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-orange-50 text-orange-700 border-orange-200"
                }`}
              >
                {isApproved ? (
                  <CheckCircle size={10} className="shrink-0" />
                ) : (
                  <Clock size={10} className="shrink-0" />
                )}

                <span>{application.visa_status}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================== */}
        {/* 2. METADATA INPUTS */}
        {/* ========================================== */}

        <div
          className={`grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 w-full min-w-0 p-2 sm:p-2.5 rounded-lg border ${
            canEdit
              ? "bg-slate-50/50 border-slate-100"
              : "bg-slate-50/30 border-transparent"
          }`}
        >
          {/* Agency Input */}

          <div className="relative w-full min-w-0">
            <Building
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />

            <input
              type="text"
              value={agency}
              onChange={(e) => setAgency(e.target.value)}
              disabled={!canEdit}
              placeholder="Agency..."
              className="w-full min-w-0 text-xs rounded-md border border-slate-200 h-10 pl-8 pr-2 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all bg-white disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          {/* Locality Input */}

          <div className="relative w-full min-w-0">
            <MapPin
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />

            <input
              type="text"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              disabled={!canEdit}
              placeholder="Locality..."
              className="w-full min-w-0 text-xs rounded-md border border-slate-200 h-10 pl-8 pr-2 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all bg-white disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          {/* Save Details Button */}

          {canEdit && (
            <button
              type="button"
              onClick={handleMetaSubmit}
              disabled={!hasMetaChanged || isSavingMeta}
              title="Save Details"
              className="inline-flex items-center justify-center gap-1.5 font-bold rounded-md transition-all text-xs disabled:cursor-not-allowed w-full sm:w-auto h-10 px-3 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-100 shadow-sm disabled:shadow-none disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
            >
              {isSavingMeta ? (
                <Loader2 size={14} className="animate-spin shrink-0" />
              ) : (
                <Save size={14} className="shrink-0" />
              )}

              <span>Save</span>
            </button>
          )}
        </div>

        {/* ========================================== */}
        {/* 3. DOCUMENT ACTION BUTTONS */}
        {/* ========================================== */}

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:col-span-2 gap-2 w-full min-w-0 pt-3 border-t border-slate-100">
          {/* Photograph */}

          <div className="w-full min-w-0">
            <FileActionSplitButton filePath={application.photo} label="Photo" />
          </div>

          {/* Passport */}

          <div className="w-full min-w-0">
            <FileActionSplitButton
              filePath={application.passport}
              label="Passport"
            />
          </div>

          {/* View Uploaded Visa */}

          {isApproved && application.visa && (
            <div className="w-full min-w-0">
              <FileActionSplitButton filePath={application.visa} label="Visa" />
            </div>
          )}

          {/* Upload or Update Visa */}

          {canEdit && (
            <label
              className={`flex items-center justify-center gap-1.5 text-xs font-bold rounded-md transition-all shadow-sm cursor-pointer h-10 w-full min-w-0 px-2 sm:px-3 ${
                !isApproved || !application.visa ? "col-span-2" : ""
              } ${
                isUploading
                  ? "bg-blue-50 text-blue-400 border border-blue-100 cursor-wait"
                  : isApproved
                    ? "bg-white border border-blue-200 text-blue-600 hover:bg-blue-50"
                    : "bg-blue-600 border border-blue-700 text-white hover:bg-blue-700"
              }`}
            >
              {isUploading ? (
                <Loader2 size={14} className="animate-spin shrink-0" />
              ) : (
                <Upload size={14} className="shrink-0" />
              )}

              <span className="truncate">
                {isUploading
                  ? "Uploading..."
                  : isApproved
                    ? "Update Visa"
                    : "Upload Visa"}
              </span>

              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                className="hidden"
                onChange={handleVisaUpload}
                disabled={isUploading}
              />
            </label>
          )}
        </div>
      </div>

      {/* ========================================== */}
      {/* 4. VISA ISSUE MANAGEMENT */}
      {/* ========================================== */}

      {canEdit && (
        <div className="w-full min-w-0 border-t border-slate-100 px-3 sm:px-4 pt-1 pb-3">
          <VisaIssuesPanel
            scope="team"
            application={application}
            canRaise={true}
            onChanged={refreshData}
          />
        </div>
      )}
    </div>
  );
};

export default VolunteerTeamOverviewView;
