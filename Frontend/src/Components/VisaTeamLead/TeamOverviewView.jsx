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
  FileText,
  CheckCircle,
  Clock,
  Image as ImageIcon,
  Save,
} from "lucide-react";

// Helper to extract filename from a full path
const extractFilename = (path) => {
  if (!path) return "";
  return path.split("/").pop();
};

const TeamOverviewView = () => {
  const [teamOverview, setTeamOverview] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOverviewData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/team-lead/team-overview`,
        {
          credentials: "include",
        },
      );

      if (!res.ok) throw new Error("Failed to load team overview.");

      const data = await res.json();
      setTeamOverview(data || []);
    } catch (err) {
      console.error(err);
      setError("Unable to connect to the server. Please check your network.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverviewData();
  }, [fetchOverviewData]);

  if (isLoading) {
    return (
      <div className="animate-fadeIn p-10 flex flex-col items-center justify-center min-h-[50vh] text-slate-500">
        <Loader2 size={40} className="animate-spin mb-4 text-blue-500" />
        <p className="font-medium">Loading team operations...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-3 m-10 border border-red-100 shadow-sm">
        <AlertCircle size={20} />
        <p className="font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn pb-12 font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
      <div className="mb-10">
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
          <Users className="text-blue-600" size={32} />
          Team Operations
        </h2>
        <p className="text-slate-500 mt-2 text-lg">
          Monitor your volunteers and manage participant visa applications.
        </p>
      </div>

      {teamOverview.length > 0 ? (
        <div className="space-y-6">
          {teamOverview.map((volunteer) => (
            <VolunteerAccordion
              key={volunteer.member_id}
              volunteer={volunteer}
              refreshData={fetchOverviewData}
            />
          ))}
        </div>
      ) : (
        <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-16 text-center">
          <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto shadow-sm border border-slate-100 mb-5">
            <Users size={36} className="text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-800">
            No Active Volunteers
          </h3>
          <p className="text-slate-500 mt-2 max-w-md mx-auto">
            Your team currently has no members assigned to it.
          </p>
        </div>
      )}
    </div>
  );
};

// ==========================================
// SUB-COMPONENT: VOLUNTEER ACCORDION
// ==========================================
const VolunteerAccordion = ({ volunteer, refreshData }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden transition-all duration-200">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-5 flex items-center justify-between bg-slate-50/50 hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-white border border-slate-200 text-blue-600 rounded-full flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
            {volunteer.photo ? (
              <img
                src={`${import.meta.env.VITE_BACKEND_URL}/${volunteer.photo}`}
                alt={volunteer.full_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon size={24} />
            )}
          </div>
          <div className="text-left">
            <h4 className="font-bold text-slate-900 text-lg">
              {volunteer.full_name}
            </h4>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs font-mono bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-500">
                {volunteer.badge_id || "No ID"}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                • {volunteer.assigned_count} Tasks Assigned
              </span>
            </div>
          </div>
        </div>
        <div className="text-slate-400 bg-white p-2 rounded-full shadow-sm border border-slate-100">
          {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </div>
      </button>

      {isExpanded && (
        <div className="p-6 border-t border-slate-200 bg-slate-50/30">
          {volunteer.applications.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">
              No applications have been allocated to this volunteer yet.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {volunteer.applications.map((app) => (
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

  const handleMetaSubmit = async () => {
    if (!hasMetaChanged) return;
    setActionError(null);
    setIsSavingMeta(true);

    try {
      const submitData = new FormData();
      submitData.append("id", application.id);
      submitData.append("type", application.type);
      submitData.append("participant_id", application.id); // Fallback
      submitData.append("agency", agency);
      submitData.append("locality", locality);

      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/team-lead/update-visa-meta`,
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
    const file = e.target.files[0];
    if (!file) return;

    setActionError(null);
    setIsUploading(true);

    try {
      const submitData = new FormData();
      submitData.append("id", application.id);
      submitData.append("type", application.type);
      submitData.append("participant_id", application.id); // Fallback
      submitData.append("visaFile", file);

      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/team-lead/upload-visa`,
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
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col relative overflow-hidden transition-all hover:shadow-md">
      {/* ACTION ERROR INLINE */}
      {actionError && (
        <div className="bg-red-50 text-red-600 text-xs px-4 py-2 border-b border-red-100 flex items-center justify-between">
          <span>{actionError}</span>
          <button
            onClick={() => setActionError(null)}
            className="font-bold ml-4"
          >
            ✕
          </button>
        </div>
      )}

      <div className="flex flex-col xl:flex-row items-start xl:items-center gap-4 p-4">
        {/* 1. Identity & Status Column */}
        <div className="flex items-center gap-4 w-full xl:w-[30%] shrink-0">
          <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center shrink-0 overflow-hidden border border-slate-200">
            {application.photo ? (
              <img
                src={`${import.meta.env.VITE_BACKEND_URL}/${application.photo}`}
                alt={application.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon size={24} className="text-slate-400" />
            )}
          </div>
          <div className="flex flex-col">
            <h5
              className="font-bold text-slate-900 text-sm truncate max-w-[150px] sm:max-w-[200px]"
              title={application.name}
            >
              {application.name}
            </h5>
            <div className="flex items-center flex-wrap gap-2 mt-1">
              <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">
                {application.badge}
              </span>

              {/* Dynamic Type Badge */}
              <span
                className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider ${
                  application.type === "participant"
                    ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                {application.type === "participant"
                  ? "Participant"
                  : "Accompanying"}
              </span>

              <div
                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                  isApproved
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-orange-50 text-orange-700 border-orange-200"
                }`}
              >
                {isApproved ? <CheckCircle size={10} /> : <Clock size={10} />}
                {application.visa_status}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Metadata Inputs Column */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full xl:w-[40%] bg-slate-50/50 p-2 rounded-lg border border-slate-100">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-2 flex items-center pointer-events-none">
              <Building size={14} className="text-slate-400" />
            </div>
            <input
              type="text"
              value={agency}
              onChange={(e) => setAgency(e.target.value)}
              placeholder="Agency..."
              className="w-full text-xs rounded-md border border-slate-200 py-2 pl-8 pr-2 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all bg-white"
            />
          </div>

          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-2 flex items-center pointer-events-none">
              <MapPin size={14} className="text-slate-400" />
            </div>
            <input
              type="text"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="Locality..."
              className="w-full text-xs rounded-md border border-slate-200 py-2 pl-8 pr-2 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all bg-white"
            />
          </div>

          <button
            onClick={handleMetaSubmit}
            disabled={!hasMetaChanged || isSavingMeta}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold py-2 px-3 rounded-md transition-all text-xs disabled:opacity-50 disabled:cursor-not-allowed border border-blue-100 h-full min-h-[34px]"
          >
            {isSavingMeta ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            <span className="sm:hidden xl:inline">Save</span>
          </button>
        </div>

        {/* 3. Action Buttons Column */}
        <div className="flex flex-wrap xl:flex-nowrap items-center xl:justify-end gap-2 w-full xl:w-[30%] shrink-0 pt-2 xl:pt-0 border-t border-slate-100 xl:border-none">
          <div className="flex gap-2 flex-1 xl:flex-none">
            <a
              href={
                application.photo
                  ? `${import.meta.env.VITE_BACKEND_URL}/team-lead/download-photo/${extractFilename(application.photo)}`
                  : "#"
              }
              target="_blank"
              rel="noopener noreferrer"
              title="Download Photo"
              className={`flex-1 xl:flex-none flex items-center justify-center p-2 rounded-md transition-all shadow-sm ${
                application.photo
                  ? "bg-white border border-slate-200 hover:bg-slate-50 text-slate-700"
                  : "bg-slate-50 border border-slate-100 text-slate-300 pointer-events-none"
              }`}
            >
              <ImageIcon size={16} />
              <span className="text-xs font-bold ml-1.5 xl:hidden">Photo</span>
            </a>

            <a
              href={
                application.passport
                  ? `${import.meta.env.VITE_BACKEND_URL}/team-lead/download-passport/${extractFilename(application.passport)}`
                  : "#"
              }
              target="_blank"
              rel="noopener noreferrer"
              title="Download Passport"
              className={`flex-1 xl:flex-none flex items-center justify-center p-2 rounded-md transition-all shadow-sm ${
                application.passport
                  ? "bg-white border border-slate-200 hover:bg-slate-50 text-slate-700"
                  : "bg-slate-50 border border-slate-100 text-slate-300 pointer-events-none"
              }`}
            >
              <FileText size={16} />
              <span className="text-xs font-bold ml-1.5 xl:hidden">
                Passport
              </span>
            </a>
          </div>

          <div className="flex items-center gap-2 flex-1 xl:flex-none w-full xl:w-auto">
            {isApproved && application.visa && (
              <a
                href={`${import.meta.env.VITE_BACKEND_URL}/team-lead/download-visa/${extractFilename(application.visa)}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Download Visa PDF"
                className="flex-1 xl:flex-none flex items-center justify-center p-2 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 rounded-md transition-all shadow-sm"
              >
                <Download size={16} />
                <span className="text-xs font-bold ml-1.5 xl:hidden">Visa</span>
              </a>
            )}

            <label
              className={`flex-1 xl:flex-none text-xs font-bold py-2 px-3 rounded-md transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap ${
                isUploading
                  ? "bg-blue-50 text-blue-400 border border-blue-100 cursor-wait"
                  : isApproved
                    ? "bg-white border border-blue-200 text-blue-600 hover:bg-blue-50"
                    : "bg-blue-600 border border-blue-700 text-white hover:bg-blue-700"
              }`}
            >
              {isUploading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Upload size={14} />
              )}
              {isUploading ? "..." : isApproved ? "Update" : "Upload"}
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                className="hidden"
                onChange={handleVisaUpload}
                disabled={isUploading}
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeamOverviewView;
