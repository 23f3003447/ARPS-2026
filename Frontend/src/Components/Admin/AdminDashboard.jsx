import React, { useState } from "react";
import HomeView from "./Homeview";
import UsersView from "./UsersView";
import ApprovalsView from "./ApprovalsView";
import TeamsView from "./TeamsView";

export default function AdminDashboard() {
  const [activeView, setActiveView] = useState("home");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Conditional Rendering Logic
  const renderContent = () => {
    switch (activeView) {
      case "home":
        return <HomeView />;
        break;
      case "users":
        return <UsersView />;
        break;
      case "approvals":
        return <ApprovalsView />;
        break;
      case "teams":
        return <TeamsView />;
        break;
      default:
      // return <HomeView />;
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

function Sidebar({ activeView, setActiveView, isOpen, setIsOpen }) {
  const navItems = [
    { id: "home", label: "Home Dashboard" },
    { id: "users", label: "Participant Management" },
    { id: "approvals", label: "Pending Approvals" },
    { id: "teams", label: "Teams" },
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
        <h2 className="text-xl font-bold tracking-wider">ARPS Admin</h2>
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

      <nav className="p-4 space-y-2">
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

      {/* Mobile Profile Widget Placeholder */}
      <div className="w-8 h-8 rounded-full bg-blue-100 border-2 border-blue-500 overflow-hidden">
        <img
          src="/api/placeholder/32/32"
          alt="Admin Profile"
          className="w-full h-full object-cover"
        />
      </div>
    </header>
  );
}

// function HomeView() {
//   return (
//     <div className="animate-fadeIn">
//       <h2 className="text-2xl font-bold text-gray-900 mb-6">
//         Welcome Back, Admin
//       </h2>
//       {/* Place the detailed Admin Profile Widget (with photo, badge, and download button) here */}

//       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//         {/* Placeholder Stat Cards */}
//         <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
//           <p className="text-sm font-medium text-gray-500">Pending Approvals</p>
//           <p className="text-3xl font-bold text-gray-900 mt-2">12</p>
//         </div>
//         <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
//           <p className="text-sm font-medium text-gray-500">Total Volunteers</p>
//           <p className="text-3xl font-bold text-gray-900 mt-2">84</p>
//         </div>
//       </div>
//     </div>
//   );
// }
