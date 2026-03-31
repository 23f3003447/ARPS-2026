import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  Plus,
  X,
  Upload,
  Save,
  FileText,
  Calendar,
  User as UserIcon,
  AlertCircle,
  Loader2,
  Trash2,
  Download,
  Image as ImageIcon,
  HeartPulse,
  Utensils,
} from "lucide-react";
import AccompanySkeleton from "./AccompanySkeleton";

const INITIAL_FORM_STATE = {
  full_name: "",
  dob: "",
  gender: "",
  medical_notes: "",
  food_preference: "No",
  remarks: "",
  passport_number: "",
  date_of_issue: "",
  date_of_expiry: "",
  place_of_issue: "",
  photo_file: null,
  passport_pdf: null,
};

const AccompanyView = () => {
  const [accompanyingList, setAccompanyingList] = useState([]);
  const [isVisaRequired, setIsVisaRequired] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // New state to replace window.alert()
  const [actionError, setActionError] = useState(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [formErrors, setFormErrors] = useState({});

  const fetchAccompanyingData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [metaRes, listRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_BACKEND_URL}/accompanying/meta`, {
          credentials: "include",
        }),
        fetch(`${import.meta.env.VITE_BACKEND_URL}/accompanying/list`, {
          credentials: "include",
        }),
      ]);

      if (!metaRes.ok || !listRes.ok)
        throw new Error("Failed to load accompanying details.");

      const metaData = await metaRes.json();
      const listData = await listRes.json();

      setIsVisaRequired(metaData.visa_required || false);
      setAccompanyingList(listData || []);
    } catch (err) {
      console.error(err);
      setError("Unable to load data. Please check your connection.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccompanyingData();
  }, [fetchAccompanyingData]);

  // ==========================================
  // REAL-TIME INPUT FILTERING
  // ==========================================
  const handleChange = (e) => {
    const { name, value } = e.target;
    let processedValue = value;

    if (name === "full_name") {
      processedValue = value.toUpperCase().replace(/[^A-Z\s]/g, "");
    } else if (name === "medical_notes" || name === "remarks") {
      processedValue = value.replace(/[^a-zA-Z\s]/g, "");
    }

    setFormData((prev) => {
      const newData = { ...prev, [name]: processedValue };
      if (name === "food_preference" && processedValue === "No") {
        newData.remarks = "";
      }
      return newData;
    });

    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  // ==========================================
  // FILE VALIDATION (SIZE & TYPE)
  // ==========================================
  const handleFileChange = (e, fieldName) => {
    const file = e.target.files[0];
    if (!file) return;

    const MAX_SIZE = 2 * 1024 * 1024;
    let errorMsg = null;

    if (file.size > MAX_SIZE) {
      errorMsg = "File exceeds maximum size of 2MB.";
    } else {
      if (
        fieldName === "photo_file" &&
        !["image/jpeg", "image/png"].includes(file.type)
      ) {
        errorMsg = "Only .jpg, .jpeg, or .png are allowed.";
      } else if (
        fieldName === "passport_pdf" &&
        file.type !== "application/pdf"
      ) {
        errorMsg = "Only .pdf files are allowed.";
      }
    }

    if (errorMsg) {
      setFormErrors((prev) => ({ ...prev, [fieldName]: errorMsg }));
      e.target.value = null;
      setFormData((prev) => ({ ...prev, [fieldName]: null }));
    } else {
      setFormErrors((prev) => ({ ...prev, [fieldName]: null }));
      setFormData((prev) => ({ ...prev, [fieldName]: file }));
    }
  };

  // ==========================================
  // COMPREHENSIVE CUSTOM VALIDATION
  // ==========================================
  const validateForm = () => {
    const errors = {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!formData.full_name.trim()) errors.full_name = "Full name is required.";
    if (!formData.dob) errors.dob = "Date of birth is required.";
    if (!formData.gender) errors.gender = "Please select a gender.";
    if (!formData.photo_file) errors.photo_file = "Profile photo is required.";

    if (formData.dob) {
      const dobDate = new Date(formData.dob);
      if (dobDate >= today) errors.dob = "Date of birth must be before today.";
    }

    if (formData.food_preference === "Yes" && !formData.remarks.trim()) {
      errors.remarks = "Please specify your dietary requirements.";
    }

    if (isVisaRequired) {
      if (!formData.passport_number.trim())
        errors.passport_number = "Passport number is required.";
      if (!formData.place_of_issue.trim())
        errors.place_of_issue = "Place of issue is required.";
      if (!formData.passport_pdf)
        errors.passport_pdf = "Passport PDF is required.";
      if (!formData.date_of_issue)
        errors.date_of_issue = "Issue date is required.";
      if (!formData.date_of_expiry)
        errors.date_of_expiry = "Expiry date is required.";

      const issueDate = formData.date_of_issue
        ? new Date(formData.date_of_issue)
        : null;
      const expiryDate = formData.date_of_expiry
        ? new Date(formData.date_of_expiry)
        : null;

      if (issueDate && issueDate >= today) {
        errors.date_of_issue = "Issue date must be before today.";
      }
      if (expiryDate && expiryDate <= today) {
        errors.date_of_expiry = "Expiry date must be after today.";
      }
      if (issueDate && expiryDate && issueDate >= expiryDate) {
        errors.date_of_issue = "Issue date must be before expiry date.";
        errors.date_of_expiry = "Expiry date must be after issue date.";
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setActionError(null); // Clear previous errors

    if (!validateForm()) {
      document
        .getElementById("accompany-form-container")
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    setIsSubmitting(true);

    try {
      const submitData = new FormData();

      submitData.append("fullName", formData.full_name);
      submitData.append("dob", formData.dob);
      submitData.append("gender", formData.gender);

      if (formData.medical_notes)
        submitData.append("medicalNotes", formData.medical_notes);

      if (formData.food_preference === "Yes") {
        submitData.append("foodPreference", "Yes");
        if (formData.remarks) submitData.append("remarks", formData.remarks);
      } else {
        submitData.append("foodPreference", "No");
      }

      if (formData.photo_file)
        submitData.append("photoFile", formData.photo_file);

      if (isVisaRequired) {
        submitData.append("passportNumber", formData.passport_number);
        submitData.append("dateOfIssue", formData.date_of_issue);
        submitData.append("dateOfExpiry", formData.date_of_expiry);
        submitData.append("placeOfIssue", formData.place_of_issue);
        submitData.append("passportFile", formData.passport_pdf);
      }

      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/accompanying/add`,
        {
          method: "POST",
          credentials: "include",
          body: submitData,
        },
      );

      if (!res.ok) {
        const errData = await res.json();
        window.scrollTo({ top: 0, behavior: "smooth" });
        throw new Error(errData.detail || "Failed to add person.");
      }

      await fetchAccompanyingData();
      setFormData(INITIAL_FORM_STATE);
      setShowAddForm(false);
    } catch (err) {
      setActionError("Error adding accompanying person: " + err.message);
      window.scrollTo({ top: 0, behavior: "smooth" });

      document
        .getElementById("action-error-banner")
        ?.scrollIntoView({ behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getVisaStatusStyle = (status) => {
    switch (status) {
      case "Uploaded":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Pending":
        return "bg-amber-50 text-amber-700 border-amber-200";
      default:
        return "bg-slate-50 text-slate-600 border-slate-200";
    }
  };

  const getDownloadUrl = (filePath) => {
    if (!filePath) return "#";
    const fileName = filePath.split("/").pop();
    return `${import.meta.env.VITE_BACKEND_URL}/accompanying/download-visa/${fileName}`;
  };

  if (isLoading) return <AccompanySkeleton />;

  if (error) {
    return (
      <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center gap-3 m-10">
        <AlertCircle size={20} />
        <p className="font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn pb-12 font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
      {/* Global Action Error Banner */}
      {actionError && (
        <div
          id="action-error-banner"
          className="mb-6 bg-red-50 border border-red-200 text-red-800 px-5 py-4 rounded-xl flex items-start justify-between shadow-sm animate-fadeIn"
        >
          <div className="flex items-center gap-3">
            <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-600" />
            <p className="font-medium text-sm">{actionError}</p>
          </div>
          <button
            onClick={() => setActionError(null)}
            className="text-red-400 hover:text-red-700 transition-colors"
          >
            <X size={20} />
          </button>
        </div>
      )}

      {/* HEADER */}
      <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="text-blue-600" size={32} /> Accompanying Persons
          </h2>
          <p className="text-slate-500 mt-2 text-lg">
            Manage travel details for your family members or support staff.
          </p>
        </div>

        {!showAddForm && (
          <button
            onClick={() => {
              setActionError(null);
              setShowAddForm(true);
            }}
            className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-6 rounded-xl transition-all shadow-sm hover:shadow active:scale-[0.98]"
          >
            <Plus size={18} /> Add New Person
          </button>
        )}
      </div>

      {/* MEMBERS GRID */}
      {accompanyingList.length > 0 && !showAddForm ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mb-10">
          {accompanyingList.map((person) => (
            <div
              key={person.id}
              className={`bg-white rounded-2xl border ${deletingId === person.id ? "border-red-200 opacity-50 scale-95" : "border-slate-200"} shadow-sm hover:shadow-md transition-all duration-200 flex flex-col relative group overflow-hidden`}
            >
              <div className="p-6 relative z-10 flex-1 flex flex-col">
                {/* Profile Block */}
                <div className="flex items-center gap-4 mb-5">
                  <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shrink-0 border-4 border-white shadow-sm overflow-hidden">
                    {person.photo ? (
                      <img
                        src={`${import.meta.env.VITE_BACKEND_URL}/${person.photo}`}
                        alt={person.full_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UserIcon size={28} />
                    )}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-slate-900 text-lg leading-tight pr-6">
                      {person.full_name}
                    </h4>
                    <p className="text-sm font-mono text-slate-500 mt-0.5">
                      {person.badge_id}
                    </p>
                  </div>

                  {/* Delete Button */}
                  <button
                    onClick={() => handleDelete(person.id)}
                    disabled={deletingId === person.id}
                    className="p-2 bg-slate-50 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors self-start"
                    title="Remove person"
                  >
                    {deletingId === person.id ? (
                      <Loader2
                        size={16}
                        className="animate-spin text-red-500"
                      />
                    ) : (
                      <Trash2 size={16} />
                    )}
                  </button>
                </div>

                {/* Details Block */}
                <div className="space-y-3 mb-6 flex-1">
                  <div className="flex items-center text-sm text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <Calendar
                      size={16}
                      className="text-slate-400 mr-3 shrink-0"
                    />
                    <span className="font-medium">{person.dob || "N/A"}</span>
                  </div>
                  <div className="flex items-center text-sm text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <UserIcon
                      size={16}
                      className="text-slate-400 mr-3 shrink-0"
                    />
                    <span className="font-medium">
                      {person.gender || "N/A"}
                    </span>
                  </div>
                </div>

                {/* Footer / Visa Status */}
                <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Visa Status:
                    </span>
                    <span
                      className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-lg border ${getVisaStatusStyle(person.visa_status)}`}
                    >
                      {person.visa_status === "---"
                        ? "NO VISA REQ."
                        : person.visa_status}
                    </span>
                  </div>

                  {person.visa_file && (
                    <a
                      href={getDownloadUrl(person.visa_file)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white py-2 px-4 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
                    >
                      <Download size={14} /> PDF
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        !showAddForm && (
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center mb-10">
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto shadow-sm border border-slate-100 mb-4">
              <Users size={32} className="text-slate-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-700">
              No Accompanying Persons
            </h3>
            <p className="text-slate-500 text-base mt-2 max-w-md mx-auto">
              You haven't added anyone yet. Click the button above to register a
              family member or staff.
            </p>
          </div>
        )
      )}

      {/* ===================================== */}
      {/* ADD NEW PERSON FORM                   */}
      {/* ===================================== */}
      {showAddForm && (
        <div
          id="accompany-form-container"
          className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden transform transition-all duration-300"
        >
          <div className="bg-slate-900 px-8 py-5 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-white text-xl">
                Register Accompanying Person
              </h3>
              <p className="text-slate-400 text-sm mt-1">
                Please fill in all required fields carefully.
              </p>
            </div>
            <button
              onClick={() => {
                setShowAddForm(false);
                setActionError(null);
              }}
              className="text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 p-2 rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {Object.keys(formErrors).length > 0 && (
            <div className="bg-red-50 border-b border-red-100 px-8 py-4 flex items-start gap-3">
              <AlertCircle size={20} className="text-red-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm text-red-800 font-bold">
                  Please correct the following errors:
                </p>
                <ul className="text-sm text-red-600 mt-1 list-disc list-inside pl-1">
                  {Object.values(formErrors)
                    .filter(Boolean)
                    .map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                </ul>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="p-8">
            {/* SECTION: PERSONAL INFO */}
            <div className="mb-10">
              <h4 className="text-base font-bold text-slate-800 mb-5 flex items-center gap-2 pb-2 border-b border-slate-100">
                <UserIcon size={18} className="text-blue-500" /> Personal
                Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleChange}
                    className={`w-full text-base rounded-xl border p-3 outline-none focus:ring-2 transition-all uppercase ${formErrors.full_name ? "border-red-300 focus:ring-red-200 bg-red-50/50" : "border-slate-200 focus:border-blue-500 focus:ring-blue-100 bg-slate-50 hover:bg-white focus:bg-white"}`}
                    placeholder="E.g. JOHN DOE"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Date of Birth <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="dob"
                    value={formData.dob}
                    onChange={handleChange}
                    className={`w-full text-base rounded-xl border p-3 outline-none focus:ring-2 transition-all ${formErrors.dob ? "border-red-300 focus:ring-red-200 bg-red-50/50 text-red-900" : "border-slate-200 focus:border-blue-500 focus:ring-blue-100 bg-slate-50 hover:bg-white focus:bg-white text-slate-700"}`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Gender <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className={`w-full text-base rounded-xl border p-3 outline-none focus:ring-2 transition-all ${formErrors.gender ? "border-red-300 focus:ring-red-200 bg-red-50/50 text-red-900" : "border-slate-200 focus:border-blue-500 focus:ring-blue-100 bg-slate-50 hover:bg-white focus:bg-white text-slate-700"}`}
                  >
                    <option value="" disabled>
                      Select Gender
                    </option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>
            </div>

            {/* SECTION: LOGISTICS & HEALTH */}
            <div className="mb-10 bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <h4 className="text-base font-bold text-slate-800 mb-5 flex items-center gap-2 pb-2 border-b border-slate-200">
                <HeartPulse size={18} className="text-rose-500" /> Health &
                Dietary Needs
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-1">
                    <Utensils size={14} /> Special Diet?
                  </label>
                  <select
                    name="food_preference"
                    value={formData.food_preference}
                    onChange={handleChange}
                    className="w-full text-base rounded-xl border border-slate-200 p-3 outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-100 bg-white"
                  >
                    <option value="No">No special requirements</option>
                    <option value="Yes">Yes, specify below</option>
                  </select>
                </div>

                {formData.food_preference === "Yes" && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Dietary Specifics <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="remarks"
                      value={formData.remarks}
                      onChange={handleChange}
                      className={`w-full text-base rounded-xl border p-3 outline-none focus:ring-2 transition-all ${formErrors.remarks ? "border-red-300 focus:ring-red-200 bg-red-50/50" : "border-slate-200 focus:border-blue-500 focus:ring-blue-100 bg-white"}`}
                      placeholder="e.g. Jain, Vegan, Gluten-Free..."
                    />
                  </div>
                )}

                <div className="md:col-span-3 mt-2">
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Medical Notes (Optional)
                  </label>
                  <textarea
                    name="medical_notes"
                    value={formData.medical_notes}
                    onChange={handleChange}
                    rows="2"
                    className="w-full text-base rounded-xl border border-slate-200 p-3 outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-100 bg-white resize-none"
                    placeholder="List any allergies, medications, or conditions..."
                  ></textarea>
                </div>
              </div>
            </div>

            {/* SECTION: PASSPORT (CONDITIONAL) */}
            {isVisaRequired && (
              <div className="mb-10 bg-blue-50/30 p-6 rounded-2xl border border-blue-100">
                <h4 className="text-base font-bold text-slate-800 mb-5 flex items-center gap-2 pb-2 border-b border-blue-200">
                  <FileText className="text-blue-600" size={18} /> Official
                  Passport Details
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Passport Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="passport_number"
                      value={formData.passport_number}
                      onChange={handleChange}
                      className={`w-full text-base rounded-xl border p-3 outline-none focus:ring-2 font-mono uppercase transition-all ${formErrors.passport_number ? "border-red-300 focus:ring-red-200 bg-red-50/50" : "border-blue-200 focus:border-blue-500 focus:ring-blue-100 bg-white"}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Date of Issue <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="date_of_issue"
                      value={formData.date_of_issue}
                      onChange={handleChange}
                      className={`w-full text-base rounded-xl border p-3 outline-none focus:ring-2 transition-all ${formErrors.date_of_issue ? "border-red-300 focus:ring-red-200 bg-red-50/50" : "border-blue-200 focus:border-blue-500 focus:ring-blue-100 bg-white"}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Date of Expiry <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="date_of_expiry"
                      value={formData.date_of_expiry}
                      onChange={handleChange}
                      className={`w-full text-base rounded-xl border p-3 outline-none focus:ring-2 transition-all ${formErrors.date_of_expiry ? "border-red-300 focus:ring-red-200 bg-red-50/50" : "border-blue-200 focus:border-blue-500 focus:ring-blue-100 bg-white"}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Place of Issue <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="place_of_issue"
                      value={formData.place_of_issue}
                      onChange={handleChange}
                      className={`w-full text-base rounded-xl border p-3 outline-none focus:ring-2 transition-all ${formErrors.place_of_issue ? "border-red-300 focus:ring-red-200 bg-red-50/50" : "border-blue-200 focus:border-blue-500 focus:ring-blue-100 bg-white"}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Scanned Copy (PDF, max 2MB){" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <label
                      className={`flex items-center justify-center w-full h-[52px] px-4 transition bg-white border-2 border-dashed rounded-xl appearance-none cursor-pointer focus:outline-none ${formErrors.passport_pdf ? "border-red-300 text-red-500 hover:border-red-400 bg-red-50/50" : "border-blue-200 hover:border-blue-400"}`}
                    >
                      <span className="flex items-center space-x-2 text-sm">
                        <Upload
                          size={18}
                          className={
                            formErrors.passport_pdf
                              ? "text-red-500"
                              : "text-blue-500"
                          }
                        />
                        <span
                          className={`font-bold truncate max-w-[250px] ${formErrors.passport_pdf ? "text-red-600" : formData.passport_pdf ? "text-blue-700" : "text-slate-500"}`}
                        >
                          {formData.passport_pdf
                            ? formData.passport_pdf.name
                            : "Click to select PDF"}
                        </span>
                      </span>
                      <input
                        type="file"
                        accept=".pdf"
                        className="hidden"
                        onChange={(e) => handleFileChange(e, "passport_pdf")}
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION: PROFILE PHOTO */}
            <div className="mb-10">
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Profile Photo (JPG/PNG, max 2MB){" "}
                <span className="text-red-500">*</span>
              </label>
              <label
                className={`flex flex-col items-center justify-center w-full max-w-md h-32 px-4 transition bg-slate-50 border-2 border-dashed rounded-2xl appearance-none cursor-pointer focus:outline-none group ${formErrors.photo_file ? "border-red-300 text-red-500 hover:border-red-400 bg-red-50/50" : "border-slate-300 hover:border-blue-400 hover:bg-blue-50/30"}`}
              >
                <ImageIcon
                  size={28}
                  className={`mb-2 ${formErrors.photo_file ? "text-red-400" : "text-slate-400 group-hover:text-blue-500"}`}
                />
                <span
                  className={`font-bold text-sm truncate max-w-xs ${formErrors.photo_file ? "text-red-600" : formData.photo_file ? "text-blue-700" : "text-slate-500"}`}
                >
                  {formData.photo_file
                    ? formData.photo_file.name
                    : "Upload passport-sized photo"}
                </span>
                {!formData.photo_file && !formErrors.photo_file && (
                  <span className="text-xs text-slate-400 mt-1">
                    Click to browse files
                  </span>
                )}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => handleFileChange(e, "photo_file")}
                />
              </label>
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex items-center justify-end gap-4 pt-8 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setFormErrors({});
                  setActionError(null);
                }}
                className="px-6 py-3 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  Object.keys(formErrors).some((k) => formErrors[k] !== null)
                }
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-md"
              >
                {isSubmitting ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Save size={18} />
                )}
                {isSubmitting ? "Saving Record..." : "Confirm & Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AccompanyView;
