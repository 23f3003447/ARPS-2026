import { useState, useEffect, useCallback } from "react";

import {
  Search,
  ShieldCheck,
  AlertCircle,
  Loader2,
  RefreshCw,
  User,
} from "lucide-react";

import { useDialog } from "../../context/DialogContext";

const API_URL = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/+$/, "");

const VisaRequirementsView = () => {
  const { showAlert, confirmAction } = useDialog();

  const [participants, setParticipants] = useState([]);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");

  const [filter, setFilter] = useState("all");

  const [updatingId, setUpdatingId] = useState(null);

  // ==========================================
  // FETCH PARTICIPANTS
  // ==========================================

  const fetchParticipants = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_URL}/team-lead/visa-requirements`, {
        credentials: "include",
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Failed to fetch participants",
        );
      }

      setParticipants(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchParticipants();
  }, [fetchParticipants]);

  // ==========================================
  // UPDATE VISA REQUIREMENT
  // ==========================================

  const handleVisaRequirement = async (participant, required) => {
    if (updatingId !== null) return;

    if (participant.visa_required === required) {
      return;
    }

    const confirmed = await confirmAction(
      `Change visa requirement for ${participant.name} to ${
        required ? "Yes" : "No"
      }?` +
        (!required
          ? "\n\nExisting visa team assignments for this participant and accompanying people will be removed. Previously uploaded documents will be retained."
          : ""),
      {
        title: "Change visa requirement",

        type: required ? "info" : "warning",

        confirmText: "Update requirement",

        cancelText: "Cancel",
      },
    );

    if (!confirmed) return;

    setUpdatingId(participant.participant_id);

    try {
      const res = await fetch(
        `${API_URL}/master/participants/${participant.participant_id}/visa-requirement`,
        {
          method: "PATCH",

          credentials: "include",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            visa_required: required,
          }),
        },
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Failed to update visa requirement",
        );
      }

      // Update participant in local state

      setParticipants((prev) =>
        prev.map((p) =>
          p.participant_id === participant.participant_id
            ? {
                ...p,
                visa_required: data.visa_required,
              }
            : p,
        ),
      );

      await showAlert(
        data.message || "Visa requirement updated successfully.",
        {
          title: "Requirement updated",

          type: "success",

          confirmText: "Done",
        },
      );
    } catch (err) {
      await showAlert(err.message, {
        title: "Update failed",
        type: "error",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  // ==========================================
  // STATISTICS
  // ==========================================

  const requiredCount = participants.filter(
    (p) => p.visa_required === true,
  ).length;

  const notRequiredCount = participants.filter(
    (p) => p.visa_required === false,
  ).length;

  // ==========================================
  // FILTER PARTICIPANTS
  // ==========================================

  const filteredParticipants = participants.filter((p) => {
    const search = searchTerm.trim().toLowerCase();

    const matchesSearch =
      (p.name || "").toLowerCase().includes(search) ||
      (p.badge_id || "").toLowerCase().includes(search);

    const matchesFilter =
      filter === "all" ||
      (filter === "yes" && p.visa_required === true) ||
      (filter === "no" && p.visa_required === false) ||
      (filter === "unset" && p.visa_required == null);

    return matchesSearch && matchesFilter;
  });

  // ==========================================
  // LOADING
  // ==========================================

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] gap-3">
        <Loader2 size={32} className="animate-spin text-blue-600" />

        <p className="text-sm text-slate-500">Loading participants...</p>
      </div>
    );
  }

  // ==========================================
  // ERROR
  // ==========================================

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <div className="flex items-center gap-2 text-red-600">
          <AlertCircle size={20} />

          <p className="text-sm font-medium">{error}</p>
        </div>

        <button
          onClick={fetchParticipants}
          className="mt-4 rounded-lg bg-white border border-red-200 px-4 py-2 text-sm font-semibold text-red-600"
        >
          Try again
        </button>
      </div>
    );
  }

  // ==========================================
  // MAIN VIEW
  // ==========================================

  return (
    <div className="w-full min-w-0 pb-8">
      {/* HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck size={26} className="text-blue-600 shrink-0" />
            Visa Requirements
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Manage visa requirements for participants.
          </p>
        </div>

        <button
          onClick={fetchParticipants}
          disabled={updatingId !== null}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-sm text-slate-500">Total Participants</p>

          <p className="text-2xl font-bold text-slate-900 mt-2">
            {participants.length}
          </p>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <p className="text-sm text-amber-700">Visa Required</p>

          <p className="text-2xl font-bold text-amber-800 mt-2">
            {requiredCount}
          </p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <p className="text-sm text-emerald-700">Visa Not Required</p>

          <p className="text-2xl font-bold text-emerald-800 mt-2">
            {notRequiredCount}
          </p>
        </div>
      </div>

      {/* SEARCH AND FILTER */}

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1 min-w-0">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name or badge ID..."
            aria-label="Search participants"
            className="w-full rounded-lg border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Filter visa requirements"
          className="w-full sm:w-48 rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none"
        >
          <option value="all">All Participants</option>

          <option value="yes">Visa Required</option>

          <option value="no">Visa Not Required</option>

          <option value="unset">Not Set</option>
        </select>
      </div>

      {/* PARTICIPANTS LIST */}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* DESKTOP HEADER */}

        <div className="hidden md:grid grid-cols-[minmax(0,1fr)_160px_180px] gap-4 px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
          <span>Participant</span>

          <span>Badge ID</span>

          <span>Visa Requirement</span>
        </div>

        {filteredParticipants.length === 0 ? (
          <div className="text-center py-12 px-4 text-sm text-slate-500">
            No participants found.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredParticipants.map((p) => (
              <div
                key={p.participant_id}
                className="flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_160px_180px] md:items-center gap-3 sm:gap-4 p-4 sm:px-5 hover:bg-slate-50/50"
              >
                {/* PARTICIPANT NAME */}

                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 shrink-0 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                    <User size={18} />
                  </div>

                  <p className="text-sm font-semibold text-slate-900 break-words min-w-0">
                    {p.name || "Unknown participant"}
                  </p>
                </div>

                {/* BADGE ID */}

                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span className="md:hidden text-xs text-slate-500">
                    Badge ID
                  </span>

                  <span className="text-xs font-mono bg-slate-100 rounded px-2 py-1 text-slate-600 break-all">
                    {p.badge_id || "N/A"}
                  </span>
                </div>

                {/* VISA REQUIREMENT */}

                <div className="flex items-center justify-between md:justify-start gap-3">
                  <span className="md:hidden text-xs font-medium text-slate-600">
                    Visa Required
                  </span>

                  <div className="relative min-w-0 w-full max-w-[180px]">
                    <select
                      aria-label={`Visa requirement for ${p.name}`}
                      value={
                        p.visa_required === true
                          ? "yes"
                          : p.visa_required === false
                            ? "no"
                            : ""
                      }
                      disabled={updatingId !== null}
                      onChange={(e) =>
                        handleVisaRequirement(p, e.target.value === "yes")
                      }
                      className={`w-full rounded-lg border px-3 py-2.5 text-xs font-semibold outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                        p.visa_required === true
                          ? "bg-amber-50 border-amber-200 text-amber-700"
                          : p.visa_required === false
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                            : "bg-slate-50 border-slate-200 text-slate-600"
                      }`}
                    >
                      <option value="" disabled>
                        Not Set
                      </option>

                      <option value="yes">Yes</option>

                      <option value="no">No</option>
                    </select>

                    {updatingId === p.participant_id && (
                      <Loader2
                        size={14}
                        className="absolute right-7 top-1/2 -translate-y-1/2 animate-spin pointer-events-none"
                      />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500 mt-4">
        Showing {filteredParticipants.length} of {participants.length}{" "}
        participants
      </p>
    </div>
  );
};

export default VisaRequirementsView;
