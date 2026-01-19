import React from "react";
import { FileText, UploadCloud, Info } from "lucide-react";

const VisaTab = ({ formData, handleInputChange }) => (
  <div className="space-y-6 animate-in fade-in">
    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
      <FileText className="text-indigo-600" /> 8. Visa Requirement
    </h2>

    <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 flex items-start gap-3">
      <Info className="text-amber-600 w-5 h-5 mt-0.5 flex-shrink-0" />
      <div className="text-[11px] text-amber-800 space-y-1">
        <p className="font-bold uppercase tracking-wider">
          ERP Processing Rules [cite: 67-69]
        </p>
        <p>
          • Visa in-charge receives an automated notification upon request
          submission.
        </p>
        <p>
          • Viswa Vibhag adhikari visas are handled via a separate
          administrative channel.
        </p>
      </div>
    </div>

    <div className="p-6 border border-slate-200 rounded-2xl bg-white shadow-sm">
      <label className="block text-sm font-bold text-slate-700 mb-4 italic">
        Do you require Visa assistance through ARPS? * [cite: 60]
      </label>
      <div className="flex gap-4">
        {["No", "Yes"].map((option) => (
          <button
            key={option}
            type="button"
            onClick={() =>
              handleInputChange({ target: { name: "visaReq", value: option } })
            }
            className={`flex-1 py-3 rounded-xl font-bold transition-all border-2 ${
              formData.visaReq === option
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white text-slate-400 border-slate-100 hover:border-indigo-200"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </div>

    {formData.visaReq === "Yes" && (
      <div className="space-y-4 animate-in slide-in-from-top-2">
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">
          Required Documentation [cite: 62]
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-8 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center bg-slate-50/50 hover:bg-indigo-50/50 transition-colors group cursor-pointer">
            <UploadCloud className="w-8 h-8 text-slate-300 group-hover:text-indigo-400 mb-2" />
            <span className="text-[10px] font-bold text-slate-500 group-hover:text-indigo-600">
              UPLOAD PHOTO (WHITE BG)
            </span>
          </div>
          <div className="p-8 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center bg-slate-50/50 hover:bg-indigo-50/50 transition-colors group cursor-pointer">
            <UploadCloud className="w-8 h-8 text-slate-300 group-hover:text-indigo-400 mb-2" />
            <span className="text-[10px] font-bold text-slate-500 group-hover:text-indigo-600">
              UPLOAD SIGNED UNDERTAKING
            </span>
          </div>
        </div>
      </div>
    )}
  </div>
);

export default VisaTab;
