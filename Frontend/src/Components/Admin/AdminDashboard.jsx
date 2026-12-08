import { useState } from "react";
import HomeView from "./Homeview";
import UsersView from "./UsersView";
import ApprovalsView from "./ApprovalsView";
import DownloadsView from "./DownloadsView";
import VolunteerView from "./VolunteerView";
import ViewerAccessView from "./ViewerAccessView";
import UpdatesView from "./UpdatesView";
import ShowFlow from "./ShowFlow";
import BulkMailView from "./BulkMailView";
import AdminAuditLogs from "./AdminAuditLogs";
import RejectionsView from "./RejectionsView";
import AdminManagement from "./AdminManagement";
import { useAuth } from "../../context/AuthContext";
import MasterDataManagement from "./MasterDataManagement";

export default function AdminDashboard() {
  const { user } = useAuth();
  const isMaster = user?.role === "Master";
  const [activeView, setActiveView] = useState("home");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Conditional Rendering Logic
  const renderContent = () => {
    switch (activeView) {
      case "admin-management":
        return isMaster ? <AdminManagement /> : <HomeView />;
      case "master-data":
        return isMaster ? <MasterDataManagement /> : <HomeView />;
      case "home":
        return <HomeView />;
        break;
      case "users":
        return <UsersView />;
        break;
      case "volunteers":
        return <VolunteerView />;
        break;
      case "approvals":
        return <ApprovalsView />;
        break;
      case "Rejections":
        return <RejectionsView />;
        break;
      case "downloads":
        return <DownloadsView />;
        break;
      case "viewer-access":
        return <ViewerAccessView />;
        break;
      case "updates":
        return <UpdatesView />;
        break;
      case "Samayasarini":
        return <ShowFlow />;
        break;
      case "Bulk Mail":
        return <BulkMailView />;
        break;
      case "Logs":
        return <AdminAuditLogs />;
        break;
      default:
        return <HomeView />;
    }
  };

  return (
    <div className="flex h-screen w-full bg-gray-50 overflow-hidden">
      {/* Mobile Backdrop Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Responsive Navigation Sidebar */}
      <Sidebar
        activeView={activeView}
        setActiveView={setActiveView}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        isMaster={isMaster}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Mobile Header with Hamburger Trigger */}
        <TopHeader toggleSidebar={() => setIsSidebarOpen(true)} />

        {/* Scrollable View Container */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

function Sidebar({ activeView, setActiveView, isOpen, setIsOpen, isMaster }) {
  const navItems = [
    {
      id: "home",
      label: "Home Dashboard",
    },

    ...(isMaster
      ? [
          {
            id: "admin-management",
            label: "Admin Management",
          },
          {
            id: "master-data",
            label: "Master Data Management",
          },
        ]
      : []),

    {
      id: "users",
      label: "Participant Management",
    },
    {
      id: "volunteers",
      label: "Volunteer Management",
    },
    {
      id: "approvals",
      label: "Pending Approvals",
    },
    {
      id: "Rejections",
      label: "Rejected Requests",
    },
    {
      id: "viewer-access",
      label: "Viewer Access",
    },
    {
      id: "Samayasarini",
      label: "Samayasarini",
    },
    {
      id: "updates",
      label: "Updates",
    },
    {
      id: "Bulk Mail",
      label: "Bulk Mail",
    },
    {
      id: "Logs",
      label: "Admin Logs",
    },
    {
      id: "downloads",
      label: "Downloads",
    },
  ];

  const handleNavClick = (id) => {
    setActiveView(id);
    setIsOpen(false); // Auto-close sidebar on mobile after selection
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 text-white transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="flex items-center justify-between p-6 border-b border-slate-700">
        <h2 className="text-xl font-bold tracking-wider">
          {isMaster ? "AR Master" : "AR Admin"}
        </h2>
        {/* Close button for mobile only */}
        <button
          className="md:hidden p-1 rounded hover:bg-slate-800"
          onClick={() => setIsOpen(false)}
          aria-label="Close menu"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      <nav className="p-4 space-y-2 overflow-y-auto max-h-[calc(100vh-90px)]">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => handleNavClick(item.id)}
            className={`w-full text-left px-4 py-3 rounded-lg transition-colors duration-150 ${
              activeView === item.id
                ? "bg-blue-600 font-semibold shadow-md"
                : "text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </aside>
  );
}

function TopHeader({ toggleSidebar }) {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200 p-4 flex items-center justify-between md:hidden shrink-0 z-10">
      <div className="flex items-center">
        <button
          onClick={toggleSidebar}
          className="p-2 mr-3 -ml-2 rounded-md hover:bg-gray-100 text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label="Open menu"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>
        <h1 className="text-lg font-semibold text-gray-800">Dashboard</h1>
      </div>
    </header>
  );
}
