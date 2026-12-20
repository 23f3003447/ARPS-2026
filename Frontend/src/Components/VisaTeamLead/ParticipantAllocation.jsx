import { useState, useEffect, useCallback } from "react";
import {
  Users,
  AlertCircle,
  Loader2,
  FileText,
  User as UserIcon,
  ClipboardList,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import AllocationSkeleton from "./AllocationSkeleton";
import { getFileUrl } from "../../utils/fileUrls";

const ParticipantAllocation = () => {
  const [teamMembers, setTeamMembers] = useState([]);
  const [participants, setParticipants] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Tracks dropdown selections: { "participant-12": volunteer_id }
  const [selections, setSelections] = useState({});
  // Tracks which specific row is currently submitting
  const [assigningId, setAssigningId] = useState(null);
  const [actionError, setActionError] = useState(null);

  const fetchAllocationData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [membersRes, participantsRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_BACKEND_URL}/team-lead/team-members`, {
          credentials: "include",
        }),
        fetch(
          `${import.meta.env.VITE_BACKEND_URL}/team-lead/visa-participants`,
          { credentials: "include" },
        ),
      ]);

      if (!membersRes.ok || !participantsRes.ok) {
        throw new Error("Failed to load allocation data.");
      }

      const membersData = await membersRes.json();
      const participantsData = await participantsRes.json();

      setTeamMembers(membersData || []);
      setParticipants(participantsData || []);
    } catch (err) {
      console.error(err);
      setError("Unable to connect to the server. Please check your network.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllocationData();
  }, [fetchAllocationData]);

  const handleSelectionChange = (compositeKey, volunteerId) => {
    setSelections((prev) => ({
      ...prev,
      [compositeKey]: volunteerId,
    }));
  };

  const handleAssign = async (compositeKey, actualId, personType) => {
    const volunteerId = selections[compositeKey];
    if (!volunteerId) return;

    setAssigningId(compositeKey);
    setActionError(null);

    try {
      const submitData = new FormData();
      submitData.append("type", personType);
      submitData.append("id", actualId);
      submitData.append("volunteer_id", volunteerId);

      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/team-lead/assign`,
        {
          method: "POST",
          credentials: "include",
          body: submitData,
        },
      );

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Assignment failed.");
      }

      // Optimistic UI Update:
      setParticipants((prev) =>
        prev.filter((p) => `${p.type}-${p.id}` !== compositeKey),
      );

      setTeamMembers((prev) =>
        prev.map((v) =>
          v.id === parseInt(volunteerId)
            ? { ...v, assigned_count: v.assigned_count + 1 }
            : v,
        ),
      );

      setSelections((prev) => {
        const newSelections = { ...prev };
        delete newSelections[compositeKey];
        return newSelections;
      });
    } catch (err) {
      setActionError(`Error assigning task: ${err.message}`);
    } finally {
      setAssigningId(null);
    }
  };

  // =========================
  // SKELETON LOADER
  // =========================
  if (isLoading) {
    return <AllocationSkeleton />;
  }

  // =========================
  // ERROR STATE
  // =========================
  if (error) {
    return (
      <div className="animate-fadeIn font-sans flex flex-col items-center justify-center min-h-[60vh] px-4">
        <div className="bg-white border border-slate-200 p-8 rounded-2xl max-w-md w-full text-center shadow-lg">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-5 border border-red-100">
            <AlertCircle size={32} />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">
            Failed to Load Data
          </h3>
          <p className="text-sm text-slate-500 mb-8 leading-relaxed">{error}</p>
          <button
            onClick={fetchAllocationData}
            className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium py-3 px-5 rounded-xl transition-all active:scale-[0.98]"
          >
            <RefreshCw size={18} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // =========================
  // MAIN RENDER
  // =========================
  return (
    <div className="animate-fadeIn pb-12 font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
      {/* HEADER */}
      <div className="mb-10">
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
          <ClipboardList className="text-blue-600" size={32} />
          People Allocation
        </h2>
        <p className="text-slate-500 mt-2 text-lg">
          Distribute visa processing tasks among your team members.
        </p>
      </div>

      {/* ACTION ERROR BANNER */}
      {actionError && (
        <div className="mb-8 bg-red-50 border border-red-200 text-red-800 px-5 py-4 rounded-xl flex items-start gap-3 shadow-sm animate-fadeIn">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-600" />
          <p className="font-medium text-sm">{actionError}</p>
        </div>
      )}

      {/* TEAM CAPACITY OVERVIEW */}
      <div className="mb-10">
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
          <Users size={16} /> Team Capacity
        </h3>
        {teamMembers.length > 0 ? (
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x">
            {teamMembers.map((member) => (
              <div
                key={member.id}
                className="bg-white border border-slate-200 rounded-xl p-4 min-w-[200px] shrink-0 snap-start shadow-sm flex flex-col justify-between hover:border-blue-200 transition-colors"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-500">
                    <UserIcon size={20} />
                  </div>
                  <h4 className="font-bold text-slate-800 text-sm truncate">
                    {member.full_name}
                  </h4>
                </div>
                <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    Assigned People
                  </span>
                  <span className="text-sm font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md">
                    {member.assigned_count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500 text-sm shadow-sm">
            No volunteers found in your team.
          </div>
        )}
      </div>

      {/* PENDING ALLOCATIONS LIST */}
      <div>
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
          <FileText size={16} /> Pending Allocations ({participants.length})
        </h3>

        {participants.length > 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs uppercase tracking-wider">
                    <th className="p-4 font-bold">Applicant</th>
                    <th className="p-4 font-bold">Type</th>
                    <th className="p-4 font-bold">Assign To</th>
                    <th className="p-4 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {participants.map((person) => {
                    const compositeKey = `${person.type}-${person.id}`;
                    const isAssigning = assigningId === compositeKey;
                    const selectedVolunteer = selections[compositeKey] || "";

                    return (
                      <tr
                        key={compositeKey}
                        className="hover:bg-slate-50/50 transition-colors group"
                      >
                        {/* Applicant Column */}
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-slate-100 rounded-full overflow-hidden shrink-0 flex items-center justify-center border border-slate-200">
                              {person.photo ? (
                                <img
                                  src={getFileUrl(person.photo)}
                                  alt={person.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <UserIcon
                                  size={20}
                                  className="text-slate-400"
                                />
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 text-sm">
                                {person.name}
                              </p>
                              <p className="text-xs font-mono text-slate-500 mt-0.5 bg-slate-100 px-1.5 py-0.5 rounded inline-block">
                                {person.badge}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Type Column */}
                        <td className="p-4">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${
                              person.type === "participant"
                                ? "bg-indigo-50 text-indigo-700 border-indigo-100"
                                : "bg-amber-50 text-amber-700 border-amber-100"
                            }`}
                          >
                            {person.type === "participant"
                              ? "Participant"
                              : "Accompanying"}
                          </span>
                        </td>

                        {/* Dropdown Column */}
                        <td className="p-4">
                          <select
                            value={selectedVolunteer}
                            onChange={(e) =>
                              handleSelectionChange(
                                compositeKey,
                                e.target.value,
                              )
                            }
                            disabled={isAssigning || teamMembers.length === 0}
                            className="w-full min-w-[180px] text-sm rounded-lg border border-slate-300 p-2.5 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 bg-white disabled:opacity-50 disabled:bg-slate-50 transition-all cursor-pointer"
                          >
                            <option value="" disabled>
                              Select Volunteer...
                            </option>
                            {teamMembers.map((member) => (
                              <option key={member.id} value={member.id}>
                                {member.full_name} ({member.assigned_count}{" "}
                                active)
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Action Column */}
                        <td className="p-4 text-right">
                          <button
                            onClick={() =>
                              handleAssign(compositeKey, person.id, person.type)
                            }
                            disabled={!selectedVolunteer || isAssigning}
                            className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-5 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm active:scale-[0.98]"
                          >
                            {isAssigning ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <>
                                Assign <ArrowRight size={16} />
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-16 text-center">
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto shadow-sm border border-slate-100 mb-5">
              <CheckCircle2 size={36} className="text-emerald-500" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">All Caught Up!</h3>
            <p className="text-slate-500 mt-2 max-w-md mx-auto">
              There are currently no pending visa applications requiring
              assignment. Great job managing the queue.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ParticipantAllocation;
