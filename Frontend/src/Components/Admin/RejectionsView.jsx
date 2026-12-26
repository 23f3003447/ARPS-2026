import React, { useState, useEffect, useCallback } from "react";
import {
  X,
  User,
  Shield,
  AlertCircle,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";
import ApprovalSkeleton from "./ApprovalSkeleton";
import { useDialog } from "../../context/DialogContext";

const extractErrorMessage = async (response, defaultMessage) => {
  try {
    const errorData = await response.json();
    return errorData.detail || errorData.message || defaultMessage;
  } catch (parseError) {
    if (response.status === 401) return "Session expired. Please log in again.";
    if (response.status === 403)
      return "You don't have permission to perform this action.";
    if (response.status === 404) return "Record not found.";
    if (response.status >= 500)
      return "Internal server error. Please try again later.";
    return defaultMessage;
  }
};

const RejectionsView = () => {
  const [activeTab, setActiveTab] = useState("participants");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const { showAlert } = useDialog();

  const [processingState, setProcessingState] = useState({
    id: null,
    action: null,
  });

  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    userId: null,
    type: null,
    userName: "",
  });

  const [participants, setParticipants] = useState([]);
  const [volunteers, setVolunteers] = useState([]);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Adjust this endpoint to match your actual backend route for rejected users
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/rejected-users`,
        { credentials: "include" },
      );

      if (!res.ok) {
        const errorMessage = await extractErrorMessage(
          res,
          "Failed to fetch rejected data.",
        );
        throw new Error(errorMessage);
      }

      const rejectedData = await res.json();
      setParticipants(rejectedData.participants || []);
      setVolunteers(rejectedData.volunteers || []);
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
    fetchData();
  }, [fetchData]);

  const handleDeleteClick = (userId, type, userName) => {
    setDeleteModal({
      isOpen: true,
      userId,
      type,
      userName,
    });
  };

  const closeDeleteModal = () => {
    setDeleteModal({ isOpen: false, userId: null, type: null, userName: "" });
  };

  const confirmDelete = async () => {
    const { userId, type } = deleteModal;
    setProcessingState({ id: userId, action: "delete" });

    try {
      // Adjust these endpoints to match your actual backend deletion routes
      const endpoint =
        type === "participant"
          ? `/admin/delete/participant/${userId}`
          : `/admin/delete/volunteer/${userId}`;

      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}${endpoint}`,
        { method: "DELETE", credentials: "include" },
      );

      if (!res.ok) {
        const errorMessage = await extractErrorMessage(res, "Deletion failed.");
        throw new Error(errorMessage);
      }

      // Remove from UI state after successful deletion
      if (type === "participant") {
        setParticipants((prev) => prev.filter((p) => p.user_id !== userId));
      } else {
        setVolunteers((prev) => prev.filter((v) => v.user_id !== userId));
      }

      closeDeleteModal();
    } catch (err) {
      console.error(err);
      await showAlert(
        err.message === "Failed to fetch"
          ? "Network error: Check your connection."
          : err.message,
        {
          title: "Deletion failed",
          type: "error",
        },
      );
    } finally {
      setProcessingState({ id: null, action: null });
    }
  };

  // -------------------------
  // Search Filtering Logic
  // -------------------------
  const searchLower = searchTerm.toLowerCase();

  const filteredParticipants = participants.filter((p) => {
    return (
      (p.name && p.name.toLowerCase().includes(searchLower)) ||
      (p.email && p.email.toLowerCase().includes(searchLower)) ||
      (p.pranth && p.pranth.toLowerCase().includes(searchLower))
    );
  });

  const filteredVolunteers = volunteers.filter((v) => {
    return (
      (v.name && v.name.toLowerCase().includes(searchLower)) ||
      (v.email && v.email.toLowerCase().includes(searchLower)) ||
      (v.vibhag && v.vibhag.toLowerCase().includes(searchLower)) ||
      (v.bhag && v.bhag.toLowerCase().includes(searchLower))
    );
  });

  if (isLoading) return <ApprovalSkeleton />;

  if (error) {
    return (
      <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center gap-3">
        <AlertCircle size={20} />
        <p className="font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn pb-10 font-sans relative">
      {/* Header and Search Container */}
      <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Rejected Applications
          </h2>
          <p className="text-slate-500 mt-1">
            Review and permanently delete rejected user data.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-80">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <input
            type="text"
            placeholder="Search name, email, region..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-colors shadow-sm"
          />
        </div>
      </div>

      <div className="flex gap-4 border-b border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab("participants")}
          className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "participants"
              ? "border-red-600 text-red-600"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <User size={16} />
          Participants
          <span className="bg-slate-100 text-slate-600 py-0.5 px-2 rounded-full text-xs ml-1">
            {filteredParticipants.length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab("volunteers")}
          className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "volunteers"
              ? "border-red-600 text-red-600"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <Shield size={16} />
          Volunteers
          <span className="bg-slate-100 text-slate-600 py-0.5 px-2 rounded-full text-xs ml-1">
            {filteredVolunteers.length}
          </span>
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {/* ========================= */}
        {/* PARTICIPANTS VIEW */}
        {/* ========================= */}
        {activeTab === "participants" && (
          <div className="divide-y divide-slate-100">
            {filteredParticipants.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                {searchTerm
                  ? `No rejected participants found matching "${searchTerm}"`
                  : "No rejected participants."}
              </div>
            ) : (
              filteredParticipants.map((p) => (
                <div
                  key={p.user_id}
                  className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-4 w-full sm:w-auto">
                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center shrink-0 overflow-hidden border border-slate-200">
                      {p.photo_path ? (
                        <img
                          src={getFileUrl(p.photo_path)}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User size={24} className="text-slate-400" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-slate-900">{p.name}</h4>
                      <p className="text-sm text-slate-500">
                        {p.email || "No Email"}
                        {p.pranth && (
                          <span className="ml-2 text-slate-400">
                            | Pranth: {p.pranth}
                          </span>
                        )}
                      </p>
                      {/* Optional: Show Rejection Reason if your API returns it */}
                      {p.rejection_reason && (
                        <p className="text-xs text-red-600 mt-1 bg-red-50 inline-block px-2 py-1 rounded border border-red-100">
                          Reason: {p.rejection_reason}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      handleDeleteClick(p.user_id, "participant", p.name)
                    }
                    disabled={processingState.id === p.user_id}
                    className="w-full sm:w-auto bg-red-50 hover:bg-red-100 text-red-700 font-medium px-4 py-2.5 sm:py-2 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {processingState.id === p.user_id &&
                    processingState.action === "delete" ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Trash2 size={16} />
                    )}
                    Delete Data
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* ========================= */}
        {/* VOLUNTEERS VIEW */}
        {/* ========================= */}
        {activeTab === "volunteers" && (
          <div className="divide-y divide-slate-100">
            {filteredVolunteers.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                {searchTerm
                  ? `No rejected volunteers found matching "${searchTerm}"`
                  : "No rejected volunteers."}
              </div>
            ) : (
              filteredVolunteers.map((v) => (
                <div
                  key={v.user_id}
                  className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-4 w-full sm:w-auto">
                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center shrink-0 overflow-hidden border border-slate-200">
                      {v.photo_path ? (
                        <img
                          src={getFileUrl(v.photo_path)}
                          alt={v.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Shield size={24} className="text-slate-400" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-slate-900">{v.name}</h4>
                      <p className="text-sm text-slate-500">
                        {v.email || "No Email"}
                        {(v.bhag || v.vibhag) && (
                          <span className="ml-2 text-slate-400">
                            | {v.vibhag ? `${v.vibhag}` : ""} |
                            {v.bhag ? ` ${v.bhag}` : ""}
                          </span>
                        )}
                      </p>
                      {v.rejection_reason && (
                        <p className="text-xs text-red-600 mt-1 bg-red-50 inline-block px-2 py-1 rounded border border-red-100">
                          Reason: {v.rejection_reason}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      handleDeleteClick(v.user_id, "volunteer", v.name)
                    }
                    disabled={processingState.id === v.user_id}
                    className="w-full sm:w-auto bg-red-50 hover:bg-red-100 text-red-700 font-medium px-4 py-2.5 sm:py-2 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {processingState.id === v.user_id &&
                    processingState.action === "delete" ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Trash2 size={16} />
                    )}
                    Delete Data
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* ========================================= */}
      {/* DELETION CONFIRMATION MODAL */}
      {/* ========================================= */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-slideUp">
            <div className="bg-red-50 px-6 py-4 border-b border-red-100 flex items-center justify-between">
              <h3 className="font-bold text-red-800 flex items-center gap-2 text-lg">
                <AlertCircle size={20} className="text-red-600" /> Confirm
                Deletion
              </h3>
              <button
                onClick={closeDeleteModal}
                disabled={processingState.action === "delete"}
                className="text-red-400 hover:text-red-700 transition-colors p-1 rounded-md hover:bg-red-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              <p className="text-slate-700 mb-4 leading-relaxed">
                Are you sure you want to permanently delete{" "}
                <span className="font-bold text-slate-900">
                  {deleteModal.userName}
                </span>
                ?
              </p>
              <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg flex items-start gap-3 text-sm">
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <p>
                  This action <strong>cannot be undone</strong>. All data
                  associated with this application will be permanently removed
                  from the system.
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
              <button
                onClick={closeDeleteModal}
                disabled={processingState.action === "delete"}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={processingState.action === "delete"}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-5 py-2.5 sm:py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                {processingState.action === "delete" ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} /> Confirm Delete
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

export default RejectionsView;
