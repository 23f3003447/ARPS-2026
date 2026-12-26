import { useState, useEffect, useCallback } from "react";
import { User, AlertCircle, Search, Download, Trash2, X } from "lucide-react";
import UserViewSkeleton from "./UserViewSkeleton";
import * as XLSX from "xlsx";
import { getFileUrl } from "../../utils/fileUrls";
import { useAuth } from "../../context/AuthContext";
import { useDialog } from "../../context/DialogContext";

const UsersView = () => {
  const [participants, setParticipants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const { showAlert, confirmAction } = useDialog();

  // Modal & Deletion State
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null); // NEW: State for deletion errors
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    userId: null,
    userName: "",
  });
  const { user } = useAuth();

  const canChangeVisaRequirement = ["Master", "Admin"].includes(user?.role);

  const [updatingVisaId, setUpdatingVisaId] = useState(null);
  const [visaError, setVisaError] = useState("");
  const [visaSuccess, setVisaSuccess] = useState("");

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

  const handleVisaRequirement = async (participant, required) => {
    if (!canChangeVisaRequirement) return;

    if (participant.visa_required === required) return;

    const confirmed = await confirmAction(
      `Change visa requirement for ${participant.name} to ${
        required ? "Yes" : "No"
      }?` +
        (!required
          ? "\n\nExisting visa-team assignments for this participant and accompanying people will be removed. Documents will be retained."
          : ""),
      {
        title: "Change visa requirement",
        type: required ? "info" : "warning",
        confirmText: "Update requirement",
      },
    );

    if (!confirmed) return;

    setUpdatingVisaId(participant.participant_id);
    setVisaError("");
    setVisaSuccess("");

    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/master/participants/${participant.participant_id}/visa-requirement`,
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

      await fetchParticipants();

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
      setUpdatingVisaId(null);
    }
  };

  useEffect(() => {
    fetchParticipants();
  }, [fetchParticipants]);

  const filteredParticipants = participants.filter((p) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      (p.name && p.name.toLowerCase().includes(searchLower)) ||
      (p.badge_id && p.badge_id.toLowerCase().includes(searchLower)) ||
      (p.pranth && p.pranth.toLowerCase().includes(searchLower)) ||
      (p.visa_status && p.visa_status.toLowerCase().includes(searchLower)) ||
      (p.current_responsibility &&
        p.current_responsibility.toLowerCase().includes(searchLower)) ||
      (p.permanent_address &&
        p.permanent_address.toLowerCase().includes(searchLower))
    );
  });

  const handleExportExcel = () => {
    if (filteredParticipants.length === 0) return;
    const data = filteredParticipants.map((p) => ({
      Name: p.name || "",
      "Badge ID": p.badge_id || "",
      Pranth: p.pranth || "",
      "Permanent Address": p.permanent_address || "",
      "Current Responsibility": p.current_responsibility || "",
      "Registered Date": p.created_at
        ? new Date(p.created_at).toLocaleDateString("en-GB")
        : "--",
      "Food Preference": getFoodPreference(p),
      "Medical Notes": p.medical_notes || "Not provided",
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Participants");
    XLSX.writeFile(
      workbook,
      `Participants_Export_${new Date().toISOString().split("T")[0]}.xlsx`,
    );
  };

  // --- Modal Handlers ---
  const openDeleteModal = (userId, userName) => {
    setDeleteError(null); // Reset any previous errors when opening
    setDeleteModal({ isOpen: true, userId, userName });
  };

  const closeDeleteModal = () => {
    if (!isDeleting) {
      setDeleteModal({ isOpen: false, userId: null, userName: "" });
      setDeleteError(null); // Clear error when closing
    }
  };

  const confirmDelete = async () => {
    const { userId } = deleteModal;
    setIsDeleting(true);
    setDeleteError(null); // Clear previous error before trying again

    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/${userId}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      if (!res.ok) {
        // Safely try to parse JSON, fallback if the response isn't JSON
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || `Server error: ${res.status}`);
      }

      // Remove from UI
      setParticipants((prev) =>
        prev.filter((p) => (p.user_id || p.id) !== userId),
      );
      closeDeleteModal();
    } catch (err) {
      // Set the error in state instead of using alert()
      setDeleteError(err.message);
    } finally {
      setIsDeleting(false);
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

  const renderVisaRequirement = (p) => {
    if (!canChangeVisaRequirement) {
      return (
        <span
          className={`px-3 py-1 rounded-full text-xs font-bold ${
            p.visa_required === true
              ? "bg-amber-100 text-amber-700"
              : p.visa_required === false
                ? "bg-emerald-100 text-emerald-700"
                : "bg-slate-100 text-slate-600"
          }`}
        >
          {p.visa_required === true
            ? "Yes"
            : p.visa_required === false
              ? "No"
              : "Not Set"}
        </span>
      );
    }

    return (
      <select
        value={
          p.visa_required === true
            ? "yes"
            : p.visa_required === false
              ? "no"
              : ""
        }
        disabled={updatingVisaId !== null}
        onChange={(e) => handleVisaRequirement(p, e.target.value === "yes")}
        className={`px-3 py-2 rounded-lg border text-xs font-bold outline-none cursor-pointer disabled:opacity-50 ${
          p.visa_required === true
            ? "bg-amber-50 border-amber-200 text-amber-700"
            : "bg-emerald-50 border-emerald-200 text-emerald-700"
        }`}
      >
        <option value="" disabled>
          Not Set
        </option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </select>
    );
  };
  const getFoodPreference = (participant) => {
    if (participant.has_food_preference === false) {
      return "No preference";
    }

    if (participant.has_food_preference === true) {
      return participant.food_preferences?.trim() || "Not provided";
    }

    return "Not provided";
  };

  return (
    <div className="animate-fadeIn pb-10 font-sans relative px-4 sm:px-6 lg:px-8">
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        {visaError && (
          <div className="mb-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
            {visaError}
          </div>
        )}

        {visaSuccess && (
          <div className="mb-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700">
            {visaSuccess}
          </div>
        )}
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Participants Directory
          </h2>
          <p className="text-sm sm:text-base text-slate-500 mt-1">
            Total registered participants: {participants.length}
          </p>
        </div>

        <button
          onClick={handleExportExcel}
          disabled={filteredParticipants.length === 0}
          className="w-full sm:w-auto justify-center inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium py-2.5 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download size={18} />
          Export Excel
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Search Bar */}
        <div className="p-3 sm:p-4 border-b border-slate-100 bg-slate-50/50">
          <div className="relative max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={16} className="text-slate-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-2.5 sm:py-2 border border-slate-200 rounded-lg leading-5 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base sm:text-sm transition-colors"
              placeholder="Search by name, ID, Pranth..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* --- MOBILE VIEW: Card Layout --- */}
        <div className="block md:hidden divide-y divide-slate-100">
          {filteredParticipants.length === 0 ? (
            <div className="px-4 py-8 text-center text-slate-500 text-sm">
              No participants found matching "{searchTerm}"
            </div>
          ) : (
            filteredParticipants.map((p, index) => (
              <div
                key={p.badge_id || index}
                className="p-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center">
                    <div className="shrink-0 h-12 w-12 bg-slate-100 rounded-full flex items-center justify-center overflow-hidden border border-slate-200">
                      {p.profile_photo ? (
                        <img
                          className="h-full w-full object-cover"
                          src={`${import.meta.env.VITE_BACKEND_URL}/${p.profile_photo}`}
                          alt={p.name}
                        />
                      ) : (
                        <User size={24} className="text-slate-400" />
                      )}
                    </div>
                    <div className="ml-3">
                      <div className="text-base font-medium text-slate-900">
                        {p.name || "--"}
                      </div>
                      <div className="text-sm font-mono text-slate-500 mt-0.5">
                        {p.badge_id || "Unassigned"}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => openDeleteModal(p.user_id || p.id, p.name)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 -mr-2 rounded-md transition-colors"
                    title="Delete User"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <div>
                    <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                      Pranth
                    </span>
                    <span className="text-sm text-slate-700">
                      {p.pranth || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                      Registered
                    </span>
                    <span className="text-sm text-slate-700">
                      {p.created_at
                        ? new Date(p.created_at).toLocaleDateString("en-GB")
                        : "--"}
                    </span>
                    <div>
                      <span className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                        Visa Required
                      </span>

                      {renderVisaRequirement(p)}
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                        Visa Status
                      </span>

                      <span className="text-sm text-slate-700">
                        {p.visa_status || "Not Set"}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Permanent Address
                  </span>
                  <span className="text-sm text-slate-700 wrap-break-words block">
                    {p.permanent_address || "N/A"}
                  </span>
                </div>
                {/* Food Preference and Medical Notes */}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 border-t border-slate-100 pt-3">
                  {/* Food Preference */}

                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                      Food Preference
                    </span>

                    <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">
                      {getFoodPreference(p)}
                    </p>
                  </div>

                  {/* Medical Notes */}

                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                      Medical Notes
                    </span>

                    <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">
                      {p.medical_notes?.trim() || "Not provided"}
                    </p>
                  </div>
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
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Participant
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Badge ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Pranth
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Permanent Address
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Current Responsibility
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Registered Date
                </th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Actions
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                  Visa Required
                </th>

                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                  Visa Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Food Preference
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Medical Notes
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {filteredParticipants.length === 0 ? (
                <tr>
                  <td
                    colSpan={11}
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
                        <div className="shrink-0 h-10 w-10 bg-slate-100 rounded-full flex items-center justify-center overflow-hidden border border-slate-200">
                          {p.profile_photo ? (
                            <img
                              className="h-full w-full object-cover"
                              src={getFileUrl(p.profile_photo)}
                              alt={p.name}
                            />
                          ) : (
                            <User size={20} className="text-slate-400" />
                          )}
                        </div>
                        <div className="ml-4 text-sm font-medium text-slate-900">
                          {p.name || "--"}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-slate-600">
                      {p.badge_id || "Unassigned"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                      {p.pranth || "N/A"}
                    </td>
                    <td className="px-6 py-4 whitespace-normal wrap-break-words max-w-xs text-sm text-slate-600">
                      {p.permanent_address || "N/A"}
                    </td>
                    <td className="px-6 py-4 whitespace-normal wrap-break-words max-w-xs text-sm text-slate-600">
                      {p.current_responsibility || "N/A"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                      {p.created_at
                        ? new Date(p.created_at).toLocaleDateString("en-GB")
                        : "--"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() =>
                          openDeleteModal(p.user_id || p.id, p.name)
                        }
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-md transition-colors"
                        title="Delete User"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {renderVisaRequirement(p)}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                      {p.visa_status || "Not Set"}
                    </td>
                    {/* Food Preference */}

                    <td className="px-6 py-4  min-w-[180px] max-w-xs">
                      <span
                        className={`text-sm whitespace-pre-wrap break-words ${
                          p.has_food_preference === true
                            ? "text-slate-700"
                            : "text-slate-500"
                        }`}
                      >
                        {getFoodPreference(p)}
                      </span>
                    </td>

                    {/* Medical Notes */}

                    <td className="px-6 py-4 min-w-[200px] max-w-xs">
                      <span className="text-sm text-slate-700 whitespace-pre-wrap break-words">
                        {p.medical_notes?.trim() || "Not provided"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- Delete Confirmation Modal --- */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden animate-slideUp">
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <AlertCircle className="text-red-500" size={20} />
                Confirm Deletion
              </h3>
              <button
                onClick={closeDeleteModal}
                disabled={isDeleting}
                className="text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-50 p-1"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6">
              <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-slate-900">
                  {deleteModal.userName}
                </span>
                ?
              </p>
              <p className="text-xs sm:text-sm text-red-600 mt-3 bg-red-50 p-3 rounded-lg border border-red-100">
                This action is permanent and will remove all associated
                participant, volunteer, visa, and passport data. This cannot be
                undone.
              </p>

              {deleteError && (
                <div className="mt-4 bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg flex items-start gap-2 text-sm animate-fadeIn">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <p>
                    Failed to delete user: <strong>{deleteError}</strong>
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-col-reverse sm:flex-row justify-end gap-3">
              <button
                onClick={closeDeleteModal}
                disabled={isDeleting}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={isDeleting}
                className="w-full sm:w-auto justify-center px-4 py-2.5 sm:py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    Delete User
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersView;
