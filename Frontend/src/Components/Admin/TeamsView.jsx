import React, { useState } from "react";
import { Plane, Home, FileText } from "lucide-react";

// Import your isolated modules
import VisaModule from "./VisaModule";
import TransportModule from "./TransportModule";
import AccommodationModule from "./AccommodationModule";

const MODULES = [
  {
    id: "visa",
    name: "Visa Operations",
    icon: FileText,
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  {
    id: "transport",
    name: "Transport & Travel",
    icon: Plane,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  {
    id: "accommodation",
    name: "Accommodation",
    icon: Home,
    color: "text-purple-600",
    bg: "bg-purple-50",
  },
];

const TeamsView = () => {
  const [selectedModule, setSelectedModule] = useState(null);

  const goBack = () => setSelectedModule(null);

  // Switchboard Routing
  if (selectedModule?.id === "visa") {
    return <VisaModule moduleInfo={selectedModule} goBack={goBack} />;
  }
  if (selectedModule?.id === "transport") {
    return <TransportModule moduleInfo={selectedModule} goBack={goBack} />;
  }
  if (selectedModule?.id === "accommodation") {
    return <AccommodationModule moduleInfo={selectedModule} goBack={goBack} />;
  }

  // Default: Render the Grid
  return (
    <div className="animate-fadeIn pb-10 font-sans">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900">Team Modules</h2>
        <p className="text-slate-500 mt-1">
          Select a department to manage volunteers and tasks.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {MODULES.map((mod) => (
          <button
            key={mod.id}
            onClick={() => setSelectedModule(mod)}
            className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all text-left group flex flex-col items-start"
          >
            <div
              className={`w-14 h-14 ${mod.bg} ${mod.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
            >
              <mod.icon size={28} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">{mod.name}</h3>
            <p className="text-sm text-slate-500 mt-1">
              Manage team hierarchy and assigned participants.
            </p>
          </button>
        ))}
      </div>
    </div>
  );
};

export default TeamsView;
