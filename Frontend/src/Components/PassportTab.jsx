import { CreditCard } from "lucide-react";

const PassportTab = ({ formData, handleInputChange, errors }) => (
  <div className="space-y-6 animate-in fade-in">
    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
      <CreditCard className="text-indigo-600" /> 4. Passport Details
    </h2>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="col-span-2 md:col-span-1">
        <label className="text-xs font-bold text-slate-500 uppercase">
          Passport Number *
        </label>
        <input
          name="passportNo"
          value={formData.passportNo}
          onChange={handleInputChange}
          className={`w-full border p-3 rounded-xl ${
            errors.passportNo ? "border-red-500 bg-red-50" : "border-slate-200"
          }`}
          placeholder="Enter Passport No"
        />
        {errors.passportNo && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.passportNo}
          </p>
        )}
      </div>
      <div>
        <label className="text-xs font-bold text-slate-500 uppercase">
          Place of Issue *
        </label>
        <input
          name="passportPlace"
          value={formData.passportPlace}
          onChange={handleInputChange}
          className={`w-full border p-3 rounded-xl ${
            errors.passportPlace
              ? "border-red-500 bg-red-50"
              : "border-slate-200"
          }`}
          placeholder="City/Country"
        />
        {errors.passportPlace && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.passportPlace}
          </p>
        )}
      </div>
      <div>
        <label className="text-xs font-bold text-slate-500 uppercase">
          Date of Issue *
        </label>
        <input
          type="date"
          name="passportIssueDate"
          value={formData.passportIssueDate}
          onChange={handleInputChange}
          className={`w-full border p-3 rounded-xl ${
            errors.passportIssueDate
              ? "border-red-500 bg-red-50"
              : "border-slate-200"
          }`}
        />
        {errors.passportIssueDate && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.passportIssueDate}
          </p>
        )}
      </div>
      <div>
        <label className="text-xs font-bold text-slate-500 uppercase text-indigo-600">
          Date of Expiry *
        </label>
        <input
          type="date"
          name="passportExpiryDate"
          value={formData.passportExpiryDate}
          onChange={handleInputChange}
          className={`w-full border p-3 rounded-xl ${
            errors.passportExpiryDate
              ? "border-red-500 bg-red-50"
              : "border-slate-200"
          }`}
        />
        {errors.passportExpiryDate && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.passportExpiryDate}
          </p>
        )}
        <p className="text-[10px] text-slate-400 mt-1 italic">
          ERP Rule: Expiry must meet minimum validity for visa processing[cite:
          39].
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4">
      <div className="p-4 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center hover:bg-slate-50 transition-colors cursor-pointer">
        <p className="text-xs font-bold text-slate-500 uppercase">
          Passport Front Page *
        </p>
        <span className="text-[10px] text-slate-400">Upload JPG or PDF</span>
      </div>
      <div className="p-4 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center hover:bg-slate-50 transition-colors cursor-pointer">
        <p className="text-xs font-bold text-slate-500 uppercase">
          Passport Back Page *
        </p>
        <span className="text-[10px] text-slate-400">Upload JPG or PDF</span>
      </div>
    </div>
  </div>
);
export default PassportTab;
