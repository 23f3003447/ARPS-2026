import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  Search,
  Save,
  AlertCircle,
  Loader2,
  User as UserIcon,
  CheckCircle2,
} from "lucide-react";

const ViewerAccessView = () => {
  const [participants, setParticipants] = useState([]);
  const [originalParticipants, setOriginalParticipants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [hasChanges, setHasChanges] = useState(false);

  // Fetch Participants
  const fetchAccessData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/participant-access`,
        { credentials: "include" },
      );

      if (!res.ok) throw new Error("Failed to fetch participant access data.");

      const data = await res.json();
      setParticipants(data || []);
      setOriginalParticipants(JSON.parse(JSON.stringify(data || []))); // Deep copy for baseline
      setHasChanges(false);
    } catch (err) {
      console.error(err);
      setError("Unable to connect to the server. Please check your network.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccessData();
  }, [fetchAccessData]);

  // Handle Checkbox Toggles (Enforces Mutual Exclusivity AND Deep Change Detection)
  const handleAccessToggle = (userId, accessType) => {
    setParticipants((prev) => {
      const updated = prev.map((p) => {
        if (p.user_id === userId) {
          if (accessType === "pranth") {
            const newPranthStatus = !p.pranth_viewer;
            return {
              ...p,
              pranth_viewer: newPranthStatus,
              arab_viewer: newPranthStatus ? false : p.arab_viewer,
            };
          } else if (accessType === "arab") {
            const newArabStatus = !p.arab_viewer;
            return {
              ...p,
              arab_viewer: newArabStatus,
              pranth_viewer: newArabStatus ? false : p.pranth_viewer,
            };
          }
        }
        return p;
      });

      // ✅ SMART CHANGE DETECTION: Compare the updated array against the original baseline
      const hasActualChanges = updated.some((updatedUser) => {
        const originalUser = originalParticipants.find(
          (o) => o.user_id === updatedUser.user_id,
        );
        return (
          originalUser &&
          (originalUser.pranth_viewer !== updatedUser.pranth_viewer ||
            originalUser.arab_viewer !== updatedUser.arab_viewer)
        );
      });

      setHasChanges(hasActualChanges);
      return updated;
    });
  };

  // Submit Bulk Update
  const handleSave = async () => {
    setIsSaving(true);
    setError(null);
    setSuccessMsg(null);

    try {
      // Find only the participants whose access has changed to keep the payload light
      const changedParticipants = participants.filter((p) => {
        const original = originalParticipants.find(
          (o) => o.user_id === p.user_id,
        );
        return (
          original.pranth_viewer !== p.pranth_viewer ||
          original.arab_viewer !== p.arab_viewer
        );
      });

      if (changedParticipants.length === 0) {
        setHasChanges(false);
        setIsSaving(false);
        return;
      }

      const payload = {
        updates: changedParticipants.map((p) => ({
          user_id: p.user_id,
          pranth_viewer: p.pranth_viewer,
          arab_viewer: p.arab_viewer,
        })),
      };

      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/participant-access`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.detail || "Failed to update access.");
      }

      setSuccessMsg("Access permissions updated successfully.");

      // Establish new baseline to disable the save button again
      setOriginalParticipants(JSON.parse(JSON.stringify(participants)));
      setHasChanges(false);

      // Auto-hide success message after 3 seconds
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Filter participants based on search
  const filteredParticipants = participants.filter((p) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      (p.name && p.name.toLowerCase().includes(searchLower)) ||
      (p.badge_id && p.badge_id.toLowerCase().includes(searchLower)) ||
      (p.pranth && p.pranth.toLowerCase().includes(searchLower)) ||
      (p.current_responsibility &&
        p.current_responsibility.toLowerCase().includes(searchLower))
    );
  });

  if (isLoading) {
    return (
      <div className="animate-fadeIn p-10 flex flex-col items-center justify-center min-h-[50vh] text-slate-500">
        <Loader2 size={40} className="animate-spin mb-4 text-blue-500" />
        <p className="font-medium">Loading access data...</p>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn pb-12 font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
      {/* HEADER SECTION */}
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <Users className="text-blue-600" size={32} />
            Viewer Access Management
          </h2>
          <p className="text-slate-500 mt-2 text-sm sm:text-base">
            Grant read-only viewer privileges to specific participants.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={!hasChanges || isSaving}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 sm:py-2.5 px-6 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          {isSaving ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Save size={18} />
          )}
          Save Changes
        </button>
      </div>

      {/* NOTIFICATIONS */}
      {error && (
        <div className="mb-6 bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-3 border border-red-100 shadow-sm">
          <AlertCircle size={20} className="shrink-0" />
          <p className="font-medium text-sm">{error}</p>
        </div>
      )}

      {successMsg && (
        <div className="mb-6 bg-emerald-50 text-emerald-700 p-4 rounded-xl flex items-center gap-3 border border-emerald-100 shadow-sm">
          <CheckCircle2 size={20} className="shrink-0" />
          <p className="font-medium text-sm">{successMsg}</p>
        </div>
      )}

      {/* MAIN CONTENT BOX */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {/* SEARCH BAR */}
        <div className="p-3 sm:p-4 border-b border-slate-100 bg-slate-50/50">
          <div className="relative max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={16} className="text-slate-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-2.5 sm:py-2 border border-slate-200 rounded-lg bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base sm:text-sm transition-colors"
              placeholder="Search by name, ID, or Pranth..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* --- MOBILE VIEW: Card Layout --- */}
        <div className="block md:hidden divide-y divide-slate-100">
          {filteredParticipants.length === 0 ? (
            <div className="px-4 py-12 text-center text-slate-500">
              No participants found matching your search.
            </div>
          ) : (
            filteredParticipants.map((p) => (
              <div
                key={p.user_id}
                className="p-4 hover:bg-slate-50 transition-colors"
              >
                {/* User Info Header */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                    {p.photo ? (
                      <img
                        src={`${import.meta.env.VITE_BACKEND_URL}/${p.photo}`}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UserIcon size={20} className="text-slate-400" />
                    )}
                  </div>
                  <div>
                    <div className="font-bold text-base text-slate-900 line-clamp-1">
                      {p.name || "Unknown"}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm mt-0.5">
                      <span className="font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded text-xs">
                        {p.badge_id || "Unassigned"}
                      </span>
                      <span className="text-slate-500 text-xs">
                        {p.pranth || "No Pranth"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Responsibility */}
                <div className="mb-4 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <span className="block text-xs font-bold text-slate-500 uppercase mb-1">
                    Current Responsibility
                  </span>
                  <div className="text-sm text-slate-700">
                    {p.current_responsibility || "N/A"}
                  </div>
                </div>

                {/* Toggles (Side-by-side on mobile) */}
                <div className="flex gap-3">
                  <label className="flex-1 flex flex-col items-center justify-center gap-2 bg-white border border-slate-200 p-3 rounded-xl shadow-sm cursor-pointer hover:bg-blue-50/50 hover:border-blue-200 transition-all">
                    <span className="text-xs font-bold text-slate-600 text-center">
                      Pranth Viewer
                    </span>
                    <input
                      type="checkbox"
                      checked={p.pranth_viewer}
                      onChange={() => handleAccessToggle(p.user_id, "pranth")}
                      className="w-6 h-6 cursor-pointer rounded border-slate-300 accent-blue-600 focus:ring-blue-500 transition-all"
                    />
                  </label>

                  <label className="flex-1 flex flex-col items-center justify-center gap-2 bg-white border border-slate-200 p-3 rounded-xl shadow-sm cursor-pointer hover:bg-emerald-50/50 hover:border-emerald-200 transition-all">
                    <span className="text-xs font-bold text-slate-600 text-center">
                      Arab Viewer
                    </span>
                    <input
                      type="checkbox"
                      checked={p.arab_viewer}
                      onChange={() => handleAccessToggle(p.user_id, "arab")}
                      className="w-6 h-6 cursor-pointer rounded border-slate-300 accent-emerald-600 focus:ring-emerald-500 transition-all"
                    />
                  </label>
                </div>
              </div>
            ))
          )}
        </div>

        {/* --- DESKTOP VIEW: Traditional Table --- */}
        <div className="hidden md:block overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider"
                >
                  Participant
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider"
                >
                  Badge ID & Pranth
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider"
                >
                  Current Responsibility
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider"
                >
                  Pranth Viewer
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider"
                >
                  Arab Viewer
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {filteredParticipants.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-6 py-12 text-center text-slate-500"
                  >
                    No participants found matching your search.
                  </td>
                </tr>
              ) : (
                filteredParticipants.map((p) => (
                  <tr
                    key={p.user_id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    {/* Participant Info */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                          {p.photo ? (
                            <img
                              src={`${import.meta.env.VITE_BACKEND_URL}/${p.photo}`}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <UserIcon size={18} className="text-slate-400" />
                          )}
                        </div>
                        <div className="font-bold text-sm text-slate-900 truncate max-w-45">
                          {p.name || "Unknown"}
                        </div>
                      </div>
                    </td>

                    {/* Metadata */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="text-sm font-mono text-slate-600">
                          {p.badge_id || "Unassigned"}
                        </span>
                        <span className="text-xs text-slate-400 mt-0.5">
                          {p.pranth || "No Pranth"}
                        </span>
                      </div>
                    </td>

                    {/* Current Responsibility */}
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="text-sm text-slate-600">
                        {p.current_responsibility || "N/A"}
                      </div>
                    </td>

                    {/* Pranth Native Checkbox */}
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <input
                        type="checkbox"
                        checked={p.pranth_viewer}
                        onChange={() => handleAccessToggle(p.user_id, "pranth")}
                        className="w-5 h-5 cursor-pointer rounded border-slate-300 accent-blue-600 focus:ring-blue-500 transition-all"
                      />
                    </td>

                    {/* Arab Native Checkbox */}
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <input
                        type="checkbox"
                        checked={p.arab_viewer}
                        onChange={() => handleAccessToggle(p.user_id, "arab")}
                        className="w-5 h-5 cursor-pointer rounded border-slate-300 accent-emerald-600 focus:ring-emerald-500 transition-all"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ViewerAccessView;
