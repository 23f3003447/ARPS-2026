import { useState, useEffect, useCallback } from "react";
import { Shield, AlertCircle, Search, Download } from "lucide-react";
import UserViewSkeleton from "./UserViewSkeleton";
import * as XLSX from "xlsx";
import { getFileUrl } from "../../utils/fileUrls";
import { useAuth } from "../../context/AuthContext";
import { useDialog } from "../../context/DialogContext";
import LeadReplacementModal from "./LeadReplacementModal";
const VolunteerView = () => {
  const { user } = useAuth();
  const [volunteers, setVolunteers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const canManageTeamLead = ["Master", "Admin"].includes(user?.role);
  const { showAlert, confirmAction } = useDialog();
  const [leadToReplace, setLeadToReplace] = useState(null);
  const [roleAction, setRoleAction] = useState(null);

  const fetchVolunteers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/volunteer-management`,
        {
          credentials: "include",
        },
      );

      if (!res.ok) {
        throw new Error(`Server error: ${res.status}`);
      }

      const data = await res.json();
      setVolunteers(data || []);
    } catch (err) {
      if (err.message === "Failed to fetch") {
        setError("Network error: Unable to connect to the server.");
      } else {
        setError(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getReplacementCandidates = (lead) => {
    if (!lead) return [];

    return volunteers.filter(
      (v) =>
        v.volunteer_id !== lead.volunteer_id &&
        v.team_id === lead.team_id &&
        v.role === "Team Member" &&
        v.can_promote === true,
    );
  };

  const handleDemoteClick = (volunteer) => {
    if (!canManageTeamLead || roleAction !== null) {
      return;
    }

    const candidates = getReplacementCandidates(volunteer);

    if (candidates.length > 0) {
      setLeadToReplace(volunteer);
    } else {
      handleRoleChange(volunteer, "demote");
    }
  };
  const handleRoleChange = async (volunteer, action, replacement = null) => {
    if (!canManageTeamLead || roleAction !== null) {
      return;
    }

    const isPromotion = action === "promote";

    if (isPromotion && !volunteer.can_promote) {
      return;
    }

    if (!isPromotion && volunteer.role !== "Team Lead") {
      return;
    }

    setRoleAction({
      id: volunteer.volunteer_id,
      action,
    });

    try {
      // ==========================================
      // CONFIRMATION
      // ==========================================

      let message = "";

      if (isPromotion) {
        message =
          `Promote ${volunteer.full_name} to ` +
          `${volunteer.team} Team Lead?\n\n` +
          `If this team already has a Lead, use the ` +
          `existing Lead's replacement option.`;
      } else if (replacement) {
        message =
          `Demote ${volunteer.full_name} to Team Member ` +
          `and promote ${replacement.full_name} to Team Lead?`;

        if (volunteer.team === "Visa") {
          message +=
            `\n\nAll participant and accompanying assignments ` +
            `belonging to ${replacement.full_name} will be ` +
            `transferred to ${volunteer.full_name}.`;
        }
      } else {
        message =
          `Demote ${volunteer.full_name} to Team Member?\n\n` +
          `This is only allowed when no other volunteers ` +
          `are assigned to the team.`;
      }

      const confirmed = await confirmAction(message, {
        title: replacement
          ? "Confirm Leadership Replacement"
          : isPromotion
            ? "Promote to Team Lead"
            : "Demote Team Lead",

        type: "warning",

        confirmText: replacement
          ? "Confirm Replacement"
          : isPromotion
            ? "Promote"
            : "Demote",

        cancelText: "Cancel",
      });

      if (!confirmed) return;

      // ==========================================
      // BUILD API URL
      // ==========================================

      let url =
        `${import.meta.env.VITE_BACKEND_URL}` +
        `/master/volunteers/${volunteer.volunteer_id}/${action}`;

      if (replacement) {
        url += `?replacement_id=${replacement.volunteer_id}`;
      }

      // ==========================================
      // BACKEND REQUEST
      // ==========================================

      const response = await fetch(url, {
        method: "PATCH",
        credentials: "include",
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message =
          typeof data.detail === "string"
            ? data.detail
            : data.detail?.message || "Unable to update volunteer role";

        throw new Error(message);
      }

      // ==========================================
      // REFRESH VOLUNTEER DIRECTORY
      // ==========================================

      await fetchVolunteers();

      // ==========================================
      // SUCCESS MESSAGE
      // ==========================================

      let successMessage = data.message || "Volunteer role updated";

      if (replacement) {
        successMessage += `\n\nNew Team Lead: ${data.new_team_lead_name}`;

        if (volunteer.team === "Visa") {
          successMessage +=
            `\nParticipants transferred: ${data.transferred_participants || 0}` +
            `\nAccompanying people transferred: ${data.transferred_accompanying || 0}`;
        }
      }

      await showAlert(successMessage, {
        title: replacement
          ? "Leadership Updated"
          : isPromotion
            ? "Promotion Successful"
            : "Demotion Successful",

        type: "success",

        confirmText: "Done",
      });
    } catch (err) {
      await showAlert(err.message, {
        title: replacement
          ? "Leadership Replacement Failed"
          : isPromotion
            ? "Promotion Failed"
            : "Demotion Failed",

        type: "error",
      });
    } finally {
      setRoleAction(null);
    }
  };
  // ==========================================
  // PROMOTE / DEMOTE VOLUNTEER
  // ==========================================

  useEffect(() => {
    fetchVolunteers();
  }, [fetchVolunteers]);

  // Client-side filtering across the new volunteer data structure
  const filteredVolunteers = volunteers.filter((v) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      (v.full_name && v.full_name.toLowerCase().includes(searchLower)) ||
      (v.badge_id && v.badge_id.toLowerCase().includes(searchLower)) ||
      (v.vibhag && v.vibhag.toLowerCase().includes(searchLower)) ||
      (v.bhag && v.bhag.toLowerCase().includes(searchLower)) ||
      (v.team && v.team.toLowerCase().includes(searchLower))
    );
  });

  const handleExportExcel = () => {
    if (filteredVolunteers.length === 0) return;

    const data = filteredVolunteers.map((v) => ({
      "Full Name": v.full_name || "",
      "Badge ID": v.badge_id || "Unassigned",
      Vibhag: v.vibhag || "N/A",
      Bhag: v.bhag || "N/A",
      Yoga: v.yoga || "N/A",
      "Assigned Team": v.team || "Unassigned",
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Volunteers");
    XLSX.writeFile(
      workbook,
      `Volunteers_Export_${new Date().toISOString().split("T")[0]}.xlsx`,
    );
  };

  const getTeamStyle = (teamName) => {
    switch (teamName?.toLowerCase()) {
      case "visa":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "travel":
        return "bg-sky-50 text-sky-700 border-sky-200";
      case "accommodation":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-slate-50 text-slate-600 border-slate-200";
    }
  };

  if (isLoading) return <UserViewSkeleton />;

  if (error) {
    return (
      <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-lg flex items-center gap-3">
        <AlertCircle size={20} />
        <p className="font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn pb-10 font-sans">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Volunteer Directory
          </h2>
          <p className="text-slate-500 mt-1">
            Total active volunteers: {volunteers.length}
          </p>
        </div>

        {/* Export Button */}
        <button
          onClick={handleExportExcel}
          disabled={filteredVolunteers.length === 0}
          className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium py-2.5 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download size={18} />
          Export Excel
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <div className="relative max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={16} className="text-slate-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-lg leading-5 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-colors"
              placeholder="Search by name, ID, Team, or Region..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                >
                  Volunteer
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                >
                  Badge ID
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                >
                  Vibhag
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                >
                  Bhag
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                >
                  Yoga
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                >
                  Team
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                  Role
                </th>

                {canManageTeamLead && (
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                    Action
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {filteredVolunteers.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManageTeamLead ? 8 : 7}
                    className="px-6 py-8 text-center text-slate-500"
                  >
                    No volunteers found matching "{searchTerm}"
                  </td>
                </tr>
              ) : (
                filteredVolunteers.map((v, index) => (
                  <tr
                    key={v.badge_id || index}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-slate-100 rounded-full flex items-center justify-center overflow-hidden border border-slate-200">
                          {v.photo_path ? (
                            <img
                              className="h-full w-full object-cover"
                              src={getFileUrl(v.photo_path)}
                              alt={v.full_name}
                            />
                          ) : (
                            <Shield size={20} className="text-slate-400" />
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-bold text-slate-900">
                            {v.full_name || "Unknown"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-mono text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded inline-block">
                        {v.badge_id || "Unassigned"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-slate-600">
                        {v.vibhag || "N/A"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-slate-600">
                        {v.bhag || "N/A"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-slate-600">
                        {v.yoga || "N/A"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 inline-flex text-[10px] uppercase font-bold tracking-wider rounded-md border ${getTeamStyle(v.team)}`}
                      >
                        {v.team || "Unassigned"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          v.role === "Team Lead"
                            ? "bg-purple-100 text-purple-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {v.role || "Unassigned"}
                      </span>
                    </td>

                    {canManageTeamLead && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        {v.role === "Team Lead" ? (
                          // ==========================================
                          // DEMOTE BUTTON
                          // ==========================================

                          <button
                            type="button"
                            onClick={() => handleDemoteClick(v)}
                            disabled={roleAction !== null}
                            className="
          inline-flex items-center justify-center
          bg-red-50 hover:bg-red-100
          text-red-600 border border-red-200
          px-4 py-2 rounded-lg
          text-xs font-semibold
          transition-colors
          disabled:opacity-50
          disabled:cursor-not-allowed
        "
                          >
                            {roleAction?.id === v.volunteer_id &&
                            roleAction?.action === "demote"
                              ? "Updating..."
                              : "Demote / Replace Lead"}
                          </button>
                        ) : v.can_promote ? (
                          // ==========================================
                          // PROMOTE BUTTON
                          // ==========================================

                          <button
                            type="button"
                            onClick={() => handleRoleChange(v, "promote")}
                            disabled={roleAction !== null}
                            className="
          inline-flex items-center justify-center
          bg-blue-600 hover:bg-blue-700
          text-white
          px-4 py-2 rounded-lg
          text-xs font-semibold
          transition-colors
          disabled:opacity-50
          disabled:cursor-not-allowed
        "
                          >
                            {roleAction?.id === v.volunteer_id &&
                            roleAction?.action === "promote"
                              ? "Promoting..."
                              : "Promote to Lead"}
                          </button>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      {leadToReplace && (
        <LeadReplacementModal
          currentLead={leadToReplace}
          candidates={getReplacementCandidates(leadToReplace)}
          onCancel={() => setLeadToReplace(null)}
          onConfirm={(replacement) => {
            const outgoingLead = leadToReplace;

            setLeadToReplace(null);

            handleRoleChange(outgoingLead, "demote", replacement);
          }}
        />
      )}
    </div>
  );
};

export default VolunteerView;
