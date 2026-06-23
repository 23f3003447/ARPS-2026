import { useState, useEffect } from "react";
import {
  FileText,
  Video,
  Calendar,
  Save,
  AlertCircle,
  CheckCircle,
  Clock,
  Link2,
  Heading,
  Loader2,
} from "lucide-react";

const UpdatesView = () => {
  const [activeTab, setActiveTab] = useState("announcement");
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  // Consolidated form states
  const [announcementForm, setAnnouncementForm] = useState({
    announcement_title: "",
    announcement_content: "",
  });

  const [meetForm, setMeetForm] = useState({
    google_meet_link: "",
    meet_date: "",
    meet_time: "", // Formatted HTML5 Time string (HH:MM)
  });

  const [agendaForm, setAgendaForm] = useState({
    agenda_title: "",
    agenda_content: "",
  });

  // Helper function to convert 12-hour backend strings (e.g. "04:30 PM IST") to 24-hour time selector format (e.g. "16:30")
  const convertTo24Hour = (timeStr) => {
    if (!timeStr) return "";
    // Clean string from trailing descriptors if present
    const cleanedTime = timeStr.replace(/\s*IST$/i, "").trim();

    // If already in 24h format (HH:MM), return it directly
    if (/^\d{2}:\d{2}$/.test(cleanedTime)) return cleanedTime;

    const match = cleanedTime.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!match) return "";

    let [_, hours, minutes, modifier] = match;
    hours = parseInt(hours, 10);

    if (modifier) {
      if (modifier.toUpperCase() === "PM" && hours < 12) hours += 12;
      if (modifier.toUpperCase() === "AM" && hours === 12) hours = 0;
    }

    return `${hours.toString().padStart(2, "0")}:${minutes}`;
  };

  // Helper function to format 24-hour inputs into beautifully readable strings for the backend template system
  const formatTo12Hour = (timeStr) => {
    if (!timeStr) return "";
    const [hoursStr, minutes] = timeStr.split(":");
    let hours = parseInt(hoursStr, 10);
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12; // code '0' as '12'
    return `${hours.toString().padStart(2, "0")}:${minutes} ${ampm} IST`;
  };

  // Fetch current state variables to prefill form inputs straight from the backend database schema
  const fetchCurrentSystemMetrics = async () => {
    try {
      setIsInitialLoading(true);
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/updates`,
        {
          method: "GET",
          credentials: "include",
        },
      );
      if (response.ok) {
        const data = await response.json();

        setAnnouncementForm({
          announcement_title: data.announcement_title || "",
          announcement_content: data.announcement_content || "",
        });

        setMeetForm({
          google_meet_link: data.google_meet_link || "",
          meet_date: data.meet_date ? data.meet_date.split("T")[0] : "",
          meet_time: convertTo24Hour(data.meet_time),
        });

        setAgendaForm({
          agenda_title: data.agenda_title || "",
          agenda_content: data.agenda_content || "",
        });
      } else {
        setError(
          "Failed to prefill current metrics from the system registry database.",
        );
      }
    } catch (err) {
      console.error("Failed to pull initialization parameters:", err);
      setError(
        "Network dependency timeout error. Unable to synchronize database fields.",
      );
    } finally {
      setIsInitialLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentSystemMetrics();
  }, []);

  const handleUpdateAction = async (e, routeEndpoint, rawPayloadData) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setIsLoading(true);

    // Contextually adjust the time property format before packaging JSON requests
    let finalizedPayload = { ...rawPayloadData };
    if (routeEndpoint === "update-meet" && finalizedPayload.meet_time) {
      finalizedPayload.meet_time = formatTo12Hour(finalizedPayload.meet_time);
    }

    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/${routeEndpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(finalizedPayload),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to broadcast operational parameters.",
        );
      }

      setMessage(
        "System configurations published and synchronized successfully!",
      );

      // Re-fetch variables to ensure data values align perfectly
      await fetchCurrentSystemMetrics();

      setTimeout(() => setMessage(null), 4000);
    } catch (err) {
      setError(err.message || "An error occurred while pushing parameters.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isInitialLoading) {
    return (
      <div className="max-w-4xl mx-auto flex flex-col items-center justify-center min-h-100 space-y-3">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="text-sm font-semibold text-slate-500">
          Synchronizing workspace components from system database...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 font-sans p-3 sm:p-4">
      {/* HEADER SECTION */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">
          System Updates Center
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Push global announcements, update remote check-in coordinate streams,
          or change schedule agenda matrices across participant feeds.
        </p>
      </div>

      {/* NOTIFICATION BANNERS */}
      {message && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 sm:px-5 py-3 sm:py-4 rounded-xl shadow-sm text-sm font-semibold animate-fade-in">
          <CheckCircle size={18} className="text-emerald-600 shrink-0" />
          <p>{message}</p>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-3 bg-rose-50 border border-rose-200 text-rose-800 px-4 sm:px-5 py-3 sm:py-4 rounded-xl shadow-sm text-sm font-semibold animate-fade-in">
          <AlertCircle size={18} className="text-rose-600 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* TAB NAVIGATION ROW */}
      <div className="flex flex-col sm:flex-row border-b border-slate-200 bg-white p-1.5 sm:p-2 rounded-xl border gap-1.5 shadow-sm">
        <button
          onClick={() => setActiveTab("announcement")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 sm:py-3 px-4 text-sm font-bold rounded-lg transition-all ${
            activeTab === "announcement"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-500 hover:bg-slate-50"
          }`}
        >
          <FileText size={16} /> Announcement
        </button>
        <button
          onClick={() => setActiveTab("meet")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 sm:py-3 px-4 text-sm font-bold rounded-lg transition-all ${
            activeTab === "meet"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-500 hover:bg-slate-50"
          }`}
        >
          <Video size={16} /> Google Meet Link
        </button>
        <button
          onClick={() => setActiveTab("agenda")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 sm:py-3 px-4 text-sm font-bold rounded-lg transition-all ${
            activeTab === "agenda"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-500 hover:bg-slate-50"
          }`}
        >
          <Calendar size={16} /> Event Agenda
        </button>
      </div>

      {/* FORM INTERFACES DESK */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-sm">
        {/* TAB 1: ANNOUNCEMENTS COMPILER */}
        {activeTab === "announcement" && (
          <form
            onSubmit={(e) =>
              handleUpdateAction(e, "update-announcement", announcementForm)
            }
            className="space-y-4 sm:space-y-5"
          >
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <FileText size={18} className="text-blue-600" />
              <h3 className="text-base font-bold text-slate-800">
                Broadcast Global Announcement
              </h3>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                  <Heading size={14} /> Title Header
                </label>
                <input
                  type="text"
                  required
                  value={announcementForm.announcement_title}
                  onChange={(e) =>
                    setAnnouncementForm({
                      ...announcementForm,
                      announcement_title: e.target.value,
                    })
                  }
                  placeholder="e.g., Reporting Timings Updated"
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm transition-all text-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-700">
                  Announcement Content Context
                </label>
                <textarea
                  required
                  rows={5}
                  value={announcementForm.announcement_content}
                  onChange={(e) =>
                    setAnnouncementForm({
                      ...announcementForm,
                      announcement_content: e.target.value,
                    })
                  }
                  placeholder="Type the full message context here for the user feeds logs... (Timestamp will be handled automatically)"
                  className="w-full p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm transition-all resize-y min-h-30 text-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2 sm:pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full sm:w-auto justify-center bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 text-sm font-bold rounded-xl shadow-md flex items-center gap-2 transition-all disabled:opacity-50 active:scale-[0.99]"
              >
                <Save size={16} />{" "}
                {isLoading ? "Publishing..." : "Publish Announcement"}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: VIRTUAL BRIEFING ROOM (GOOGLE MEET) */}
        {activeTab === "meet" && (
          <form
            onSubmit={(e) => handleUpdateAction(e, "update-meet", meetForm)}
            className="space-y-4 sm:space-y-5"
          >
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <Video size={18} className="text-emerald-600" />
              <h3 className="text-base font-bold text-slate-800">
                Configure Live Briefing Room
              </h3>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                  <Link2 size={14} /> Google Meet URL
                </label>
                <input
                  type="url"
                  value={meetForm.google_meet_link}
                  onChange={(e) =>
                    setMeetForm({
                      ...meetForm,
                      google_meet_link: e.target.value,
                    })
                  }
                  placeholder="https://meet.google.com/... (Leave blank to hide)"
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm transition-all font-mono text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                    <Calendar size={14} /> Session Scheduled Date
                  </label>
                  <input
                    type="date"
                    value={meetForm.meet_date}
                    onChange={(e) =>
                      setMeetForm({ ...meetForm, meet_date: e.target.value })
                    }
                    className="w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm transition-all font-mono text-slate-800"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                    <Clock size={14} /> Session Scheduled Time
                  </label>
                  <div className="relative group">
                    <input
                      type="time"
                      value={meetForm.meet_time}
                      onChange={(e) =>
                        setMeetForm({ ...meetForm, meet_time: e.target.value })
                      }
                      className="w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm transition-all font-mono text-slate-800 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 sm:pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full sm:w-auto justify-center bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 text-sm font-bold rounded-xl shadow-md flex items-center gap-2 transition-all disabled:opacity-50 active:scale-[0.99]"
              >
                <Save size={16} />{" "}
                {isLoading ? "Updating..." : "Update Meet Target"}
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: AGENDA SCHEDULER */}
        {activeTab === "agenda" && (
          <form
            onSubmit={(e) => handleUpdateAction(e, "update-agenda", agendaForm)}
            className="space-y-4 sm:space-y-5"
          >
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <Calendar size={18} className="text-amber-600" />
              <h3 className="text-base font-bold text-slate-800">
                Modify Timeline Track Agenda
              </h3>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                  <Heading size={14} /> Agenda Header Title
                </label>
                <input
                  type="text"
                  required
                  value={agendaForm.agenda_title}
                  onChange={(e) =>
                    setAgendaForm({
                      ...agendaForm,
                      agenda_title: e.target.value,
                    })
                  }
                  placeholder="e.g., Day 1: Registration and Inauguration"
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none text-sm transition-all text-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-700">
                  Agenda Detailed Manifest Content
                </label>
                <textarea
                  required
                  rows={5}
                  value={agendaForm.agenda_content}
                  onChange={(e) =>
                    setAgendaForm({
                      ...agendaForm,
                      agenda_content: e.target.value,
                    })
                  }
                  placeholder="Clarify timing slots, room paths, or session details here..."
                  className="w-full p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none text-sm transition-all resize-y min-h-30 text-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2 sm:pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full sm:w-auto justify-center bg-amber-600 hover:bg-amber-700 text-white px-6 py-3 text-sm font-bold rounded-xl shadow-md flex items-center gap-2 transition-all disabled:opacity-50 active:scale-[0.99]"
              >
                <Save size={16} />{" "}
                {isLoading ? "Updating..." : "Update Workspace Agenda"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default UpdatesView;
