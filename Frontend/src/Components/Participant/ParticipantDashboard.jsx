import { useState, useEffect } from "react";
import {
  User,
  ChevronRight,
  Edit3,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Plane,
  Bed,
  Bus,
  Users,
  Download,
  Eye,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import ParticipantDashboardSkeleton from "./ParticipantDashboardSkeleton";
import DashboardErrorState from "./DashboardErrorState";
import Day1ShowFlow from "./Day1ShowFlow";
import Day2ShowFlow from "./Day2ShowFlow";
import { getFileUrl, getDownloadUrl } from "../../utils/fileUrls";
import AccompanyView from "../Accompany/AccompanyView";
import VisaIssuesPanel from "../VisaIssues/VisaIssuesPanel";

// Import your sub-components
import ParticipantEditProfile from "./ParticipantEditProfile";
import ViewerAccess from "./ViewerAccess";

// Frontend-only sample values. Replace this configuration with the logistics
// fields returned by the existing dashboard API once the backend is ready.
const logisticsModules = [
  {
    id: "visa",
    title: "Visa Status",
    icon: CheckCircle2,
    iconClass: "bg-emerald-50 text-emerald-600",
    value: "---",
    subtitle: "Not Required",
  },
  {
    id: "travel",
    title: "Travel Itinerary",
    icon: Plane,
    iconClass: "bg-blue-50 text-blue-600",
    value: "Dep: TBD",
    subtitle: "Arr: TBD",
  },
  {
    id: "accommodation",
    title: "Accommodation",
    icon: Bed,
    iconClass: "bg-indigo-50 text-indigo-600",
    value: "Not Assigned",
    subtitle: "Block - Assigned",
  },
  {
    id: "transport",
    title: "Local Transport",
    icon: Bus,
    iconClass: "bg-orange-50 text-orange-600",
    value: "TBD",
    subtitle: "Reporting: TBD",
  },
  {
    id: "accompanying",
    title: "Accompanying People",
    icon: Users,
    iconClass: "bg-purple-50 text-purple-600",
    value: "0 Registered",
    subtitle: "Add or view accompanying people",
  },
];

const LogisticsCard = ({ module, onSelect }) => {
  const Icon = module.icon;

  return (
    <button
      type="button"
      onClick={() => onSelect(module.id)}
      className="group flex min-h-[11rem] w-full flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all hover:border-blue-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 sm:p-6"
    >
      <span className="flex items-center gap-3 sm:gap-4">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${module.iconClass}`}
        >
          <Icon size={23} aria-hidden="true" />
        </span>
        <span className="text-sm font-bold text-slate-700 sm:text-base">
          {module.title}
        </span>
      </span>

      <span className="block">
        <span className="block break-words text-xl font-bold leading-tight text-slate-900 sm:text-2xl">
          {module.value}
        </span>
        <span className="mt-1 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 sm:text-sm">
            {module.subtitle}
          </span>
          <ChevronRight
            size={18}
            aria-hidden="true"
            className="shrink-0 text-slate-300 transition-all group-hover:translate-x-1 group-hover:text-blue-600"
          />
        </span>
      </span>
    </button>
  );
};

const ParticipantDashboard = () => {
  const { user, loading: authloding } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Tracks which active sub-module or layout view is currently mounted
  const [activeModule, setActiveModule] = useState(null);
  const [selectedLogisticsId, setSelectedLogisticsId] = useState(null);
  const visa = dashboardData?.visa;

  const visibleLogisticsModules = logisticsModules.map((module) => {
    if (module.id === "visa") {
      return {
        ...module,

        value: visa?.required === true ? visa.status || "Pending" : "---",

        subtitle:
          visa?.required === true
            ? visa.file_path
              ? "Visa document available"
              : "Awaiting visa document"
            : visa?.required === false
              ? "Not Required"
              : "Not Set",

        iconClass:
          visa?.required && visa?.status === "Pending"
            ? "bg-amber-50 text-amber-600"
            : "bg-emerald-50 text-emerald-600",
      };
    }

    if (module.id === "accompanying") {
      return {
        ...module,
        value: `${dashboardData?.accompany?.count ?? 0} Registered`,
      };
    }

    return module;
  });
  const selectedLogisticsModule = visibleLogisticsModules.find(
    (module) => module.id === selectedLogisticsId,
  );
  const SelectedLogisticsIcon = selectedLogisticsModule?.icon;
  const openLogisticsModule = (id) => {
    if (id === "accompanying") {
      setSelectedLogisticsId(null);
      setActiveModule("accompanying");
      return;
    }
    if (id === "visa") {
      fetchDashboard();
    }

    setSelectedLogisticsId(id);
  };

  const fetchDashboard = async () => {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/dashboard`,
        { method: "GET", credentials: "include" },
      );

      if (response.ok) {
        const data = await response.json();
        setDashboardData(data);
      } else {
        setError("Failed to load dashboard data. Please try again.");
      }
    } catch (err) {
      setError("Connection error. Please check your internet.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeModule === null) {
      fetchDashboard();
    }
  }, [activeModule]);

  if (authloding || (loading && activeModule === null)) {
    return <ParticipantDashboardSkeleton />;
  }

  if (error && activeModule === null) {
    return <DashboardErrorState onRetry={fetchDashboard} />;
  }

  // =========================================================
  // CONDITIONAL OVERLAY RENDER: Full screen sub-routing components
  // =========================================================
  if (
    ["edit-profile", "viewer-access", "accompanying"].includes(activeModule)
  ) {
    return (
      <div className="min-h-screen bg-slate-50 font-sans pb-10">
        <div className="p-4 md:p-6 max-w-7xl mx-auto">
          <button
            onClick={() => setActiveModule(null)}
            className="mb-6 flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 py-2.5 px-4 rounded-xl shadow-sm hover:shadow transition-all"
          >
            <ArrowLeft size={16} /> Back to Dashboard
          </button>

          {activeModule === "edit-profile" && (
            <ParticipantEditProfile
              user={user}
              initialData={dashboardData}
              onRefreshData={fetchDashboard}
            />
          )}
          {activeModule === "viewer-access" && (
            <ViewerAccess
              pranth_viewer={dashboardData?.pranth_viewer}
              arab_viewer={dashboardData?.arab_viewer}
            />
          )}
          {activeModule === "accompanying" && <AccompanyView />}
        </div>
      </div>
    );
  }

  // =========================================================
  // DEFAULT GRID LAYOUT: Left Column Persistent Base Controls
  // =========================================================
  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-10">
      <div className="p-3 sm:p-4 md:p-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 mt-2 sm:mt-4">
        {/* ⬅️ LEFT PERSISTENT BASE COLUMN */}
        <div className="lg:col-span-4 w-full min-w-0 space-y-4 sm:space-y-6">
          {" "}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="h-20 sm:h-24 bg-gradient-to-r from-blue-600 to-indigo-600"></div>
            <div className="px-4 sm:px-6 pb-6 relative">
              <div className="absolute -top-10 sm:-top-12 left-4 sm:left-6">
                <div className="w-20 h-20 sm:w-24 sm:h-24 bg-white rounded-full p-1.5 shadow-sm">
                  <div className="w-full h-full bg-slate-100 rounded-full flex items-center justify-center overflow-hidden">
                    {dashboardData?.photo_path ? (
                      <img
                        src={getFileUrl(dashboardData.photo_path)}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User size={40} className="text-slate-300" />
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setActiveModule("edit-profile")}
                className="absolute top-3 sm:top-4 right-4 sm:right-6 text-xs sm:text-sm text-blue-600 font-bold flex items-center gap-1.5 hover:text-blue-700 hover:bg-blue-100 transition-colors bg-blue-50 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg"
              >
                <Edit3 size={14} className="sm:w-4 sm:h-4" /> Edit Profile
              </button>

              <div className="pt-12 sm:pt-16">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight line-clamp-1">
                  {user?.name || "Participant Name"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 font-mono mt-1 bg-slate-100 w-max px-2 py-0.5 rounded border border-slate-200">
                  ID: {dashboardData?.badge_id}
                </p>
              </div>

              <div className="w-full mt-5 sm:mt-6 pt-4 sm:pt-5 border-t border-slate-100">
                <div className="flex justify-between text-xs sm:text-sm font-bold text-slate-600 mb-2">
                  <span>Profile Completion</span>
                  <span
                    className={
                      dashboardData?.profile_completion === 100
                        ? "text-emerald-600"
                        : "text-amber-600"
                    }
                  >
                    {dashboardData?.profile_completion || 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ${dashboardData?.profile_completion === 100 ? "bg-emerald-500" : "bg-amber-500"}`}
                    style={{
                      width: `${dashboardData?.profile_completion || 0}%`,
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
          {/* INTERACTIVE MEET MODULE */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6 md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="p-1.5 bg-blue-50 rounded-lg text-blue-600">
                <FileText size={18} className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-slate-800">
                Official Announcements
              </h3>
            </div>
            <div className="space-y-3">
              <div className="p-3 sm:p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                    AR 2026 Announcement
                  </span>
                  <span className="text-[10px] sm:text-xs font-medium text-slate-700 font-mono">
                    {dashboardData?.announcement_date
                      ? new Date(
                          dashboardData.announcement_date,
                        ).toLocaleDateString("en-US", {
                          day: "numeric",
                          month: "short",
                          year: "2-digit",
                        })
                      : "Recent"}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-700">
                  {dashboardData?.announcement_title ||
                    "No Current Announcements"}
                </p>
                <p className="text-xs sm:text-sm text-slate-600 leading-normal whitespace-pre-line">
                  {dashboardData?.announcement_content ||
                    "There are no active notification alerts pushed to your workspace feed at this moment."}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ➡️ RIGHT MODULE SEGMENT WORKSPACE */}
        <div className="lg:col-span-8 w-full min-w-0 space-y-4 sm:space-y-6">
          {" "}
          {/* TAB BAR HEADER CONTROLS (Swipeable on Mobile) */}
          <div className="mb-4 sm:mb-5 px-1 bg-white p-2 sm:p-4 rounded-2xl border border-slate-200 shadow-sm overflow-x-auto scrollbar-hide">
            <div className="flex items-center gap-1 sm:gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200 min-w-max">
              <button
                onClick={() => {
                  setSelectedLogisticsId(null);
                  setActiveModule(null);
                }}
                className={`whitespace-nowrap text-center text-xs sm:text-sm font-bold py-2 sm:py-2.5 px-4 sm:px-6 rounded-lg transition-all ${
                  activeModule !== "day1" && activeModule !== "day2"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                Overview Feed
              </button>
              <button
                onClick={() => {
                  setSelectedLogisticsId(null);
                  setActiveModule("day1");
                }}
                className={`whitespace-nowrap text-center text-xs sm:text-sm font-bold py-2 sm:py-2.5 px-4 sm:px-6 rounded-lg transition-all ${
                  activeModule === "day1"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                Day 1 Samayasarini
              </button>
              <button
                onClick={() => {
                  setSelectedLogisticsId(null);
                  setActiveModule("day2");
                }}
                className={`whitespace-nowrap text-center text-xs sm:text-sm font-bold py-2 sm:py-2.5 px-4 sm:px-6 rounded-lg transition-all ${
                  activeModule === "day2"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                Day 2 Samayasarini
              </button>
            </div>
          </div>
          {/* DYNAMIC MODULE DISPLAY DESK */}
          <div className="space-y-4 sm:space-y-6">
            {/* 1. If Day 1 tab active */}
            {activeModule === "day1" && (
              <div className="bg-white p-2 sm:p-4 rounded-2xl border border-slate-200 shadow-sm animate-fade-in overflow-x-auto">
                <Day1ShowFlow />
              </div>
            )}

            {/* 2. If Day 2 tab active */}
            {activeModule === "day2" && (
              <div className="bg-white p-2 sm:p-4 rounded-2xl border border-slate-200 shadow-sm animate-fade-in overflow-x-auto">
                <Day2ShowFlow />
              </div>
            )}

            {/* 3. Overview Feed: Logistics and existing Viewer Access */}
            {activeModule !== "day1" && activeModule !== "day2" && (
              <div className="space-y-4 sm:space-y-5 animate-fade-in">
                <div className="w-full min-w-0">
                  <VisaIssuesPanel
                    scope="participant"
                    onChanged={fetchDashboard}
                  />
                </div>
                <section aria-labelledby="logistics-heading">
                  {selectedLogisticsModule ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                      <button
                        type="button"
                        onClick={() => setSelectedLogisticsId(null)}
                        className="mb-5 inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        <ArrowLeft size={16} /> Back to Logistics
                      </button>
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${selectedLogisticsModule.iconClass}`}
                        >
                          <SelectedLogisticsIcon size={24} aria-hidden="true" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">
                          {selectedLogisticsModule.title}
                        </h3>
                      </div>
                      <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
                        <p className="text-xl font-bold text-slate-900">
                          {selectedLogisticsModule.value}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          {selectedLogisticsModule.subtitle}
                        </p>
                      </div>
                      {selectedLogisticsId === "visa" ? (
                        <div className="mt-5 space-y-4">
                          {visa?.required === false ? (
                            <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                              You do not require a visa for this event.
                            </div>
                          ) : visa?.required == null ? (
                            <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                              Your visa requirement has not been set.
                            </div>
                          ) : visa.file_path ? (
                            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                              <div className="flex items-center gap-3">
                                <CheckCircle2
                                  size={26}
                                  className="text-emerald-600"
                                />

                                <div>
                                  <h4 className="font-bold text-emerald-900">
                                    Your visa is available
                                  </h4>

                                  <p className="mt-1 text-sm text-emerald-700">
                                    View or download your visa document below.
                                  </p>
                                </div>
                              </div>

                              {visa.updated_at && (
                                <p className="mt-4 text-xs text-slate-500">
                                  Last updated:{" "}
                                  {new Date(visa.updated_at).toLocaleString()}
                                </p>
                              )}

                              <div className="mt-5 flex flex-wrap gap-3">
                                <a
                                  href={getFileUrl(visa.file_path)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-white px-5 py-3 text-sm font-bold text-emerald-700 hover:bg-emerald-100"
                                >
                                  <Eye size={18} />
                                  View Visa
                                </a>

                                <a
                                  href={getDownloadUrl(visa.file_path)}
                                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
                                >
                                  <Download size={18} />
                                  Download Visa
                                </a>
                              </div>
                            </div>
                          ) : (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                              <p className="font-semibold text-amber-800">
                                Visa document pending
                              </p>

                              <p className="mt-1 text-sm text-amber-700">
                                Your visa document will be available here once
                                it is uploaded by the Visa Team.
                              </p>

                              <p className="mt-2 text-sm text-amber-700">
                                You will receive an email notification once your
                                visa is uploaded.
                              </p>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={fetchDashboard}
                            className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
                          >
                            <RefreshCw size={16} />
                            Refresh Visa Status
                          </button>
                        </div>
                      ) : (
                        <p className="mt-4 text-sm text-slate-500">
                          This is a frontend preview. Live details will be
                          available once this module is connected to the
                          backend.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
                      {visibleLogisticsModules.map((module) => (
                        <LogisticsCard
                          key={module.id}
                          module={module}
                          onSelect={openLogisticsModule}
                        />
                      ))}
                    </div>
                  )}
                </section>

                {/* VIEWER ACCESS NOTIFICATION PASS */}
                {(dashboardData?.pranth_viewer ||
                  dashboardData?.arab_viewer) && (
                  <div
                    onClick={() => setActiveModule("viewer-access")}
                    className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between h-full min-h-[11rem] md:col-span-2"
                  >
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-green-50 flex items-center justify-center shrink-0">
                        <CheckCircle2
                          size={24}
                          className="text-green-600 sm:w-6 sm:h-6 w-5 h-5"
                        />
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-700">
                        Viewer Access
                      </h3>
                    </div>

                    <div className="mt-4 sm:mt-auto">
                      <div className="text-xl sm:text-2xl font-bold text-slate-900">
                        {dashboardData.pranth_viewer
                          ? "Pranth Viewer"
                          : "Arab Viewer"}
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <p className="text-xs sm:text-sm text-slate-500 font-medium truncate pr-2">
                          Access Granted
                        </p>
                        <ChevronRight
                          size={18}
                          className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition-all shrink-0"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <style
        dangerouslySetContent={{
          __html: `
        .scrollbar-hide::-webkit-scrollbar {
            display: none;
        }
        .scrollbar-hide {
            -ms-overflow-style: none;
            scrollbar-width: none;
        }
      `,
        }}
      />
    </div>
  );
};

export default ParticipantDashboard;
