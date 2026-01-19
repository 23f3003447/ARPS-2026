import React from "react";
import { ShieldCheck } from "lucide-react";

const SanghTab = ({ formData, handleInputChange, errors }) => (
  <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
      <ShieldCheck className="text-indigo-600" /> 7. Sangh Related Information
    </h2>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="md:col-span-2">
        <label className="text-xs font-bold text-slate-500 uppercase">
          Current Responsibility Level *
        </label>
        <select
          name="respLevel"
          value={formData.respLevel}
          onChange={handleInputChange}
          className={`w-full border p-3 rounded-xl ${
            errors.respLevel ? "border-red-500 bg-red-50" : "border-slate-200"
          }`}
        >
          <option value="">-- Select Level --</option>
          <option value="International">International</option>
          <option value="National">National</option>
          <option value="Pranth">Pranth</option>
          <option value="Vibhag/City">Vibhag / City</option>
        </select>
        {errors.respLevel && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.respLevel}
          </p>
        )}
      </div>

      <div>
        <label className="text-xs font-bold text-slate-500 uppercase">
          Current Responsibility *
        </label>
        <input
          name="responsibility"
          value={formData.responsibility}
          onChange={handleInputChange}
          className={`w-full border p-3 rounded-xl ${
            errors.responsibility
              ? "border-red-500 bg-red-50"
              : "border-slate-200"
          }`}
          placeholder="e.g. Mukhya Shikshak"
        />
        {errors.responsibility && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.responsibility}
          </p>
        )}
      </div>

      <div>
        <label className="text-xs font-bold text-slate-500 uppercase">
          Sangh Siksha Varg Completed? *
        </label>
        <select
          name="vargCompleted"
          value={formData.vargCompleted}
          onChange={handleInputChange}
          className={`w-full border p-3 rounded-xl ${
            errors.vargCompleted
              ? "border-red-500 bg-red-50"
              : "border-slate-200"
          }`}
        >
          <option value="No">No</option>
          <option value="Yes">Yes</option>
        </select>
        {errors.vargCompleted && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.vargCompleted}
          </p>
        )}
      </div>
    </div>
  </div>
);

export default SanghTab;
