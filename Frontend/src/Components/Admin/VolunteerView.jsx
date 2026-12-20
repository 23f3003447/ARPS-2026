import { useState, useEffect, useCallback } from "react";
import { Shield, AlertCircle, Search, Download } from "lucide-react";
import UserViewSkeleton from "./UserViewSkeleton";
import * as XLSX from "xlsx";
import { getFileUrl } from "../../utils/fileUrls";
import { useAuth } from "../../context/AuthContext";

const VolunteerView = () => {
  const { user } = useAuth();
  const [volunteers, setVolunteers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const isMaster = user?.role === "Master";

  const [promotingId, setPromotingId] = useState(null);
  const [promotionError, setPromotionError] = useState("");
  const [promotionSuccess, setPromotionSuccess] = useState("");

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

  const handlePromote = async (volunteer) => {
    if (!isMaster || !volunteer.can_promote) return;

    const confirmed = window.confirm(
      `Promote ${volunteer.full_name} to ${volunteer.team} Team Lead?`,
    );

    if (!confirmed) return;

    setPromotingId(volunteer.volunteer_id);
    setPromotionError("");
    setPromotionSuccess("");

    const url =
      `${import.meta.env.VITE_BACKEND_URL}` +
      `/master/volunteers/${volunteer.volunteer_id}/promote`;

    try {
      let res = await fetch(url, {
        method: "PATCH",
        credentials: "include",
      });

      let data = await res.json();

      if (res.status === 409 && data.detail?.code === "TEAM_LEAD_EXISTS") {
        const replaceConfirmed = window.confirm(data.detail.message);

        if (!replaceConfirmed) return;

        res = await fetch(`${url}?replace_existing=true`, {
          method: "PATCH",
          credentials: "include",
        });

        data = await res.json();
      }

      if (!res.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : data.detail?.message || "Failed to promote volunteer",
        );
      }

      setPromotionSuccess(data.message);

      await fetchVolunteers();
    } catch (err) {
      setPromotionError(err.message);
    } finally {
      setPromotingId(null);
    }
  };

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

                {isMaster && (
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
                    colSpan={isMaster ? 8 : 7}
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

                    {isMaster && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        {v.can_promote ? (
                          <button
                            type="button"
                            onClick={() => handlePromote(v)}
                            disabled={promotingId !== null}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            {promotingId === v.volunteer_id
                              ? "Promoting..."
                              : "Promote to Lead"}
                          </button>
                        ) : v.role === "Team Lead" ? (
                          <span className="text-emerald-600 text-xs font-semibold">
                            Team Lead
                          </span>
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
          {promotionError && (
            <div className="mb-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
              {promotionError}
            </div>
          )}

          {promotionSuccess && (
            <div className="mb-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700">
              {promotionSuccess}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VolunteerView;
