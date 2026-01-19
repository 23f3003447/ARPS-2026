import React from "react";
import { Car, Info, MapPinned } from "lucide-react";

const TransportTab = ({
  formData,
  handleInputChange,
  handleNumberChange,
  isFormComplete,
}) => {
  // Definition: Master validation function for all 11 tabs [cite: 3, 20-88]

  // Definition: Final submission handler [cite: 8, 137-140]
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Generating a random endpoint for simulation
    const RANDOM_ID = Math.floor(Math.random() * 900000) + 100000;
    const BACKEND_URL = `https://erp-arps.cloud/api/v2/register/${RANDOM_ID}`;

    try {
      console.log("Transmitting Full ARPS Data Object:", formData);
      await new Promise((resolve) => setTimeout(resolve, 2500));
      alert(`Registration Successful! Data synced to ERP at: ${BACKEND_URL}`);
    } catch (err) {
      alert("Submission Failed. Check connection.");
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
      <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
        <Car className="text-indigo-600" /> 11. Transport Requirement
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="text-xs font-bold text-slate-500 uppercase">
            Airport Pickup Required? *
          </label>
          <select
            name="airportPickup"
            value={formData.airportPickup}
            onChange={handleInputChange}
            className="w-full mt-1 border p-3 rounded-xl bg-white"
          >
            <option value="">-- Select --</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-bold text-slate-500 uppercase">
            Venue Transport Required? *
          </label>
          <select
            name="venueTrans"
            value={formData.venueTrans}
            onChange={handleInputChange}
            className="w-full mt-1 border p-3 rounded-xl bg-white"
          >
            <option value="">-- Select --</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-bold text-slate-500 uppercase">
            Return Transport Required? *
          </label>
          <select
            name="returnTrans"
            value={formData.returnTrans}
            onChange={handleInputChange}
            className="w-full mt-1 border p-3 rounded-xl bg-white"
          >
            <option value="">-- Select --</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
        </div>
      </div>

      {/* Own Vehicle Conditional Logic [cite: 90-93] */}
      {formData.ownVehicle === "Yes" && (
        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
          <div className="flex items-center gap-2 text-indigo-700">
            <MapPinned className="w-5 h-5" />
            <h3 className="text-sm font-bold uppercase tracking-widest">
              Self-Transport Logic
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">
                Seat Capacity *
              </label>
              <input
                name="vehicleCapacity"
                value={formData.vehicleCapacity || ""}
                onChange={handleNumberChange}
                className="w-full border p-2 rounded-lg"
                placeholder="Total Seats"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">
                Available Seats for Others *
              </label>
              <input
                name="availableSeats"
                onChange={handleNumberChange}
                className="w-full border p-2 rounded-lg"
                placeholder="Seats offered"
              />
            </div>
          </div>
        </div>
      )}

      {/* Validation Feedback */}
      {!isFormComplete && (
        <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 flex items-start gap-3">
          <Info className="text-amber-600 w-5 h-5 mt-0.5" />
          <p className="text-[11px] text-amber-800 font-medium">
            Note: All mandatory fields across the 11 tabs must be filled for the
            final
            <strong> Complete Registration</strong> button to activate. Please
            review Category, Profile, Location, Passport, Medical, Sangh, Visa,
            Travel, and Accommodation sections .
          </p>
        </div>
      )}
    </div>
  );
};

export default TransportTab;
