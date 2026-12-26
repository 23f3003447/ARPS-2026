import React, { useState } from "react";
import {
  Plane,
  MapPin,
  Calendar,
  Clock,
  Navigation,
  ArrowLeft,
  Save,
  PlaneTakeoff,
  PlaneLanding,
} from "lucide-react";
import { useDialog } from "../context/DialogContext";

const TravelDetails = ({ onBack, travelData }) => {
  const { showAlert } = useDialog();
  // Initialize with dummy data or passed props
  const [formData, setFormData] = useState({
    // Arrival
    arrDate: travelData?.arrDate || "2027-06-15",
    arrTime: travelData?.arrTime || "08:30",
    arrLoc: travelData?.arrLoc || "Muscat International Airport (MCT)",
    arrFlight: travelData?.arrFlight || "WY 101",

    // Departure
    depDate: travelData?.depDate || "2027-06-20",
    depTime: travelData?.depTime || "22:15",
    depLoc: travelData?.depLoc || "Muscat International Airport (MCT)",
    depFlight: travelData?.depFlight || "WY 102",
  });

  const [isSaving, setIsSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);

    // Simulate API Call to FastAPI
    setTimeout(async () => {
      setIsSaving(false);

      await showAlert("Travel details updated successfully!", {
        title: "Travel details updated",
        type: "success",
        confirmText: "Done",
      });

      if (onBack) onBack();
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* 🔙 HEADER */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={onBack}
            className="p-2.5 bg-white rounded-xl shadow-sm border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-200 transition-all"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Plane className="text-blue-600" /> Travel Itinerary
            </h1>
            <p className="text-sm text-slate-500">
              Manage your arrival and departure logistics.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* ========================================== */}
          {/* 🛬 ARRIVAL CARD */}
          {/* ========================================== */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
            <SectionHeader
              icon={<PlaneLanding size={24} />}
              title="Arrival Details"
              color="text-indigo-600"
              bg="bg-indigo-50"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField
                type="date"
                label="Arrival Date"
                name="arrDate"
                value={formData.arrDate}
                onChange={handleChange}
                icon={<Calendar size={16} />}
                required
              />
              <InputField
                type="time"
                label="Arrival Time"
                name="arrTime"
                value={formData.arrTime}
                onChange={handleChange}
                icon={<Clock size={16} />}
                required
              />
              <InputField
                type="text"
                label="Airport / Location"
                name="arrLoc"
                value={formData.arrLoc}
                onChange={handleChange}
                icon={<MapPin size={16} />}
                placeholder="e.g. MCT"
                required
              />
              <InputField
                type="text"
                label="Flight No / Mode"
                name="arrFlight"
                value={formData.arrFlight}
                onChange={handleChange}
                icon={<Navigation size={16} />}
                placeholder="e.g. WY101"
                required
              />
            </div>

            <div className="mt-6 bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 flex items-start gap-3">
              <span className="text-indigo-500 shrink-0 mt-0.5">ℹ️</span>
              <p className="text-xs text-indigo-700 leading-relaxed">
                Please ensure your arrival time is accurate. Our transport team
                will use this information to schedule your pickup from the
                airport to the event venue.
              </p>
            </div>
          </div>

          {/* ========================================== */}
          {/* 🛫 DEPARTURE CARD */}
          {/* ========================================== */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
            <SectionHeader
              icon={<PlaneTakeoff size={24} />}
              title="Departure Details"
              color="text-orange-600"
              bg="bg-orange-50"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField
                type="date"
                label="Departure Date"
                name="depDate"
                value={formData.depDate}
                onChange={handleChange}
                icon={<Calendar size={16} />}
                required
              />
              <InputField
                type="time"
                label="Departure Time"
                name="depTime"
                value={formData.depTime}
                onChange={handleChange}
                icon={<Clock size={16} />}
                required
              />
              <InputField
                type="text"
                label="Airport / Location"
                name="depLoc"
                value={formData.depLoc}
                onChange={handleChange}
                icon={<MapPin size={16} />}
                placeholder="e.g. MCT"
                required
              />
              <InputField
                type="text"
                label="Flight No / Mode"
                name="depFlight"
                value={formData.depFlight}
                onChange={handleChange}
                icon={<Navigation size={16} />}
                placeholder="e.g. WY102"
                required
              />
            </div>

            <div className="mt-6 bg-orange-50/50 border border-orange-100 rounded-xl p-4 flex items-start gap-3">
              <span className="text-orange-500 shrink-0 mt-0.5">⚠️</span>
              <p className="text-xs text-orange-700 leading-relaxed">
                Event closing ceremonies typically end by 4:00 PM. Please book
                your departure flights for <strong>after 8:00 PM</strong> to
                allow sufficient time for airport transfers.
              </p>
            </div>
          </div>

          {/* SAVE BUTTON */}
          <div className="flex justify-end pt-2 pb-10">
            <button
              type="submit"
              disabled={isSaving}
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-semibold shadow-lg shadow-blue-200 transition-all hover:scale-[1.02] flex items-center gap-2 disabled:opacity-70 disabled:hover:scale-100"
            >
              {isSaving ? (
                <>Saving...</>
              ) : (
                <>
                  <Save size={18} /> Save Itinerary
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// --- Reusable UI Components ---

const SectionHeader = ({ icon, title, color, bg }) => (
  <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-50">
    <div className={`p-2.5 ${bg} ${color} rounded-lg`}>{icon}</div>
    <h2 className="text-xl font-bold text-slate-800 uppercase tracking-widest text-sm">
      {title}
    </h2>
  </div>
);

const InputField = ({
  type = "text",
  label,
  name,
  value,
  onChange,
  icon,
  placeholder,
  required,
}) => (
  <div className="space-y-1.5">
    <label className="text-sm font-medium text-slate-700 flex items-center gap-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <div className="relative group">
      {icon && (
        <div className="absolute left-3 top-3 text-slate-400 group-focus-within:text-blue-500 transition-colors">
          {icon}
        </div>
      )}
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className={`w-full ${icon ? "pl-10" : "pl-4"} pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 text-slate-700`}
      />
    </div>
  </div>
);

export default TravelDetails;
