import { useState, useEffect, useCallback } from "react";

import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
  Plus,
  Send,
  X,
  RefreshCw,
  Upload,
  Image,
  FileText,
  History,
  Loader2,
  Eye,
  Download,
} from "lucide-react";

import { getFileUrl, getDownloadUrl } from "../../utils/fileUrls";
import { useDialog } from "../../context/DialogContext";

const API_URL = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/+$/, "");

// ==========================================
// FORMAT DATE
// ==========================================

const formatDate = (date) => {
  return date ? new Date(date).toLocaleString() : "";
};

// ==========================================
// ISSUE STATUS STYLES
// ==========================================

const statusStyles = {
  Open: {
    className: "bg-red-50 text-red-700 border-red-200",
    icon: AlertCircle,
  },

  "Under Review": {
    className: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Clock,
  },

  Resolved: {
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
};

// ==========================================
// STATUS BADGE
// ==========================================

const StatusBadge = ({ status }) => {
  const style = statusStyles[status] || statusStyles.Open;

  const Icon = style.icon;

  return (
    <span
      className={`inline-flex self-start shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${style.className}`}
    >
      <Icon size={12} />

      {status}
    </span>
  );
};

// ==========================================
// DOCUMENT REUPLOAD FIELD
// ==========================================

const DocumentUploadField = ({
  name,
  title,
  accept,
  description,
  icon: Icon,
  disabled,
}) => {
  return (
    <div className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
      <label className="block">
        <div className="flex items-center gap-2 mb-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Icon size={17} />
          </span>

          <span className="text-sm font-semibold text-slate-700">{title}</span>
        </div>

        <input
          type="file"
          name={name}
          accept={accept}
          disabled={disabled}
          className="block w-full min-w-0 max-w-full text-xs sm:text-sm text-slate-600
          file:mr-2
          file:rounded-lg
          file:border-0
          file:bg-blue-50
          file:px-2 sm:file:px-3
          file:py-2.5
          file:text-xs
          file:font-semibold
          file:text-blue-700
          hover:file:bg-blue-100
          file:cursor-pointer
          disabled:opacity-50"
        />
      </label>

      <p className="mt-2 text-[11px] text-slate-400">{description}</p>
    </div>
  );
};

const IssueSubmissionCard = ({ document }) => {
  const isPhoto = document.document_type === "photo";

  const Icon = isPhoto ? Image : FileText;

  return (
    <div className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:p-4 space-y-3">
      {/* Document Information */}

      <div className="flex items-start gap-2.5">
        <div className="w-10 h-10 shrink-0 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
          <Icon size={20} />
        </div>

        <div className="min-w-0 flex-1">
          <h5 className="text-sm font-bold text-slate-800">
            {isPhoto ? "Corrected Photograph" : "Corrected Passport"}
          </h5>

          <p className="text-[11px] text-slate-500 mt-1">
            Submission #{document.id}
          </p>

          <p className="text-[11px] text-slate-500 mt-1">
            {formatDate(document.uploaded_at)}
          </p>
        </div>
      </div>

      {/* Photograph Preview */}

      {isPhoto && (
        <div className="flex items-center justify-center rounded-lg border border-slate-100 bg-slate-50 p-2">
          <img
            src={getFileUrl(document.file_path)}
            alt="Reuploaded photograph"
            loading="lazy"
            className="max-w-full h-32 sm:h-40 object-contain rounded-md"
          />
        </div>
      )}

      {/* Document Actions */}

      <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2 w-full min-w-0">
        <a
          href={getFileUrl(document.file_path)}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 px-3 py-2.5 text-xs font-semibold"
        >
          <Eye size={15} />
          View
        </a>

        <a
          href={getDownloadUrl(document.file_path)}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-2.5 text-xs font-semibold"
        >
          <Download size={15} />
          Download
        </a>
      </div>
    </div>
  );
};
// ==========================================
// MAIN VISA ISSUES COMPONENT
// ==========================================

const VisaIssuesPanel = ({
  scope = "participant",
  application = null,
  canRaise = false,
  onChanged,
}) => {
  const [issues, setIssues] = useState([]);
  const [expanded, setExpanded] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const { showAlert, confirmAction } = useDialog();

  // ==========================================
  // FETCH ISSUES
  // ==========================================

  const fetchIssues = useCallback(async () => {
    try {
      const response = await fetch(
        `${API_URL}/visa-issues/list?scope=${scope}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        },
      );

      if (!response.ok) {
        throw new Error("Unable to load visa issues.");
      }

      const data = await response.json();

      setIssues(Array.isArray(data) ? data : []);
      setLoadError("");
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [scope]);

  // ==========================================
  // AUTO REFRESH
  // ==========================================

  useEffect(() => {
    // Application-level panels only fetch once opened.
    // Main history panels fetch immediately.

    if (application && !expanded) {
      return;
    }

    fetchIssues();

    const refresh = () => {
      fetchIssues();
    };

    window.addEventListener("visa-issues-changed", refresh);

    window.addEventListener("focus", refresh);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    }, 30000);

    return () => {
      window.removeEventListener("visa-issues-changed", refresh);

      window.removeEventListener("focus", refresh);

      if (interval) {
        clearInterval(interval);
      }
    };
  }, [fetchIssues, scope, expanded, application?.id, application?.type]);

  // ==========================================
  // FILTER APPLICATION ISSUES
  // ==========================================

  const visibleIssues = application
    ? issues.filter(
        (issue) =>
          issue.application_type === application.type &&
          Number(issue.application_id) === Number(application.id),
      )
    : issues;

  const openCount = visibleIssues.filter(
    (issue) => issue.status === "Open",
  ).length;

  const underReviewCount = visibleIssues.filter(
    (issue) => issue.status === "Under Review",
  ).length;

  const resolvedCount = visibleIssues.filter(
    (issue) => issue.status === "Resolved",
  ).length;

  const unresolvedCount = openCount + underReviewCount;

  // ==========================================
  // COMMON API REQUEST HANDLER
  // ==========================================

  const performAction = async (url, method, body = null, isJson = false) => {
    setBusy(true);
    setActionError("");
    setSuccessMessage("");

    try {
      const response = await fetch(`${API_URL}${url}`, {
        method,
        credentials: "include",

        ...(isJson && {
          headers: {
            "Content-Type": "application/json",
          },
        }),

        ...(body && {
          body,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Operation failed. Please try again.",
        );
      }

      await fetchIssues();

      window.dispatchEvent(new Event("visa-issues-changed"));

      await showAlert(data.message || "Operation completed successfully.", {
        title: "Operation successful",
        type: "success",
        confirmText: "Done",
      });

      return true;
    } catch (err) {
      await showAlert(err.message, {
        title: "Operation failed",
        type: "error",
      });

      return false;
    } finally {
      setBusy(false);
    }
  };

  // ==========================================
  // RAISE ISSUE
  // ==========================================

  const handleRaiseIssue = async (e) => {
    e.preventDefault();

    if (!application || busy) {
      return;
    }

    if (subject.trim().length < 3 || message.trim().length < 5) {
      setActionError("Please enter a valid subject and issue description.");

      return;
    }

    const success = await performAction(
      "/visa-issues/raise",

      "POST",

      JSON.stringify({
        application_type: application.type,

        application_id: application.id,

        subject: subject.trim(),

        message: message.trim(),
      }),

      true,
    );

    if (success) {
      setSubject("");
      setMessage("");
      setShowForm(false);
    }
  };

  // ==========================================
  // RESOLVE ISSUE
  // ==========================================

  const handleResolve = async (issueId) => {
    if (busy) return;

    const confirmed = await confirmAction(
      "Are you sure you want to mark this issue as resolved?",
      {
        title: "Resolve visa issue",
        type: "info",
        confirmText: "Mark as resolved",
      },
    );

    if (!confirmed) return;

    await performAction(`/visa-issues/${issueId}/resolve`, "PATCH");
  };

  // ==========================================
  // REUPLOAD DOCUMENTS
  // ==========================================

  const handleReupload = async (e, issueId) => {
    e.preventDefault();

    if (busy) {
      return;
    }

    const form = e.currentTarget;

    const photo = form.elements.photo.files[0];

    const passport = form.elements.passport.files[0];

    if (!photo && !passport) {
      setActionError("Please select at least one document to upload.");

      return;
    }

    const formData = new FormData();

    if (photo) {
      formData.append("photo", photo);
    }

    if (passport) {
      formData.append("passport", passport);
    }

    const success = await performAction(
      `/visa-issues/${issueId}/reupload`,
      "POST",
      formData,
    );

    if (success) {
      form.reset();
    }
  };

  // ==========================================
  // OPEN RAISE ISSUE FORM
  // ==========================================

  const openRaiseForm = () => {
    setExpanded(true);
    setShowForm(true);
    setActionError("");
    setSuccessMessage("");
  };

  // ==========================================
  // CLOSE RAISE ISSUE FORM
  // ==========================================

  const closeRaiseForm = () => {
    setShowForm(false);
    setSubject("");
    setMessage("");
    setActionError("");
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section className="w-full min-w-0 max-w-full my-2 rounded-xl border border-slate-200 bg-white">
      {/* ========================================== */}
      {/* HEADER */}
      {/* ========================================== */}

      <div className="w-full min-w-0 p-3 sm:p-4">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 min-w-0">
          {/* Title and Status Counts */}

          <div className="flex items-start gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 sm:w-10 sm:h-10 shrink-0 flex items-center justify-center rounded-xl ${
                unresolvedCount > 0
                  ? "bg-red-50 text-red-600"
                  : "bg-blue-50 text-blue-600"
              }`}
            >
              <Bell size={19} />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm sm:text-base font-bold text-slate-800">
                {application ? "Application Issues" : "Visa Issues"}
              </h3>

              {(!application || expanded) && !loading && !loadError && (
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-50 text-red-700 px-2 py-1 text-[10px] sm:text-xs font-semibold">
                    {openCount} Open
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-700 px-2 py-1 text-[10px] sm:text-xs font-semibold">
                    {underReviewCount} Under Review
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2 py-1 text-[10px] sm:text-xs font-semibold">
                    {resolvedCount} Resolved
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}

          <div className="flex flex-col min-[400px]:flex-row min-[400px]:flex-wrap items-stretch gap-2 w-full xl:w-auto min-w-0">
            {scope === "team" && canRaise && application && (
              <button
                type="button"
                disabled={busy}
                onClick={openRaiseForm}
                className="inline-flex items-center justify-center gap-1.5 w-full min-[400px]:flex-1 xl:flex-none xl:w-auto rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm px-3 sm:px-4 py-2.5 transition-colors disabled:opacity-50"
              >
                <Plus size={15} className="shrink-0" />
                Raise Issue
              </button>
            )}

            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="inline-flex items-center justify-center gap-1.5 w-full min-[400px]:flex-1 xl:flex-none xl:w-auto rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs sm:text-sm px-3 sm:px-4 py-2.5 transition-colors"
            >
              <History size={14} className="shrink-0" />

              {expanded ? "Hide History" : "View History"}

              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
        </div>

        {/* ========================================== */}
        {/* PARTICIPANT NOTIFICATION */}
        {/* ========================================== */}

        {!application && scope === "participant" && unresolvedCount > 0 && (
          <div
            className={`mt-3 flex items-start gap-2.5 rounded-xl border p-3 sm:p-4 ${
              openCount > 0
                ? "bg-red-50 border-red-100"
                : "bg-amber-50 border-amber-100"
            }`}
          >
            <AlertCircle
              size={19}
              className={`shrink-0 mt-0.5 ${
                openCount > 0 ? "text-red-600" : "text-amber-600"
              }`}
            />

            <div className="min-w-0">
              <h4
                className={`font-bold text-sm ${
                  openCount > 0 ? "text-red-800" : "text-amber-800"
                }`}
              >
                {openCount > 0 ? "Action Required" : "Documents Under Review"}
              </h4>

              <p
                className={`mt-1 text-xs sm:text-sm leading-relaxed ${
                  openCount > 0 ? "text-red-700" : "text-amber-700"
                }`}
              >
                {openCount > 0
                  ? "The Visa Team has raised an issue with a visa application. Open the issue history to view the required corrections."
                  : "Your corrected documents are awaiting verification by the Visa Team."}
              </p>
            </div>
          </div>
        )}

        {/* All Issues Resolved */}

        {!application &&
          scope === "participant" &&
          unresolvedCount === 0 &&
          resolvedCount > 0 && (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50 p-3 sm:p-4">
              <CheckCircle2
                size={19}
                className="shrink-0 text-emerald-600 mt-0.5"
              />

              <div>
                <h4 className="text-sm font-bold text-emerald-800">
                  All Visa Issues Resolved
                </h4>

                <p className="mt-1 text-xs sm:text-sm text-emerald-700">
                  The Visa Team has resolved all your reported issues.
                </p>
              </div>
            </div>
          )}
      </div>

      {/* ========================================== */}
      {/* ERROR MESSAGE */}
      {/* ========================================== */}

      {(loadError || actionError) && (
        <div
          role="alert"
          className="mx-3 sm:mx-4 mb-3 rounded-lg border border-red-100 bg-red-50 p-3 flex items-start gap-2"
        >
          <AlertCircle size={16} className="text-red-600 shrink-0 mt-0.5" />

          <p className="min-w-0 text-xs sm:text-sm text-red-700 break-words">
            {actionError || loadError}
          </p>
        </div>
      )}

      {/* ========================================== */}
      {/* SUCCESS MESSAGE */}
      {/* ========================================== */}

      {successMessage && (
        <div
          role="status"
          className="mx-3 sm:mx-4 mb-3 rounded-lg border border-emerald-100 bg-emerald-50 p-3 flex items-start gap-2"
        >
          <CheckCircle2
            size={16}
            className="text-emerald-600 shrink-0 mt-0.5"
          />

          <p className="min-w-0 flex-1 text-xs sm:text-sm text-emerald-700 break-words">
            {successMessage}
          </p>

          <button
            type="button"
            title="Dismiss message"
            onClick={() => setSuccessMessage("")}
            className="shrink-0 text-emerald-600"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* ========================================== */}
      {/* EXPANDED ISSUE SECTION */}
      {/* ========================================== */}

      {expanded && (
        <div className="w-full min-w-0 space-y-4 border-t border-slate-100 p-3 sm:p-4">
          {/* ========================================== */}
          {/* RAISE ISSUE FORM */}
          {/* ========================================== */}

          {showForm && scope === "team" && canRaise && application && (
            <form
              onSubmit={handleRaiseIssue}
              className="w-full min-w-0 rounded-xl border border-red-200 bg-red-50/50 p-3 sm:p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-bold text-slate-800 text-sm sm:text-base">
                    Raise New Issue
                  </h4>

                  <p className="mt-1 text-xs sm:text-sm text-slate-500 break-words">
                    Applicant: {application?.name}
                  </p>
                </div>

                <button
                  type="button"
                  title="Close form"
                  onClick={closeRaiseForm}
                  className="shrink-0 p-1.5 rounded-md hover:bg-red-100 text-slate-500"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Subject */}

              <label className="block text-sm font-semibold text-slate-700">
                Email Subject
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={150}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Eg. Passport copy is unclear"
                  className="mt-1.5 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-red-300 focus:ring-2 focus:ring-red-100"
                />
              </label>

              {/* Description */}

              <label className="block text-sm font-semibold text-slate-700">
                Issue Description
                <textarea
                  required
                  rows={5}
                  minLength={5}
                  maxLength={5000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe the issue and the corrections required..."
                  className="mt-1.5 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-normal resize-y outline-none focus:border-red-300 focus:ring-2 focus:ring-red-100"
                />
              </label>

              <p className="text-xs text-slate-500 leading-relaxed">
                The participant will receive this description by email and as a
                notification on the dashboard.
              </p>

              {/* Form Action Buttons */}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={closeRaiseForm}
                  className="w-full sm:w-auto rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-5 py-2.5 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={15} />
                  )}

                  {busy ? "Submitting..." : "Raise Issue & Send Email"}
                </button>
              </div>
            </form>
          )}

          {/* ========================================== */}
          {/* HISTORY HEADER */}
          {/* ========================================== */}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History size={16} className="text-slate-500" />

              <h4 className="text-sm font-bold text-slate-700">
                Issue History ({visibleIssues.length})
              </h4>
            </div>

            <button
              type="button"
              onClick={() => {
                fetchIssues();
                onChanged?.();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              <RefreshCw size={13} />
              Refresh
            </button>
          </div>

          {/* ========================================== */}
          {/* HISTORY LOADING STATE */}
          {/* ========================================== */}

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-slate-500">
              <Loader2 size={25} className="animate-spin text-blue-500" />

              <p className="text-sm">Loading visa issues...</p>
            </div>
          ) : loadError ? (
            <p className="text-sm text-red-600 py-4">
              Unable to load issue history.
            </p>
          ) : visibleIssues.length === 0 ? (
            /* EMPTY STATE */

            <div className="border border-dashed border-slate-200 bg-slate-50 rounded-xl p-5 sm:p-8 text-center">
              <div className="w-11 h-11 mx-auto bg-white rounded-full flex items-center justify-center text-slate-400 mb-3">
                <History size={21} />
              </div>

              <p className="text-sm font-bold text-slate-700">
                No Issues Found
              </p>

              <p className="text-xs text-slate-500 mt-1">
                No visa issues have been recorded yet.
              </p>
            </div>
          ) : (
            /* ========================================== */
            /* ISSUE HISTORY CARDS */
            /* ========================================== */

            <div className="w-full min-w-0 space-y-3">
              {visibleIssues.map((issue) => (
                <article
                  key={issue.id}
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:p-4 space-y-4"
                >
                  {/* Issue Heading */}

                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold text-slate-400 mb-1">
                        ISSUE #{issue.id}
                      </p>

                      <h4 className="text-sm sm:text-base font-bold text-slate-800 [overflow-wrap:anywhere]">
                        {issue.subject}
                      </h4>

                      <p className="mt-1 text-xs text-slate-500 [overflow-wrap:anywhere]">
                        {issue.applicant_name}
                      </p>

                      <span className="inline-block mt-1.5 text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">
                        {issue.application_type === "accompanying"
                          ? "Accompanying Person"
                          : "Participant"}
                      </span>
                    </div>

                    <StatusBadge status={issue.status} />
                  </div>

                  {/* Issue Description */}

                  <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700 whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed">
                    {issue.message}
                  </div>

                  {/* Issue Metadata */}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 text-xs text-slate-500">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-600">Raised By</p>

                      <p className="mt-1 break-words">
                        {issue.raised_by || "Visa Team"}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="font-semibold text-slate-600">Raised On</p>

                      <p className="mt-1">{formatDate(issue.created_at)}</p>
                    </div>
                  </div>
                  {/* ========================================== */}
                  {/* SEPARATE ISSUE DOCUMENT SUBMISSIONS */}
                  {/* ========================================== */}

                  {issue.documents?.length > 0 && (
                    <div className="w-full min-w-0 rounded-xl border border-blue-100 bg-blue-50/50 p-3 sm:p-4 space-y-3">
                      {/* Section Header */}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Upload
                            size={17}
                            className="text-blue-600 shrink-0"
                          />

                          <h5 className="text-sm font-bold text-slate-800">
                            Submitted Documents
                          </h5>
                        </div>

                        <span className="text-xs font-semibold bg-blue-100 text-blue-700 rounded-full px-2.5 py-1">
                          {issue.documents.length}{" "}
                          {issue.documents.length === 1 ? "File" : "Files"}
                        </span>
                      </div>

                      {/* Separate Document Cards */}

                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 w-full min-w-0">
                        {issue.documents.map((document) => (
                          <IssueSubmissionCard
                            key={document.id}
                            document={document}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  {/* ========================================== */}
                  {/* RESOLVED INFORMATION */}
                  {/* ========================================== */}

                  {issue.status === "Resolved" && (
                    <div className="flex items-start gap-2.5 rounded-lg border border-emerald-100 bg-emerald-50 p-3">
                      <CheckCircle2
                        size={19}
                        className="shrink-0 text-emerald-600"
                      />

                      <div className="min-w-0">
                        <p className="text-sm font-bold text-emerald-800">
                          Issue Resolved
                        </p>

                        <p className="text-xs mt-1 text-emerald-700 break-words">
                          Resolved by: {issue.resolved_by}
                        </p>

                        <p className="text-xs mt-1 text-emerald-700">
                          {formatDate(issue.resolved_at)}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* ========================================== */}
                  {/* TEAM RESOLVE BUTTON */}
                  {/* ========================================== */}

                  {scope === "team" && issue.can_resolve && (
                    <div className="flex flex-col sm:flex-row sm:justify-end">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleResolve(issue.id)}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                      >
                        <CheckCircle2 size={16} />
                        Mark as Resolved
                      </button>
                    </div>
                  )}

                  {/* ========================================== */}
                  {/* PARTICIPANT REUPLOAD FORM */}
                  {/* ========================================== */}

                  {scope === "participant" && issue.can_upload && (
                    <form
                      onSubmit={(e) => handleReupload(e, issue.id)}
                      className="w-full min-w-0 rounded-xl border border-blue-200 bg-blue-50/60 p-3 sm:p-4 space-y-3"
                    >
                      <div className="flex items-start gap-2">
                        <Upload
                          size={17}
                          className="text-blue-600 shrink-0 mt-0.5"
                        />

                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-blue-900">
                            Reupload Documents
                          </h4>

                          <p className="mt-1 text-xs text-blue-700 leading-relaxed">
                            Upload the corrected photograph, passport, or both.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 w-full min-w-0">
                        <DocumentUploadField
                          name="photo"
                          title="Photograph"
                          accept=".jpg,.jpeg,.png"
                          description="JPG, JPEG or PNG"
                          icon={Image}
                          disabled={busy}
                        />

                        <DocumentUploadField
                          name="passport"
                          title="Passport Document"
                          accept=".pdf,.jpg,.jpeg,.png"
                          description="PDF, JPG, JPEG or PNG"
                          icon={FileText}
                          disabled={busy}
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row sm:justify-end gap-2">
                        <button
                          type="submit"
                          disabled={busy}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-5 py-2.5 disabled:opacity-50"
                        >
                          {busy ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Upload size={16} />
                          )}

                          {busy ? "Uploading..." : "Submit Documents"}
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default VisaIssuesPanel;
