import React from "react";
import { Heart, ShieldAlert } from "lucide-react";

const MedicalTab = ({
  formData,
  handleInputChange,
  handleNumberChange,
  errors,
}) => (
  <div className="space-y-6 animate-in fade-in">
    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
      <Heart className="text-red-600" /> 6. Emergency & Medical Information
    </h2>

    <div className="bg-red-50 p-4 rounded-xl border-l-4 border-red-500 flex items-start gap-3">
      <ShieldAlert className="text-red-600 w-6 h-6 mt-1 flex-shrink-0" />
      <div>
        <p className="text-xs font-bold text-red-700 uppercase tracking-widest">
          Confidential Data [cite: 54-55]
        </p>
        <p className="text-[11px] text-red-600">
          Medical alerts are visible only to authorized Medical & Accommodation
          personnel.
        </p>
      </div>
    </div>

    <div className="space-y-4">
      <h3 className="text-sm font-bold text-slate-700 border-b pb-1">
        Emergency Contact [cite: 50-51]
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <input
            name="emergName"
            value={formData.emergName}
            onChange={handleInputChange}
            placeholder="Contact Name *"
            className={`w-full border p-3 rounded-xl ${
              errors.emergName ? "border-red-500 bg-red-50" : "border-slate-200"
            }`}
          />
          {errors.emergName && (
            <p className="text-red-500 text-[10px] mt-1 font-bold italic">
              {errors.emergName}
            </p>
          )}
        </div>

        <div>
          <input
            name="emergRelation"
            value={formData.emergRelation || ""}
            onChange={handleInputChange}
            placeholder="Relationship *"
            className={`w-full border p-3 rounded-xl ${
              errors.emergRelation
                ? "border-red-500 bg-red-50"
                : "border-slate-200"
            }`}
          />
          {errors.emergRelation && (
            <p className="text-red-500 text-[10px] mt-1 font-bold italic">
              {errors.emergRelation}
            </p>
          )}
        </div>
        <div>
          <input
            name="emergPhone"
            value={formData.emergPhone}
            onChange={handleNumberChange}
            placeholder="Contact Number *"
            className={`w-full border p-3 rounded-xl ${
              errors.emergPhone
                ? "border-red-500 bg-red-50"
                : "border-slate-200"
            }`}
          />
          {errors.emergPhone && (
            <p className="text-red-500 text-[10px] mt-1 font-bold italic">
              {errors.emergPhone}
            </p>
          )}
        </div>
      </div>
    </div>

    <div className="space-y-4 pt-4">
      <h3 className="text-sm font-bold text-slate-700 border-b pb-1">
        Health Declarations [cite: 52-53]
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <select
          name="medCondition"
          value={formData.medCondition}
          onChange={handleInputChange}
          className="border p-3 rounded-xl w-full"
        >
          <option value="">Pre-existing Medical Condition? *</option>
          <option value="Yes">Yes</option>
          <option value="No">No</option>
        </select>
        <select
          name="emergMeds"
          value={formData.emergMeds}
          onChange={handleInputChange}
          className="border p-3 rounded-xl w-full"
        >
          <option value="">Emergency Medication Required? *</option>
          <option value="Yes">Yes</option>
          <option value="No">No</option>
        </select>
      </div>
      <textarea
        name="allergies"
        value={formData.allergies}
        onChange={handleInputChange}
        placeholder="Food Allergies & Specific Details (Mandatory) *"
        className="w-full border p-3 rounded-xl h-24 focus:ring-2 focus:ring-red-500 outline-none"
      />
      <input
        name="dietary"
        value={formData.dietary}
        onChange={handleInputChange}
        placeholder="Dietary Restrictions (e.g., Jain, Vegan, No Onion) *"
        className="w-full border p-3 rounded-xl"
      />
    </div>
  </div>
);

export default MedicalTab;
