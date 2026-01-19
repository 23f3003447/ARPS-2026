import { MapPin } from "lucide-react";

const LocationTab = ({
  formData,
  handleInputChange,
  handleNumberChange,
  errors,
}) => (
  <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
      <MapPin className="text-indigo-600" /> 3. Pranth & Location Information
    </h2>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div>
        <label className="text-xs font-bold text-slate-500 uppercase">
          Pranth / Country *
        </label>
        <input
          name="country"
          value={formData.country}
          onChange={handleInputChange}
          className={`w-full border p-3 rounded-xl ${
            errors.country ? "border-red-500 bg-red-50" : "border-slate-200"
          }`}
          placeholder="e.g. Oman, UAE, Bharat"
        />
        {errors.country && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.country}
          </p>
        )}
      </div>
      <div>
        <label className="text-xs font-bold text-slate-500 uppercase">
          City of Residence *
        </label>
        <input
          name="city"
          value={formData.city}
          onChange={handleInputChange}
          className={`w-full border p-3 rounded-xl ${
            errors.city ? "border-red-500 bg-red-50" : "border-slate-200"
          }`}
          placeholder="City Name"
        />
        {errors.city && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.city}
          </p>
        )}
      </div>
    </div>

    {/* Muscat Pranth Conditional Logic [cite: 28-35] */}
    <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100">
      <label className="block text-sm font-bold text-blue-900 mb-2">
        Is Muscat Pranth Karyakartha? *
      </label>
      <select
        name="isMuscatKaryakartha"
        value={formData.isMuscatKaryakartha}
        onChange={handleInputChange}
        className="w-full rounded-xl border-blue-200 p-3 bg-white border outline-none"
      >
        <option value="No">No</option>
        <option value="Yes">Yes</option>
      </select>

      {formData.isMuscatKaryakartha === "Yes" && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-blue-200 animate-in zoom-in-95">
          <div>
            <label className="text-xs font-bold text-blue-700 uppercase">
              Require accommodation? *
            </label>
            <select
              name="reqAccommMuscat"
              value={formData.reqAccommMuscat}
              onChange={handleInputChange}
              className="w-full border-blue-200 p-2 rounded-lg border mt-1"
            >
              <option value="No">No</option>
              <option value="Yes">Yes</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-blue-700 uppercase">
              Can accommodate others? *
            </label>
            <select
              name="canAccommOthers"
              value={formData.canAccommOthers}
              onChange={handleInputChange}
              className="w-full border-blue-200 p-2 rounded-lg border mt-1"
            >
              <option value="No">No</option>
              <option value="Yes">Yes</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-blue-700 uppercase">
              Do you have own vehicle? *
            </label>
            <select
              name="ownVehicle"
              value={formData.ownVehicle}
              onChange={handleInputChange}
              className="w-full border-blue-200 p-2 rounded-lg border mt-1"
            >
              <option value="No">No</option>
              <option value="Yes">Yes</option>
            </select>
          </div>
          {formData.ownVehicle === "Yes" && (
            <div className="animate-in fade-in">
              <label className="text-xs font-bold text-blue-700 uppercase">
                Vehicle Seat Capacity *
              </label>
              <input
                name="vehicleCapacity"
                value={formData.vehicleCapacity || ""}
                onChange={handleNumberChange}
                className="w-full border-blue-200 p-2 rounded-lg border mt-1"
                placeholder="e.g. 5"
              />
            </div>
          )}
        </div>
      )}
    </div>
  </div>
);
export default LocationTab;
