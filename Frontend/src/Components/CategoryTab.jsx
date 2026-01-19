const CategoryTab = ({ formData, handleInputChange, errors }) => (
  <div className="space-y-6 animate-in fade-in">
    <h2 className="text-2xl font-bold text-slate-800">
      1. Participant Category & Eligibility
    </h2>
    <div className="bg-indigo-50 p-6 rounded-2xl border border-indigo-100">
      <label className="block text-sm font-bold text-indigo-900 mb-2">
        Sibirarthi Category *
      </label>
      <select
        name="category"
        value={formData.category}
        onChange={handleInputChange}
        className="w-full rounded-xl border-slate-200 p-3 bg-white border outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <option value="">-- Select --</option>
        <option>Pranth Level Karyakarta</option>
        <option>Arab Region Level Karyakarta</option>
        <option>Viswa Vibhag Level Karyakarta</option>
        <option>Karyakarta from Bharat</option>
        <option>Other (CRG Approval Required)</option>
      </select>
      {errors.category && (
        <p className="text-red-500 text-[10px] mt-1 font-bold italic">
          {errors.category}
        </p>
      )}
      {formData.category.includes("Other") && (
        <p className="mt-3 text-amber-600 text-xs font-bold bg-amber-50 p-2 rounded">
          ERP Rule: Approval required for "Other" category[cite: 22].
        </p>
      )}
    </div>
  </div>
);
export default CategoryTab;
