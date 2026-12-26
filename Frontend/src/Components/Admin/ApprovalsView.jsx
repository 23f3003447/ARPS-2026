import React, { useState, useEffect, useCallback } from "react";
import {
  Check,
  X,
  User,
  Shield,
  AlertCircle,
  Loader2,
  MessageSquare,
  Search,
} from "lucide-react";
import ApprovalSkeleton from "./ApprovalSkeleton";
import { getFileUrl } from "../../utils/fileUrls";
import { useDialog } from "../../context/DialogContext";

const TEAMS = [
  { id: "Visa", name: "Visa" },
  { id: "Travel", name: "Travel" },
  { id: "Accommodation", name: "Accommodation" },
];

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

const ApprovalView = () => {
  const [activeTab, setActiveTab] = useState("participants");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const { showAlert, confirmAction } = useDialog();

  // New Search State
  const [searchTerm, setSearchTerm] = useState("");

  const [processingState, setProcessingState] = useState({
    id: null,
    action: null,
  });

  const [rejectModal, setRejectModal] = useState({
    isOpen: false,
    userId: null,
    type: null,
    reason: "",
  });

  const [participants, setParticipants] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [teamSelections, setTeamSelections] = useState({});

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/pending-approvals`,
        { credentials: "include" },
      );

      if (!res.ok) {
        const errorMessage = await extractErrorMessage(
          res,
          "Failed to fetch approval data.",
        );
        throw new Error(errorMessage);
      }

      const approvalsData = await res.json();
      setParticipants(approvalsData.participants || []);
      setVolunteers(approvalsData.volunteers || []);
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

  const handleTeamChange = (userId, teamId) => {
    setTeamSelections((prev) => ({
      ...prev,
      [userId]: teamId,
    }));
  };

  const handleApproveParticipant = async (userId) => {
    const confirmed = await confirmAction(
      "Are you sure you want to approve this participant?",
      {
        title: "Approve participant",
        type: "info",
        confirmText: "Approve",
      },
    );

    if (!confirmed) return;
    setProcessingState({ id: userId, action: "approve" });
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/approve/participant/${userId}`,
        { method: "POST", credentials: "include" },
      );

      if (!res.ok) {
        const errorMessage = await extractErrorMessage(res, "Approval failed.");
        throw new Error(errorMessage);
      }

      setParticipants((prev) => prev.filter((p) => p.user_id !== userId));
    } catch (err) {
      console.error(err);
      await showAlert(
        err.message === "Failed to fetch"
          ? "Network error: Check your connection."
          : err.message,
        {
          title: "Operation failed",
          type: "error",
        },
      );
    } finally {
      setProcessingState({ id: null, action: null });
    }
  };

  const handleApproveVolunteer = async (userId) => {
    const selectedTeamId = teamSelections[userId];
    if (!selectedTeamId) return;
    const confirmed = await confirmAction(
      `Approve this volunteer and assign them to the ${selectedTeamId} team?`,
      {
        title: "Approve volunteer",
        type: "info",
        confirmText: "Approve",
      },
    );

    if (!confirmed) return;

    setProcessingState({ id: userId, action: "approve" });
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/approve/volunteer/${userId}`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ team_name: selectedTeamId }),
        },
      );

      if (!res.ok) {
        const errorMessage = await extractErrorMessage(res, "Approval failed.");
        throw new Error(errorMessage);
      }

      setVolunteers((prev) => prev.filter((v) => v.user_id !== userId));
      setTeamSelections((prev) => {
        const newState = { ...prev };
        delete newState[userId];
        return newState;
      });
    } catch (err) {
      await showAlert(
        err.message === "Failed to fetch"
          ? "Network error: Check your connection."
          : err.message,
        {
          title: "Operation failed",
          type: "error",
        },
      );
    } finally {
      setProcessingState({ id: null, action: null });
    }
  };

  const handleRejectClick = (userId, type) => {
    setRejectModal({
      isOpen: true,
      userId,
      type,
      reason: "",
    });
  };

  const closeRejectModal = () => {
    setRejectModal({ isOpen: false, userId: null, type: null, reason: "" });
  };

  const submitReject = async () => {
    const { userId, type, reason } = rejectModal;

    if (!reason.trim()) return;

    setProcessingState({ id: userId, action: "reject" });
    try {
      const encodedReason = encodeURIComponent(reason.trim());
      const endpoint =
        type === "participant"
          ? `/admin/reject/participant/${userId}?reason=${encodedReason}`
          : `/admin/reject/volunteer/${userId}?reason=${encodedReason}`;

      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}${endpoint}`,
        { method: "POST", credentials: "include" },
      );

      if (!res.ok) {
        const errorMessage = await extractErrorMessage(
          res,
          "Rejection failed.",
        );
        throw new Error(errorMessage);
      }

      if (type === "participant") {
        setParticipants((prev) => prev.filter((p) => p.user_id !== userId));
      } else {
        setVolunteers((prev) => prev.filter((v) => v.user_id !== userId));
      }

      closeRejectModal();
    } catch (err) {
      console.error(err);
      await showAlert(
        err.message === "Failed to fetch"
          ? "Network error: Check your connection."
          : err.message,
        {
          title: "Operation failed",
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
      (p.pranth && p.pranth.toLowerCase().includes(searchLower)) ||
      (p.current_responsibility &&
        p.current_responsibility.toLowerCase().includes(searchLower))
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
            Pending Approvals
          </h2>
          <p className="text-slate-500 mt-1">
            Review and assign roles to pending applications.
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
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors shadow-sm"
          />
        </div>
      </div>

      <div className="flex gap-4 border-b border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab("participants")}
          className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "participants"
              ? "border-blue-600 text-blue-600"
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
              ? "border-blue-600 text-blue-600"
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
                  ? `No participants found matching "${searchTerm}"`
                  : "No pending participants."}
              </div>
            ) : (
              filteredParticipants.map((p) => (
                <div
                  key={p.user_id}
                  className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center shrink-0 overflow-hidden">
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
                    <div>
                      <h4 className="font-semibold text-slate-900">{p.name}</h4>
                      <p className="text-sm text-slate-500">
                        {p.email || "No Email"}
                        {p.pranth && (
                          <span className="ml-2 text-slate-400">
                            | Pranth: {p.pranth}
                          </span>
                        )}
                        <span className="ml-2 text-slate-400">
                          | Current Responsibility:{" "}
                          {p.current_responsibility || "N/A"}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 w-full sm:w-auto mt-2 sm:mt-0">
                    <button
                      onClick={() => handleApproveParticipant(p.user_id)}
                      disabled={processingState.id === p.user_id}
                      className="flex-1 sm:flex-none bg-green-50 hover:bg-green-100 text-green-700 font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {processingState.id === p.user_id &&
                      processingState.action === "approve" ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Check size={16} />
                      )}
                      Approve
                    </button>
                    <button
                      onClick={() =>
                        handleRejectClick(p.user_id, "participant")
                      }
                      disabled={processingState.id === p.user_id}
                      className="flex-1 sm:flex-none bg-red-50 hover:bg-red-100 text-red-700 font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {processingState.id === p.user_id &&
                      processingState.action === "reject" ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <X size={16} />
                      )}
                      Reject
                    </button>
                  </div>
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
                  ? `No volunteers found matching "${searchTerm}"`
                  : "No pending volunteers."}
              </div>
            ) : (
              filteredVolunteers.map((v) => (
                <div
                  key={v.user_id}
                  className="p-4 sm:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center shrink-0 overflow-hidden">
                      {v.photo_path ? (
                        <img
                          src={`${import.meta.env.VITE_BACKEND_URL}/${v.photo_path}`}
                          alt={v.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Shield size={24} className="text-slate-400" />
                      )}
                    </div>
                    <div>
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
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto items-stretch sm:items-center mt-2 lg:mt-0">
                    <select
                      value={teamSelections[v.user_id] || ""}
                      onChange={(e) =>
                        handleTeamChange(v.user_id, e.target.value)
                      }
                      className="bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5 outline-none min-w-40"
                    >
                      <option value="" disabled>
                        Select a team...
                      </option>
                      {TEAMS.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.name}
                        </option>
                      ))}
                    </select>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApproveVolunteer(v.user_id)}
                        disabled={
                          !teamSelections[v.user_id] ||
                          processingState.id === v.user_id
                        }
                        className="flex-1 sm:flex-none bg-green-50 hover:bg-green-100 text-green-700 font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {processingState.id === v.user_id &&
                        processingState.action === "approve" ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Check size={16} />
                        )}
                        Approve
                      </button>
                      <button
                        onClick={() =>
                          handleRejectClick(v.user_id, "volunteer")
                        }
                        disabled={processingState.id === v.user_id}
                        className="flex-1 sm:flex-none bg-red-50 hover:bg-red-100 text-red-700 font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                      >
                        {processingState.id === v.user_id &&
                        processingState.action === "reject" ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <X size={16} />
                        )}
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* ========================================= */}
      {/* REJECTION MODAL */}
      {/* ========================================= */}
      {rejectModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-slideUp">
            <div className="bg-red-50 px-6 py-4 border-b border-red-100 flex items-center justify-between">
              <h3 className="font-bold text-red-800 flex items-center gap-2 text-lg">
                <AlertCircle size={20} className="text-red-600" /> Confirm
                Rejection
              </h3>
              <button
                onClick={closeRejectModal}
                className="text-red-400 hover:text-red-700 transition-colors p-1 rounded-md hover:bg-red-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              <p className="text-sm text-slate-600 mb-4">
                Please provide a reason for rejecting this application. This
                will be recorded and sent to the user.
              </p>

              <div className="relative">
                <MessageSquare
                  size={16}
                  className="absolute top-3 left-3 text-slate-400"
                />
                <textarea
                  value={rejectModal.reason}
                  onChange={(e) =>
                    setRejectModal((prev) => ({
                      ...prev,
                      reason: e.target.value,
                    }))
                  }
                  placeholder="Type your rejection reason here..."
                  className="w-full text-sm rounded-xl border border-slate-300 pl-10 pr-4 py-3 outline-none focus:border-red-400 focus:ring-4 focus:ring-red-50 transition-all resize-none bg-slate-50 focus:bg-white"
                  rows="4"
                  autoFocus
                ></textarea>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                onClick={closeRejectModal}
                disabled={processingState.action === "reject"}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={submitReject}
                disabled={
                  !rejectModal.reason.trim() ||
                  processingState.action === "reject"
                }
                className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                {processingState.action === "reject" ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Processing...
                  </>
                ) : (
                  <>
                    <X size={16} /> Confirm Rejection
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

export default ApprovalView;
