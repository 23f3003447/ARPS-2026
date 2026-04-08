import { useState, useEffect, useCallback } from "react";
import {
  Users,
  AlertCircle,
  Loader2,
  User as UserIcon,
  ChevronDown,
  ChevronUp,
  Download,
  Building,
  MapPin,
  CheckCircle,
  Clock,
  Eye,
  ShieldCheck,
} from "lucide-react";

// =========================
// MAIN COMPONENT
// =========================
const VisaModule = () => {
  const [teamData, setTeamData] = useState({ lead: null, members: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({ name: "Visa" });

      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/team-overview?${params}`,
        { credentials: "include" },
      );

      if (!res.ok) throw new Error("Failed to load team");

      const data = await res.json();
      setTeamData(data);
    } catch (err) {
      console.error(err);
      setError("Failed to load team data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (isLoading) {
    return (
      <div className="animate-fadeIn p-6 sm:p-10 flex flex-col items-center justify-center min-h-[50vh] text-slate-500">
        <Loader2 size={40} className="animate-spin mb-4 text-blue-500" />
        <p className="font-medium text-sm sm:text-base">Loading team data...</p>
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
          Team Visa Administration
        </h2>
        <p className="text-slate-500 mt-1 sm:mt-2 text-sm sm:text-lg">
          Monitor team leads, volunteers, and participant visa application
          statuses.
        </p>
      </div>

      {/* =========================
          TEAM LEAD BLOCK
      ========================= */}
      {teamData.lead && (
        <div className="mb-8 bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 sm:p-6 flex items-center gap-4 sm:gap-5 bg-gradient-to-r from-blue-50/50 to-transparent border-l-4 border-blue-600">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white border border-slate-200 text-blue-600 rounded-full flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
              {teamData.lead.photo ? (
                <img
                  src={`${import.meta.env.VITE_BACKEND_URL}/team-lead/file/preview?path=${encodeURIComponent(teamData.lead.photo)}`}
                  alt={teamData.lead.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ShieldCheck size={28} className="sm:w-8 sm:h-8" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] sm:text-xs text-blue-600 font-bold uppercase tracking-wider mb-0.5">
                Team Lead
              </p>
              <h3 className="font-bold text-slate-900 text-lg sm:text-xl truncate">
                {teamData.lead.name}
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs font-mono bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-500">
                  {teamData.lead.badge_id || "No ID"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================
          MEMBERS LIST
      ========================= */}
      <div>
        <h3 className="text-lg sm:text-xl font-bold text-slate-800 flex items-center gap-2 mb-4 sm:mb-6 px-1 sm:px-0">
          <Users size={20} className="text-slate-400" />
          Team Members ({teamData.members.length})
        </h3>

        {teamData.members.length > 0 ? (
          <div className="space-y-4 sm:space-y-6">
            {teamData.members.map((member) => (
              <VolunteerAccordion
                key={member.volunteer_id || member.id}
                volunteer={member}
              />
            ))}
          </div>
        ) : (
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 sm:p-16 text-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-full flex items-center justify-center mx-auto shadow-sm border border-slate-100 mb-4 sm:mb-5">
              <Users size={32} className="text-slate-400" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-800">
              No Team Members
            </h3>
            <p className="text-slate-500 mt-2 text-sm sm:text-base max-w-md mx-auto">
              There are currently no volunteers assigned to this team.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

// =========================
// VOLUNTEER ACCORDION
// =========================
const VolunteerAccordion = ({ volunteer }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 overflow-hidden transition-all duration-200">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-4 sm:p-5 flex items-center justify-between bg-slate-50/50 hover:bg-slate-50 transition-colors text-left"
      >
        <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white border border-slate-200 text-slate-400 rounded-full flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
            {volunteer.photo ? (
              <img
                src={`${import.meta.env.VITE_BACKEND_URL}/team-lead/file/preview?path=${encodeURIComponent(volunteer.photo)}`}
                alt={volunteer.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon size={20} className="sm:w-6 sm:h-6" />
            )}
          </div>
          <div className="min-w-0 flex-1 pr-2">
            <h4 className="font-bold text-slate-900 text-base sm:text-lg truncate">
              {volunteer.name}
            </h4>
            <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 mt-0.5">
              <span className="text-[10px] sm:text-xs font-semibold text-slate-500 whitespace-nowrap">
                {volunteer.assigned_count} Applications
              </span>
            </div>
          </div>
        </div>
        <div className="text-slate-400 bg-white p-1.5 sm:p-2 rounded-full shadow-sm border border-slate-100 shrink-0">
          {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {isExpanded && (
        <div className="p-3 sm:p-6 border-t border-slate-200 bg-slate-50/30">
          {!volunteer.applications || volunteer.applications.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">
              No applications allocated to this volunteer yet.
            </p>
          ) : (
            <div className="flex flex-col gap-3 sm:gap-4">
              {volunteer.applications.map((app) => (
                <ApplicationRow key={`${app.type}-${app.id}`} app={app} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// =========================
// APPLICATION ROW (READ ONLY)
// =========================
const ApplicationRow = ({ app }) => {
  const isApproved = app.visa_status === "Approved";

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col relative overflow-hidden transition-all hover:shadow-md">
      <div className="flex flex-col xl:flex-row items-start xl:items-center gap-3 sm:gap-4 p-3 sm:p-4">
        {/* 1. Identity Column */}
        <div className="flex items-center gap-3 w-full xl:w-[25%] shrink-0 min-w-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-slate-100 rounded-full flex items-center justify-center shrink-0 overflow-hidden border border-slate-200">
            {app.photo ? (
              <img
                src={`${import.meta.env.VITE_BACKEND_URL}/team-lead/file/preview?path=${encodeURIComponent(app.photo)}`}
                alt={app.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon size={20} className="text-slate-400 sm:w-6 sm:h-6" />
            )}
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            <h5 className="font-bold text-slate-900 text-sm truncate pr-2">
              {app.name}
            </h5>
            <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 mt-0.5">
              <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">
                {app.badge || "No Badge"}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider ${
                  app.type === "participant"
                    ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                {app.type === "participant" ? "Participant" : "Accompany"}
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
                  {app.visa_status || "Pending"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Metadata Column (Read-Only) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full xl:flex-1 bg-slate-50/50 p-2.5 sm:p-3 rounded-lg border border-slate-100 min-w-0">
          <div className="flex items-center gap-2 w-full sm:flex-1 min-w-0 text-sm text-slate-600">
            <Building size={14} className="text-slate-400 shrink-0" />
            <span className="truncate font-medium">
              {app.agency ? (
                app.agency
              ) : (
                <span className="text-slate-400 italic">
                  No Agency Provided
                </span>
              )}
            </span>
          </div>

          <div className="hidden sm:block w-px h-6 bg-slate-200"></div>

          <div className="flex items-center gap-2 w-full sm:flex-1 min-w-0 text-sm text-slate-600">
            <MapPin size={14} className="text-slate-400 shrink-0" />
            <span className="truncate">
              {app.locality ? (
                app.locality
              ) : (
                <span className="text-slate-400 italic">
                  No Locality Provided
                </span>
              )}
            </span>
          </div>
        </div>

        {/* 3. Action Buttons Column */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap xl:flex-nowrap items-center xl:justify-end gap-2 w-full xl:w-auto shrink-0 pt-3 mt-1 xl:pt-0 xl:mt-0 border-t border-slate-100 xl:border-none">
          <FileActionSplitButton filePath={app.photo} label="Photo" />
          <FileActionSplitButton filePath={app.passport} label="Passport" />
          {app.visa && (
            <FileActionSplitButton filePath={app.visa} label="Visa" />
          )}
        </div>
      </div>
    </div>
  );
};

// =========================
// SPLIT BUTTON (Same styling as TeamOverviewView)
// =========================
const FileActionSplitButton = ({ filePath, label }) => {
  if (!filePath) {
    return (
      <div className="flex items-center justify-center bg-slate-50 border border-slate-100 text-slate-400 rounded-md px-3 h-[36px] text-xs font-bold cursor-not-allowed w-full sm:w-auto shrink-0">
        {label} Missing
      </div>
    );
  }

  const previewUrl = `${import.meta.env.VITE_BACKEND_URL}/team-lead/file/preview?path=${encodeURIComponent(filePath)}`;
  const downloadUrl = `${import.meta.env.VITE_BACKEND_URL}/team-lead/file/download?path=${encodeURIComponent(filePath)}`;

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

export default VisaModule;
