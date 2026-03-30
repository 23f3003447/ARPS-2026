import React, { useState } from "react";
import {
  Users,
  Plus,
  X,
  Upload,
  Save,
  FileText,
  Calendar,
  User as UserIcon,
} from "lucide-react";

const INITIAL_FORM_STATE = {
  full_name: "",
  dob: "",
  gender: "",
  medical_notes: "",
  food_preference: "",
  remarks: "",
  passport_number: "",
  date_of_issue: "",
  date_of_expiry: "",
  place_of_issue: "",
  passport_pdf: null,
};

const AccompanyView = () => {
  // ==========================================
  // DUMMY DATA INJECTION
  // ==========================================
  const [accompanyingList, setAccompanyingList] = useState([
    {
      id: 1,
      full_name: "Smriti Sharma",
      dob: "1985-08-14",
      gender: "Female",
      food_preference: "Strictly Vegetarian",
      medical_notes: "Allergic to peanuts",
      remarks: "Wife",
    },
    {
      id: 2,
      full_name: "Aarav Sharma",
      dob: "2010-05-22",
      gender: "Male",
      food_preference: "",
      medical_notes: "",
      remarks: "Son",
    },
  ]);

  // Hardcoded to true to display the passport UI block
  const [isPassportRequired] = useState(true);

  // Form UI State
  const [showAddForm, setShowAddForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);

  // Handle Input Changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle File Upload Simulation
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData((prev) => ({ ...prev, passport_pdf: file }));
    }
  };

  // Submit Simulation
  const handleSubmit = (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Simulate a 600ms network request to test the loading state
    setTimeout(() => {
      const newPerson = {
        id: Math.random(),
        full_name: formData.full_name,
        dob: formData.dob,
        gender: formData.gender,
        food_preference: formData.food_preference,
        medical_notes: formData.medical_notes,
        remarks: formData.remarks,
      };

      setAccompanyingList((prev) => [...prev, newPerson]);
      setFormData(INITIAL_FORM_STATE);
      setShowAddForm(false);
      setIsSubmitting(false);
    }, 600);
  };

  return (
    <div className="animate-fadeIn pb-10 font-sans m-10">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Users className="text-blue-600" /> Accompanying Persons
        </h2>
        <p className="text-slate-500 mt-1">
          Manage details for family members or staff traveling with you.
        </p>
      </div>

      {/* Existing Members Grid */}
      {accompanyingList.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {accompanyingList.map((person) => (
            <div
              key={person.id}
              className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-5"
            >
              <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center shrink-0">
                <UserIcon size={24} />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-slate-900 text-lg">
                  {person.full_name}
                </h4>
                <div className="flex flex-wrap gap-x-4 gap-y-2 mt-2 text-sm text-slate-600">
                  <span className="flex items-center gap-1">
                    <Calendar size={14} /> {person.dob}
                  </span>
                  <span className="flex items-center gap-1">
                    <UserIcon size={14} /> {person.gender}
                  </span>
                </div>

                {(person.food_preference || person.medical_notes) && (
                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                    {person.food_preference && (
                      <p className="text-sm">
                        <span className="font-semibold text-slate-700">
                          Food:
                        </span>{" "}
                        {person.food_preference}
                      </p>
                    )}
                    {person.medical_notes && (
                      <p className="text-sm">
                        <span className="font-semibold text-slate-700">
                          Medical:
                        </span>{" "}
                        {person.medical_notes}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-10 text-center mb-8">
          <Users size={40} className="mx-auto text-slate-400 mb-3" />
          <h3 className="text-lg font-semibold text-slate-700">
            No Accompanying Persons
          </h3>
          <p className="text-slate-500 text-sm mt-1">
            You have not added anyone to travel with you yet.
          </p>
        </div>
      )}

      {/* Add New Person Section */}
      {!showAddForm ? (
        <button
          onClick={() => setShowAddForm(true)}
          className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium py-3 px-6 rounded-lg transition-colors shadow-sm"
        >
          <Plus size={18} />
          Add Accompanying Person
        </button>
      ) : (
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
            <h3 className="font-bold text-slate-900 text-lg">
              New Accompanying Person
            </h3>
            <button
              onClick={() => setShowAddForm(false)}
              className="text-slate-400 hover:text-red-500 transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6">
            {/* Standard Info Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  type="text"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleChange}
                  className="w-full text-sm rounded-md border border-slate-300 p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  placeholder="As per official ID"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Date of Birth <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  type="date"
                  name="dob"
                  value={formData.dob}
                  onChange={handleChange}
                  className="w-full text-sm rounded-md border border-slate-300 p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Gender <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="w-full text-sm rounded-md border border-slate-300 p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white"
                >
                  <option value="" disabled>
                    Select Gender
                  </option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {/* Logistics Info Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Food Preference
                </label>
                <input
                  type="text"
                  name="food_preference"
                  value={formData.food_preference}
                  onChange={handleChange}
                  className="w-full text-sm rounded-md border border-slate-300 p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  placeholder="e.g., Vegetarian, Vegan, Gluten-Free"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Remarks
                </label>
                <input
                  type="text"
                  name="remarks"
                  value={formData.remarks}
                  onChange={handleChange}
                  className="w-full text-sm rounded-md border border-slate-300 p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  placeholder="Any additional context..."
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Medical Notes
                </label>
                <textarea
                  name="medical_notes"
                  value={formData.medical_notes}
                  onChange={handleChange}
                  rows="2"
                  className="w-full text-sm rounded-md border border-slate-300 p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none"
                  placeholder="List any allergies or medical conditions..."
                ></textarea>
              </div>
            </div>

            {/* Conditional Passport Section */}
            {isPassportRequired && (
              <div className="mt-8 pt-6 border-t border-slate-200">
                <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <FileText className="text-blue-500" size={18} /> Passport
                  Details
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      Passport Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      type="text"
                      name="passport_number"
                      value={formData.passport_number}
                      onChange={handleChange}
                      className="w-full text-sm rounded-md border border-slate-300 p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      Date of Issue <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      type="date"
                      name="date_of_issue"
                      value={formData.date_of_issue}
                      onChange={handleChange}
                      className="w-full text-sm rounded-md border border-slate-300 p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      Date of Expiry <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      type="date"
                      name="date_of_expiry"
                      value={formData.date_of_expiry}
                      onChange={handleChange}
                      className="w-full text-sm rounded-md border border-slate-300 p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      Place of Issue <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      type="text"
                      name="place_of_issue"
                      value={formData.place_of_issue}
                      onChange={handleChange}
                      className="w-full text-sm rounded-md border border-slate-300 p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      Upload Passport (PDF/Image){" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <label className="flex items-center justify-center w-full h-11 px-4 transition bg-white border-2 border-slate-300 border-dashed rounded-md appearance-none cursor-pointer hover:border-blue-400 focus:outline-none">
                      <span className="flex items-center space-x-2 text-sm text-slate-600">
                        <Upload size={16} />
                        <span className="font-medium text-slate-600">
                          {formData.passport_pdf
                            ? formData.passport_pdf.name
                            : "Click to attach file"}
                        </span>
                      </span>
                      <input
                        required
                        type="file"
                        name="passport_pdf"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="hidden"
                        onChange={handleFileChange}
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Actions */}
            <div className="mt-8 flex items-center justify-end gap-3 pt-6 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <Save size={18} />
                )}
                {isSubmitting ? "Saving..." : "Save Record"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AccompanyView;
