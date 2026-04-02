import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  AlertCircle,
  Loader2,
  User as UserIcon,
  ChevronDown,
  ChevronUp,
  Download,
  Upload,
  Building,
  MapPin,
  CheckCircle,
  Clock,
  Eye,
  Save,
  ShieldCheck, // New icon for the Team Lead
} from "lucide-react";

// Helper to extract filename from a full path
const extractFilename = (path) => {
  if (!path) return "";
  return path.split("/").pop();
};

const TeamOverviewView = () => {
  const [lead, setLead] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOverviewData = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setError(null);
    try {
      // Adjust this prefix to match your volunteer routes exactly
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/visa-member/team-overview`,
        {
          credentials: "include",
        },
      );

      if (!res.ok) throw new Error("Failed to load team overview.");

      const data = await res.json();
      setLead(data.lead || null);
      setTeamMembers(data.members || []);
    } catch (err) {
      console.error(err);
      setError("Unable to connect to the server. Please check your network.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverviewData(false);
  }, [fetchOverviewData]);

  if (isLoading) {
    return (
      <div className="animate-fadeIn p-6 sm:p-10 flex flex-col items-center justify-center min-h-[50vh] text-slate-500">
        <Loader2 size={40} className="animate-spin mb-4 text-blue-500" />
        <p className="font-medium text-sm sm:text-base">
          Loading team operations...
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
          Team Operations
        </h2>
        <p className="text-slate-500 mt-1 sm:mt-2 text-sm sm:text-lg">
          View your team's progress and manage your assigned visa applications.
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
                  src={`${import.meta.env.VITE_BACKEND_URL}/visa-member/file/preview?path=${encodeURIComponent(lead.photo)}`}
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
        {/* TEAM MEMBERS ACCORDIONS */}
        {/* ========================================== */}
        {teamMembers.length > 0 ? (
          teamMembers.map((member) => (
            <MemberAccordion
              key={member.member_id}
              member={member}
              refreshData={() => fetchOverviewData(true)}
            />
          ))
        ) : (
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 sm:p-16 text-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-full flex items-center justify-center mx-auto shadow-sm border border-slate-100 mb-4 sm:mb-5">
              <Users size={32} className="text-slate-400" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-800">
              No Team Members
            </h3>
            <p className="text-slate-500 mt-2 text-sm sm:text-base max-w-md mx-auto">
              You are not assigned to any team operations yet.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

// ==========================================
// SUB-COMPONENT: MEMBER ACCORDION
// ==========================================
const MemberAccordion = ({ member, refreshData }) => {
  // Automatically expand if this is the currently logged-in user
  const [isExpanded, setIsExpanded] = useState(member.is_self);

  return (
    <div
      className={`bg-white rounded-xl sm:rounded-2xl shadow-sm border transition-all duration-200 ${
        member.is_self
          ? "border-emerald-200 ring-1 ring-emerald-50"
          : "border-slate-200"
      }`}
    >
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`w-full p-4 sm:p-5 flex items-center justify-between transition-colors text-left ${
          member.is_self
            ? "bg-emerald-50/30 hover:bg-emerald-50/60"
            : "bg-slate-50/50 hover:bg-slate-50"
        }`}
      >
        <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
          <div
            className={`w-10 h-10 sm:w-12 sm:h-12 bg-white border rounded-full flex items-center justify-center shrink-0 shadow-sm overflow-hidden ${
              member.is_self
                ? "border-emerald-200 text-emerald-600"
                : "border-slate-200 text-blue-600"
            }`}
          >
            {member.photo ? (
              <img
                src={`${import.meta.env.VITE_BACKEND_URL}/visa-member/file/preview?path=${encodeURIComponent(member.photo)}`}
                alt={member.full_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon size={20} className="sm:w-6 sm:h-6" />
            )}
          </div>

          <div className="min-w-0 flex-1 pr-2">
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-slate-900 text-base sm:text-lg truncate">
                {member.full_name}
              </h4>
              {member.is_self && (
                <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0">
                  You
                </span>
              )}
            </div>

            <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 mt-0.5">
              <span className="text-[10px] sm:text-xs font-mono bg-white border border-slate-200 px-1.5 sm:px-2 py-0.5 rounded text-slate-500 truncate max-w-[80px] sm:max-w-none">
                {member.badge_id || "No ID"}
              </span>
              <span className="text-[10px] sm:text-xs font-semibold text-slate-500 whitespace-nowrap">
                • {member.assigned_count} Tasks Assigned
              </span>
            </div>
          </div>
        </div>
        <div className="text-slate-400 bg-white p-1.5 sm:p-2 rounded-full shadow-sm border border-slate-100 shrink-0">
          {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {isExpanded && (
        <div
          className={`p-3 sm:p-6 border-t ${member.is_self ? "border-emerald-100 bg-white" : "border-slate-200 bg-slate-50/30"}`}
        >
          {member.applications.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">
              No applications allocated to this volunteer yet.
            </p>
          ) : (
            <div className="flex flex-col gap-3 sm:gap-4">
              {member.applications.map((app) => (
                <ApplicationOperationRow
                  key={`${app.type}-${app.id}`}
                  application={app}
                  refreshData={refreshData}
                />
              ))}
            </div>
          )}
        </div>
      )}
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

  // Adjust routing to match volunteer controller
  const previewUrl = `${import.meta.env.VITE_BACKEND_URL}/visa-member/file/preview?path=${encodeURIComponent(filePath)}`;
  const downloadUrl = `${import.meta.env.VITE_BACKEND_URL}/visa-member/file/download?path=${encodeURIComponent(filePath)}`;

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

  // Destructure can_edit from backend response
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
      className={`bg-white border rounded-xl shadow-sm flex flex-col relative overflow-hidden transition-all hover:shadow-md ${
        canEdit ? "border-slate-200" : "border-slate-100 opacity-90"
      }`}
    >
      {/* Inline Error */}
      {actionError && (
        <div className="bg-red-50 text-red-600 text-[11px] sm:text-xs px-3 sm:px-4 py-2 border-b border-red-100 flex items-center justify-between">
          <span className="truncate pr-2">{actionError}</span>
          <button
            onClick={() => setActionError(null)}
            className="font-bold shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      <div className="flex flex-col xl:flex-row items-start xl:items-center gap-3 sm:gap-4 p-3 sm:p-4">
        {/* 1. Identity Column */}
        <div className="flex items-center gap-3 w-full xl:w-[22%] shrink-0 min-w-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-slate-100 rounded-full flex items-center justify-center shrink-0 overflow-hidden border border-slate-200">
            {application.photo ? (
              <img
                src={`${import.meta.env.VITE_BACKEND_URL}/visa-member/file/preview?path=${encodeURIComponent(application.photo)}`}
                alt={application.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon size={20} className="text-slate-400 sm:w-6 sm:h-6" />
            )}
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            <h5 className="font-bold text-slate-900 text-sm truncate pr-2">
              {application.name}
            </h5>
            <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 mt-0.5">
              <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">
                {application.badge}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider ${
                  application.type === "participant"
                    ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                {application.type === "participant" ? "Primary" : "Accomp"}
              </span>
              <div
                className={`px-1.5 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                  isApproved
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-orange-50 text-orange-700 border-orange-200"
                }`}
              >
                {isApproved ? <CheckCircle size={10} /> : <Clock size={10} />}
                <span className="truncate max-w-[60px] sm:max-w-none">
                  {application.visa_status}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Metadata Inputs Column */}
        <div
          className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full xl:flex-1 p-2 sm:p-2.5 rounded-lg border min-w-0 ${
            canEdit
              ? "bg-slate-50/50 border-slate-100"
              : "bg-slate-50/30 border-transparent"
          }`}
        >
          <div className="relative w-full sm:flex-1 min-w-0">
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
              className="w-full text-xs rounded-md border border-slate-200 h-[38px] pl-8 pr-2 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all bg-white disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          <div className="relative w-full sm:flex-1 min-w-0">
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
              className="w-full text-xs rounded-md border border-slate-200 h-[38px] pl-8 pr-2 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all bg-white disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          {canEdit && (
            <button
              onClick={handleMetaSubmit}
              disabled={!hasMetaChanged || isSavingMeta}
              title="Save Details"
              className="shrink-0 inline-flex items-center justify-center gap-1.5 font-bold rounded-md transition-all text-xs disabled:cursor-not-allowed w-full sm:w-auto h-[38px] px-4 sm:px-3 mt-1 sm:mt-0 
              bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-100 shadow-sm disabled:shadow-none disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
            >
              {isSavingMeta ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              <span className="sm:hidden 2xl:inline">Save</span>
            </button>
          )}
        </div>

        {/* 3. Action Buttons Column */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap xl:flex-nowrap items-center xl:justify-end gap-2 w-full xl:w-auto shrink-0 pt-3 mt-1 xl:pt-0 xl:mt-0 border-t border-slate-100 xl:border-none">
          <FileActionSplitButton filePath={application.photo} label="Photo" />
          <FileActionSplitButton
            filePath={application.passport}
            label="Passport"
          />

          {isApproved && application.visa && (
            <FileActionSplitButton filePath={application.visa} label="Visa" />
          )}

          {/* Only show Upload button if user has edit rights */}
          {canEdit && (
            <label
              className={`flex items-center justify-center text-xs font-bold rounded-md transition-all shadow-sm cursor-pointer whitespace-nowrap h-[36px] w-full sm:w-auto px-3 shrink-0 ${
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
                <Loader2 size={14} className="animate-spin mr-1.5" />
              ) : (
                <Upload size={14} className="mr-1.5" />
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
    </div>
  );
};

export default TeamOverviewView;
