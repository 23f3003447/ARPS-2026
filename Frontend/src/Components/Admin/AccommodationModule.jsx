// Example: TransportModule.jsx
import React from "react";
import { ArrowLeft } from "lucide-react";

const AccommodationModule = ({ moduleInfo, goBack }) => {
  return (
    <div className="animate-fadeIn font-sans">
      <div className="mb-8 flex items-center gap-4">
        <button
          onClick={goBack}
          className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {moduleInfo.name}
          </h2>
          <p className="text-slate-500 mt-1">
            Manage accommodation manifests and arrival schedules.
          </p>
        </div>
      </div>

      <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500">
        Accommodation UI components will go here.
      </div>
    </div>
  );
};

export default AccommodationModule;
