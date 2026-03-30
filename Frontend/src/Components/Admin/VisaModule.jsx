import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  Users,
  ChevronDown,
  ChevronUp,
  Download,
  Upload,
  User,
  ShieldCheck,
  MapPin,
  Building,
  Loader2,
  AlertCircle,
} from "lucide-react";
import VisaSkeleton from "./VisaSkeleton";

const VisaModule = ({ moduleInfo, goBack }) => {
  const [teamData, setTeamData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTeamData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ name: moduleInfo.id });
        const res = await fetch(
          `${import.meta.env.VITE_BACKEND_URL}/admin/team?${params.toString()}`,
          {
            credentials: "include",
          },
        );

        if (!res.ok) throw new Error(`Failed to load ${moduleInfo.name} data`);

        const data = await res.json();
        setTeamData(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTeamData();
  }, [moduleInfo.id, moduleInfo.name]);
  if (isLoading) {
    return <VisaSkeleton />;
  }
  return (
    <div className="animate-fadeIn font-sans">
      <div className="mb-8 flex items-center gap-4">
        <button
          onClick={goBack}
          className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {moduleInfo.name}
          </h2>
          <p className="text-slate-500 mt-1">Hierarchy and assignments</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center gap-3">
          <AlertCircle size={20} />
          <p className="font-medium">{error}</p>
        </div>
      )}

      {teamData && !isLoading && !error && (
        <>
          {teamData.lead && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-8 flex items-center gap-5 border-l-4 border-l-blue-600">
              <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center shrink-0">
                <ShieldCheck size={32} />
              </div>
              <div>
                <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">
                  Team Lead
                </p>
                <h3 className="text-xl font-bold text-slate-900">
                  {teamData.lead.name}
                </h3>
                <p className="text-sm text-slate-500">{teamData.lead.email}</p>
              </div>
            </div>
          )}

          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Users size={20} className="text-slate-500" />
            Team Members ({teamData.members?.length || 0})
          </h3>

          <div className="space-y-4">
            {teamData.members?.map((member) => (
              <VisaMemberAccordion key={member.volunteer_id} member={member} />
            ))}
            {teamData.members?.length === 0 && (
              <p className="text-slate-500 bg-white p-6 rounded-xl border border-slate-200 text-center">
                No volunteers assigned to this team yet.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};

// --- SUB-COMPONENTS SCOPED ONLY TO VISA ---

const VisaMemberAccordion = ({ member }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-4 sm:p-5 flex items-center justify-between bg-slate-50/50 hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-slate-200 text-slate-600 rounded-full flex items-center justify-center shrink-0">
            <User size={20} />
          </div>
          <div className="text-left">
            <h4 className="font-bold text-slate-900">{member.name}</h4>
            <p className="text-xs text-slate-500">
              {member.role} • {member.participants?.length || 0} Participants
              Assigned
            </p>
          </div>
        </div>
        <div className="text-slate-400">
          {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </div>
      </button>

      {isExpanded && (
        <div className="p-4 sm:p-6 border-t border-slate-200 bg-white">
          {!member.participants || member.participants.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-4">
              No participants assigned to this volunteer yet.
            </p>
          ) : (
            <div className="space-y-6">
              {member.participants.map((p) => (
                <VisaParticipantCard key={p.participant_id} participant={p} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const VisaParticipantCard = ({ participant }) => {
  const [agency, setAgency] = useState(participant.agency || "");
  const [locality, setLocality] = useState(participant.locality || "");
  const [visaFileUrl, setVisaFileUrl] = useState(participant.visa_file);
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingDetails, setIsSavingDetails] = useState(false);

  const isAgencyLocked = Boolean(participant.agency);
  const isLocalityLocked = Boolean(participant.locality);
  const hasVisa = Boolean(visaFileUrl);

  const handleBlurSave = async () => {
    if (
      (agency === (participant.agency || "") &&
        locality === (participant.locality || "")) ||
      (isAgencyLocked && isLocalityLocked)
    )
      return;

    setIsSavingDetails(true);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/participant/${participant.participant_id}/details`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ agency, locality }),
        },
      );
      if (!res.ok) throw new Error("Failed to save details");
    } catch (err) {
      console.error(err);
      alert("Failed to save Agency/Locality. Please try again.");
    } finally {
      setIsSavingDetails(false);
    }
  };

  const handleVisaUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    setIsUploading(true);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/participant/${participant.participant_id}/upload-visa`,
        {
          method: "POST",
          body: formData,
          credentials: "include",
        },
      );

      if (!res.ok) throw new Error("Upload failed");

      const data = await res.json();
      setVisaFileUrl(data.file_path);
    } catch (err) {
      console.error(err);
      alert("Failed to upload visa file. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="border border-slate-100 rounded-lg p-4 bg-slate-50/30 flex flex-col xl:flex-row gap-6">
      <div className="flex items-center gap-4 xl:w-1/3 shrink-0">
        <div className="w-14 h-14 bg-slate-200 rounded-full flex items-center justify-center shrink-0 overflow-hidden">
          {participant.profile_photo ? (
            <img
              src={`${import.meta.env.VITE_BACKEND_URL}/${participant.profile_photo}`}
              alt={participant.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <User size={24} className="text-slate-400" />
          )}
        </div>
        <div>
          <h5 className="font-bold text-slate-900">{participant.name}</h5>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs font-mono bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
              {participant.badge_id}
            </span>
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <MapPin size={12} /> {participant.pranth}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 xl:w-1/3 relative">
        {isSavingDetails && (
          <div className="absolute -top-4 right-0 text-[10px] text-blue-500 flex items-center gap-1">
            <Loader2 size={10} className="animate-spin" /> Saving...
          </div>
        )}
        <div className="flex-1">
          <label className="text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <Building size={12} /> Agency
          </label>
          <input
            type="text"
            value={agency}
            onChange={(e) => setAgency(e.target.value)}
            onBlur={handleBlurSave}
            disabled={isAgencyLocked || isSavingDetails}
            className={`w-full text-sm rounded-md border p-2 outline-none transition-colors ${isAgencyLocked ? "bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed" : "bg-white border-slate-300 focus:border-blue-500 focus:ring-1"}`}
          />
        </div>
        <div className="flex-1">
          <label className="text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <MapPin size={12} /> Locality
          </label>
          <input
            type="text"
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            onBlur={handleBlurSave}
            disabled={isLocalityLocked || isSavingDetails}
            className={`w-full text-sm rounded-md border p-2 outline-none transition-colors ${isLocalityLocked ? "bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed" : "bg-white border-slate-300 focus:border-blue-500 focus:ring-1"}`}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-2 xl:w-1/3 xl:justify-end">
        <a
          href={
            participant.profile_photo
              ? `${import.meta.env.VITE_BACKEND_URL}/${participant.profile_photo}`
              : "#"
          }
          target="_blank"
          rel="noopener noreferrer"
          className={`text-xs font-medium border py-2 px-3 rounded-md transition-colors flex items-center gap-1.5 shadow-sm ${participant.profile_photo ? "bg-white border-slate-200 hover:bg-slate-50 text-slate-700" : "bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed pointer-events-none"}`}
        >
          <Download size={14} /> Profile
        </a>
        <a
          href={
            participant.passport_file
              ? `${import.meta.env.VITE_BACKEND_URL}/${participant.passport_file}`
              : "#"
          }
          target="_blank"
          rel="noopener noreferrer"
          className={`text-xs font-medium border py-2 px-3 rounded-md transition-colors flex items-center gap-1.5 shadow-sm ${participant.passport_file ? "bg-white border-slate-200 hover:bg-slate-50 text-slate-700" : "bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed pointer-events-none"}`}
        >
          <Download size={14} /> Passport
        </a>

        {isUploading ? (
          <button
            disabled
            className="text-xs font-medium bg-blue-50 text-blue-400 border border-blue-100 py-2 px-3 rounded-md flex items-center gap-1.5 cursor-wait shadow-sm"
          >
            <Loader2 size={14} className="animate-spin" /> Uploading...
          </button>
        ) : hasVisa ? (
          <a
            href={`${import.meta.env.VITE_BACKEND_URL}/${visaFileUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium bg-emerald-50 border border-emerald-100 hover:bg-emerald-100 text-emerald-700 py-2 px-3 rounded-md transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Download size={14} /> Download Visa
          </a>
        ) : (
          <label className="text-xs font-medium bg-blue-50 border border-blue-100 hover:bg-blue-100 text-blue-700 py-2 px-3 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm">
            <Upload size={14} /> Upload Visa
            <input
              type="file"
              className="hidden"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleVisaUpload}
            />
          </label>
        )}
      </div>
    </div>
  );
};

export default VisaModule;
