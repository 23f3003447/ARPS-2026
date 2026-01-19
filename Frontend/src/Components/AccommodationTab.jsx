import React from "react";
import { Home, Info } from "lucide-react";

const AccommodationTab = ({ formData, handleInputChange }) => (
  <div className="space-y-6 animate-in fade-in">
    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
      <Home className="text-indigo-600" /> 10. Accommodation Requirement
    </h2>

    <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex items-start gap-3">
      <Info className="text-blue-600 w-5 h-5 mt-0.5" />
      <div className="text-[11px] text-blue-800 space-y-1">
        <p className="font-bold uppercase tracking-wider">
          Allocation Logic [cite: 83-86]
        </p>
        <p>• Ladies → Family houses only[cite: 84].</p>
        <p>
          • Men → Bachelor rooms or family houses based on category[cite: 85].
        </p>
        <p>• Muscat Pranth sharing logic is applied automatically[cite: 86].</p>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <label className="text-xs font-bold text-slate-500 uppercase">
          Accommodation Required? *
        </label>
        <select
          name="accommRequired"
          value={formData.accommRequired}
          onChange={handleInputChange}
          className="w-full mt-1 border p-3 rounded-xl bg-white"
        >
          <option value="">-- Select --</option>
          <option value="Yes">Yes</option>
          <option value="No">No</option>
        </select>
      </div>

      {formData.accommRequired === "Yes" && (
        <div className="animate-in slide-in-from-top-2">
          <label className="text-xs font-bold text-slate-500 uppercase">
            Preferred Stay Type *
          </label>
          <select
            name="prefStay"
            value={formData.prefStay}
            onChange={handleInputChange}
            className="w-full mt-1 border p-3 rounded-xl bg-white"
          >
            <option value="">-- Select Type --</option>
            <option value="Family">Family Stay</option>
            <option value="Bachelor">Bachelor Stay</option>
          </select>
        </div>
      )}
    </div>
  </div>
);

export default AccommodationTab;
