import { useState } from "react";
import {
  FileSpreadsheet,
  Download,
  Users,
  Shield,
  Briefcase,
  UsersRound,
  Plane,
  Bed,
  Loader2,
  AlertCircle,
} from "lucide-react";

// Define the available downloads and their corresponding backend routes
const DOWNLOAD_OPTIONS = [
  {
    id: "participants",
    title: "Participant List",
    description: "Complete database of all registered participants.",
    icon: <Users size={24} className="text-blue-600" />,
    color: "bg-blue-50 border-blue-100",
    endpoint: "/admin/export-participants",
    filename: "Participant_List.xlsx",
  },
  {
    id: "accompany",
    title: "Accompany Details",
    description:
      "Records of all accompanying persons tied to primary participants.",
    icon: <UsersRound size={24} className="text-amber-600" />,
    color: "bg-amber-50 border-amber-100",
    endpoint: "/admin/export-accompanying",
    filename: "Accompany_Details.xlsx",
  },
  {
    id: "volunteers",
    title: "Volunteer List",
    description:
      "Complete database of all registered volunteers and their assigned teams.",
    icon: <Shield size={24} className="text-emerald-600" />,
    color: "bg-emerald-50 border-emerald-100",
    endpoint: "/admin/export-volunteers",
    filename: "Volunteer_List.xlsx",
  },
  {
    id: "visa-team",
    title: "Visa Team Details",
    description:
      "Visa status, agency, and locality details for all applications.",
    icon: <Briefcase size={24} className="text-indigo-600" />,
    color: "bg-indigo-50 border-indigo-100",
    endpoint: "/admin/export-visa-team",
    filename: "Visa_Team_Details.xlsx",
  },

  {
    id: "travel",
    title: "Travel Team Details",
    description: "Arrival, departure, and itinerary logistics data.",
    icon: <Plane size={24} className="text-sky-600" />,
    color: "bg-sky-50 border-sky-100",
    endpoint: "/admin/export/travel",
    filename: "Travel_Details.xlsx",
  },
  {
    id: "accommodation",
    title: "Accommodation Details",
    description: "Room assignments, blocks, and housing logistics.",
    icon: <Bed size={24} className="text-rose-600" />,
    color: "bg-rose-50 border-rose-100",
    endpoint: "/admin/export/accommodation",
    filename: "Accommodation_Details.xlsx",
  },
];

const DownloadsView = () => {
  // Track which specific file is currently downloading
  const [downloadingId, setDownloadingId] = useState(null);
  const [globalError, setGlobalError] = useState(null);

  const handleDownload = async (option) => {
    setDownloadingId(option.id);
    setGlobalError(null);

    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}${option.endpoint}`,
        {
          method: "GET",
          credentials: "include", // Ensures auth cookies are sent
        },
      );

      if (!res.ok) {
        throw new Error(`Failed to download ${option.title}`);
      }

      // Convert response to a Blob (Binary Large Object) for file downloading
      const blob = await res.blob();

      // Create a temporary URL for the Blob
      const url = window.URL.createObjectURL(blob);

      // Create a temporary anchor tag to trigger the download
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", option.filename);

      // Append, click, and cleanup
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download error:", err);
      setGlobalError(
        `Unable to download ${option.title}. Please try again later.`,
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="animate-fadeIn pb-12 font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
      {/* HEADER */}
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
          <FileSpreadsheet className="text-blue-600" size={32} />
          Data Exports
        </h2>
        <p className="text-slate-500 mt-2 text-lg max-w-2xl">
          Download up-to-date system data in Excel format for offline reporting,
          logistics management, and backup.
        </p>
      </div>

      {/* ERROR BANNER */}
      {globalError && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-5 py-4 rounded-xl flex items-start gap-3 shadow-sm animate-fadeIn">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-600" />
          <p className="font-medium text-sm">{globalError}</p>
        </div>
      )}

      {/* DOWNLOADS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {DOWNLOAD_OPTIONS.map((option) => {
          const isDownloading = downloadingId === option.id;
          const isDisabled =
            downloadingId !== null && downloadingId !== option.id;

          return (
            <div
              key={option.id}
              className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col transition-all hover:shadow-md hover:border-slate-300"
            >
              <div className="p-6 flex-1">
                <div
                  className={`w-14 h-14 rounded-xl flex items-center justify-center mb-5 border ${option.color}`}
                >
                  {option.icon}
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  {option.title}
                </h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                  {option.description}
                </p>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 mt-auto">
                <button
                  onClick={() => handleDownload(option)}
                  disabled={isDownloading || isDisabled}
                  className="w-full flex items-center justify-center gap-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 font-bold py-2.5 px-4 rounded-xl transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isDownloading ? (
                    <>
                      <Loader2
                        size={18}
                        className="animate-spin text-blue-600"
                      />
                      <span className="text-blue-600">Generating Excel...</span>
                    </>
                  ) : (
                    <>
                      <Download size={18} className="text-slate-600" />
                      Download
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DownloadsView;
