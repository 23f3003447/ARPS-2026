import { useState, useEffect, useCallback } from "react";
import { User, AlertCircle, Search, Download } from "lucide-react";
import UserViewSkeleton from "./UserViewSkeleton";
import * as XLSX from "xlsx";

const UsersView = () => {
  const [participants, setParticipants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchParticipants = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/participants`,
        {
          credentials: "include",
        },
      );

      if (!res.ok) {
        throw new Error(`Server error: ${res.status}`);
      }

      const data = await res.json();
      setParticipants(data || []);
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

  useEffect(() => {
    fetchParticipants();
  }, [fetchParticipants]);

  // Client-side filtering (Now includes visa_status)
  const filteredParticipants = participants.filter((p) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      (p.name && p.name.toLowerCase().includes(searchLower)) ||
      (p.badge_id && p.badge_id.toLowerCase().includes(searchLower)) ||
      (p.pranth && p.pranth.toLowerCase().includes(searchLower)) ||
      (p.visa_status && p.visa_status.toLowerCase().includes(searchLower))
    );
  });

  const handleExportExcel = () => {
    if (filteredParticipants.length === 0) return;
    const data = filteredParticipants.map((p) => ({
      Name: p.name || "",
      "Badge ID": p.badge_id || "",
      Pranth: p.pranth || "",
      "Permanent Address": p.permanent_address || "",
      // "Visa Status": p.visa_status || "Not Required",
      "Registered Date": p.created_at
        ? new Date(p.created_at).toLocaleDateString("en-GB")
        : "--",
      // "Passport Expiry": p.passport_expiry
      //   ? new Date(p.passport_expiry).toLocaleDateString("en-GB")
      //   : "--",
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Participants");
    XLSX.writeFile(
      workbook,
      `Participants_Export_${new Date().toISOString().split("T")[0]}.xlsx`,
    );
  };

  const getVisaStatusStyle = (status) => {
    switch (status?.toLowerCase()) {
      case "approved":
        return "bg-green-50 text-green-700 border-green-200";
      case "pending":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "rejected":
        return "bg-red-50 text-red-700 border-red-200";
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
            Participants Directory
          </h2>
          <p className="text-slate-500 mt-1">
            Total registered participants: {participants.length}
          </p>
        </div>

        {/* Export Button */}
        <button
          onClick={handleExportExcel}
          disabled={filteredParticipants.length === 0}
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
              placeholder="Search by name, ID, Pranth, or Visa status..."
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
                  Participant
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
                  Pranth
                </th>
                {/* <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                >
                  Visa Status
                </th> */}
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                >
                  Permanent Address
                </th>

                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                >
                  Registered Date
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {filteredParticipants.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-6 py-8 text-center text-slate-500"
                  >
                    No participants found matching "{searchTerm}"
                  </td>
                </tr>
              ) : (
                filteredParticipants.map((p, index) => (
                  <tr
                    key={p.badge_id || index}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-slate-100 rounded-full flex items-center justify-center overflow-hidden border border-slate-200">
                          {p.profile_photo ? (
                            <img
                              className="h-full w-full object-cover"
                              src={`${import.meta.env.VITE_BACKEND_URL}/${p.profile_photo}`}
                              alt={p.name}
                            />
                          ) : (
                            <User size={20} className="text-slate-400" />
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-slate-900">
                            {p.name || "--"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-mono text-slate-600">
                        {p.badge_id || "Unassigned"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-slate-600">
                        {p.pranth || "N/A"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-slate-600">
                        {p.permanent_address || "N/A"}
                      </div>
                    </td>                    
                    {/* <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full border ${getVisaStatusStyle(p.visa_status)}`}
                      >
                        {p.visa_status || "Not Required"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                      {p.passport_expiry
                        ? new Date(p.passport_expiry).toLocaleDateString(
                            "en-GB",
                          )
                        : "--"}
                    </td> */}
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                      {p.created_at
                        ? new Date(p.created_at).toLocaleDateString("en-GB")
                        : "--"}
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

export default UsersView;
