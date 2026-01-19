import React from "react";
import { Plane, MapPin } from "lucide-react";

const TravelTab = ({ formData, handleInputChange, errors }) => (
  <div className="space-y-8 animate-in fade-in slide-in-from-right-4">
    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
      <Plane className="text-indigo-600" /> 9. Travel Details
    </h2>

    {/* Arrival Section [cite: 71-72] */}
    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
      <div className="flex items-center gap-2 mb-4 text-indigo-700">
        <MapPin className="w-4 h-4" />
        <h3 className="text-sm font-black uppercase tracking-widest">
          Arrival Details *
        </h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase">
            Arrival Date *
          </label>
          <input
            type="date"
            name="arrDate"
            value={formData.arrDate}
            onChange={handleInputChange}
            className={`w-full border p-3 rounded-xl ${
              errors.arrDate ? "border-red-500 bg-red-50" : "border-slate-200"
            }`}
          />
          {errors.arrDate && (
            <p className="text-red-500 text-[10px] mt-1 font-bold italic">
              {errors.arrDate}
            </p>
          )}
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase">
            Arrival Time *
          </label>
          <input
            type="time"
            name="arrTime"
            value={formData.arrTime}
            onChange={handleInputChange}
            className={`w-full border p-3 rounded-xl ${
              errors.arrTime ? "border-red-500 bg-red-50" : "border-slate-200"
            }`}
          />
          {errors.arrTime && (
            <p className="text-red-500 text-[10px] mt-1 font-bold italic">
              {errors.arrTime}
            </p>
          )}
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase">
            Airport / Location *
          </label>
          <input
            name="arrLoc"
            value={formData.arrLoc}
            onChange={handleInputChange}
            className={`w-full border p-3 rounded-xl ${
              errors.arrLoc ? "border-red-500 bg-red-50" : "border-slate-200"
            }`}
            placeholder="e.g. MCT"
          />
          {errors.arrLoc && (
            <p className="text-red-500 text-[10px] mt-1 font-bold italic">
              {errors.arrLoc}
            </p>
          )}
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase">
            Flight No / Mode *
          </label>
          <input
            name="arrFlight"
            value={formData.arrFlight}
            onChange={handleInputChange}
            className={`w-full border p-3 rounded-xl ${
              errors.arrFlight ? "border-red-500 bg-red-50" : "border-slate-200"
            }`}
            placeholder="e.g. WY101"
          />
          {errors.arrFlight && (
            <p className="text-red-500 text-[10px] mt-1 font-bold italic">
              {errors.arrFlight}
            </p>
          )}
        </div>
      </div>
    </div>

    {/* Departure Section [cite: 73-74] */}
    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
      <div className="flex items-center gap-2 mb-4 text-red-700">
        <MapPin className="w-4 h-4 rotate-180" />
        <h3 className="text-sm font-black uppercase tracking-widest">
          Departure Details *
        </h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase">
            Departure Date *
          </label>
          <input
            type="date"
            name="depDate"
            value={formData.depDate}
            onChange={handleInputChange}
            className={`w-full border p-3 rounded-xl ${
              errors.depDate ? "border-red-500 bg-red-50" : "border-slate-200"
            }`}
          />
          {errors.depDate && (
            <p className="text-red-500 text-[10px] mt-1 font-bold italic">
              {errors.depDate}
            </p>
          )}
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase">
            Departure Time *
          </label>
          <input
            type="time"
            name="depTime"
            value={formData.depTime}
            onChange={handleInputChange}
            className={`w-full border p-3 rounded-xl ${
              errors.depTime ? "border-red-500 bg-red-50" : "border-slate-200"
            }`}
          />
          {errors.depTime && (
            <p className="text-red-500 text-[10px] mt-1 font-bold italic">
              {errors.depTime}
            </p>
          )}
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase">
            Airport / Location *
          </label>
          <input
            name="depLoc"
            value={formData.depLoc}
            onChange={handleInputChange}
            className={`w-full border p-3 rounded-xl ${
              errors.depLoc ? "border-red-500 bg-red-50" : "border-slate-200"
            }`}
            placeholder="e.g. MCT"
          />
          {errors.depLoc && (
            <p className="text-red-500 text-[10px] mt-1 font-bold italic">
              {errors.depLoc}
            </p>
          )}
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase">
            Flight No / Mode *
          </label>
          <input
            name="depFlight"
            value={formData.depFlight}
            onChange={handleInputChange}
            className={`w-full border p-3 rounded-xl ${
              errors.depFlight ? "border-red-500 bg-red-50" : "border-slate-200"
            }`}
            placeholder="e.g. WY102"
          />
          {errors.depFlight && (
            <p className="text-red-500 text-[10px] mt-1 font-bold italic">
              {errors.depFlight}
            </p>
          )}
        </div>
      </div>
    </div>
  </div>
);

export default TravelTab;
