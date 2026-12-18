import { useState, useEffect } from "react";
import {
  User,
  HeartPulse,
  ShieldAlert,
  Phone,
  Lock,
  Save,
  Utensils,
  FileText,
  AlertCircle,
  MapPin,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import ParticipantEditProfileSkeleton from "./ParticipantEditProfileSkeleton";
import { getFileUrl } from "../../utils/fileUrls";

const ParticipantEditProfile = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const [formData, setFormData] = useState({
    // Existing identity details

    fullName: "",
    email: "",
    dob: "",
    gender: "",
    category: "",
    country: "",
    pranth: "",

    // Existing editable details

    currentResponsibility: "",
    mobileNumber: "",
    whatsappNumber: "",
    permanentAddress: "",

    // Emergency Contact

    emergencyContactName: "",
    emergencyMobileNumber: "",
    emergencyRelation: "",

    // Health & Preferences

    hasFoodPreference: "",
    foodPreference: "",
    medicalNotes: "",
  });

  const fetchUserData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/profile`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch profile data");
      }

      const data = await response.json();

      setFormData({
        // Existing identity details

        fullName: data.fullName || "",
        email: data.email || "",
        dob: data.dob || "",
        gender: data.gender || "",
        category: data.category || "",
        country: data.country || "",
        pranth: data.pranth || "",

        // Existing editable details

        currentResponsibility: data.currentResponsibility || "",

        mobileNumber: data.mobileNumber || "",

        whatsappNumber: data.whatsappNumber || "",

        permanentAddress: data.permanentAddress || "",

        // Emergency Contact

        emergencyContactName: data.emergencyContactName || "",

        emergencyMobileNumber: data.emergencyMobileNumber || "",

        emergencyRelation: data.emergencyRelation || "",

        // Health & Preferences

        hasFoodPreference: ["Yes", "No"].includes(data.hasFoodPreference)
          ? data.hasFoodPreference
          : "",

        foodPreference:
          data.hasFoodPreference === "Yes" ? data.foodPreference || "" : "",

        medicalNotes: data.medicalNotes || "",
      });

      if (data.profilePhoto) {
        setPhotoPreview(data.profilePhoto);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };
  useEffect(() => {
    fetchUserData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    let sanitizedValue = value;

    // Mobile and WhatsApp numbers

    if (name === "mobileNumber" || name === "whatsappNumber") {
      sanitizedValue = value.replace(/[^0-9]/g, "").slice(0, 15);
    }

    // Emergency phone number
    // Allow one leading + and up to 15 digits

    if (name === "emergencyMobileNumber") {
      const digits = value.replace(/[^0-9]/g, "").slice(0, 15);

      sanitizedValue = value.startsWith("+") ? `+${digits}` : digits;
    }

    // Current responsibility

    if (name === "currentResponsibility") {
      sanitizedValue = value.replace(/[^A-Za-z\s]/g, "").slice(0, 200);
    }

    // Emergency contact name

    if (name === "emergencyContactName") {
      sanitizedValue = value.slice(0, 200);
    }

    // Emergency relationship

    if (name === "emergencyRelation") {
      sanitizedValue = value.slice(0, 100);
    }

    // Food preference

    if (name === "foodPreference") {
      sanitizedValue = value.slice(0, 200);
    }

    // Medical notes

    if (name === "medicalNotes") {
      sanitizedValue = value.slice(0, 2000);
    }

    // Permanent address

    if (name === "permanentAddress") {
      sanitizedValue = value.slice(0, 500);
    }

    // Clear food preference when No is selected

    if (name === "hasFoodPreference") {
      setFormData((prev) => ({
        ...prev,

        hasFoodPreference: value,

        foodPreference: value === "Yes" ? prev.foodPreference : "",
      }));

      setFieldErrors((prev) => ({
        ...prev,
        hasFoodPreference: null,
        foodPreference: null,
      }));

      return;
    }

    // Update individual field

    setFormData((prev) => ({
      ...prev,
      [name]: sanitizedValue,
    }));

    // Clear field-specific validation error

    setFieldErrors((prev) => ({
      ...prev,
      [name]: null,
    }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file");
      return;
    }

    setProfilePhoto(file);

    // instant preview
    setPhotoPreview(URL.createObjectURL(file));
  };

  const validateProfile = () => {
    const newErrors = {};

    // ==========================================
    // EXISTING CONTACT DETAILS
    // ==========================================

    if (!/^[0-9]{7,15}$/.test(formData.mobileNumber)) {
      newErrors.mobileNumber = "Mobile number must contain 7 to 15 digits.";
    }

    if (!/^[0-9]{7,15}$/.test(formData.whatsappNumber)) {
      newErrors.whatsappNumber = "WhatsApp number must contain 7 to 15 digits.";
    }

    if (!formData.currentResponsibility.trim()) {
      newErrors.currentResponsibility = "Current responsibility is required.";
    } else if (!/^[A-Za-z\s]+$/.test(formData.currentResponsibility.trim())) {
      newErrors.currentResponsibility = "Only letters and spaces are allowed.";
    } else if (formData.currentResponsibility.length > 200) {
      newErrors.currentResponsibility =
        "Responsibility cannot exceed 200 characters.";
    }

    if (!formData.permanentAddress.trim()) {
      newErrors.permanentAddress = "Permanent address is required.";
    } else if (formData.permanentAddress.length > 500) {
      newErrors.permanentAddress = "Address cannot exceed 500 characters.";
    }

    // ==========================================
    // EMERGENCY CONTACT NAME
    // ==========================================

    if (!formData.emergencyContactName.trim()) {
      newErrors.emergencyContactName = "Emergency contact name is required.";
    } else if (formData.emergencyContactName.length > 200) {
      newErrors.emergencyContactName =
        "Contact name cannot exceed 200 characters.";
    }

    // ==========================================
    // EMERGENCY RELATIONSHIP
    // ==========================================

    if (!formData.emergencyRelation.trim()) {
      newErrors.emergencyRelation = "Relationship is required.";
    } else if (formData.emergencyRelation.length > 100) {
      newErrors.emergencyRelation =
        "Relationship cannot exceed 100 characters.";
    }

    // ==========================================
    // EMERGENCY PHONE
    // ==========================================

    if (!formData.emergencyMobileNumber.trim()) {
      newErrors.emergencyMobileNumber = "Emergency phone number is required.";
    } else if (!/^\+[1-9][0-9]{6,14}$/.test(formData.emergencyMobileNumber)) {
      newErrors.emergencyMobileNumber =
        "Enter a valid international phone number with country code.";
    }

    // ==========================================
    // FOOD PREFERENCE
    // ==========================================

    if (!["Yes", "No"].includes(formData.hasFoodPreference)) {
      newErrors.hasFoodPreference = "Please select Yes or No.";
    }

    if (formData.hasFoodPreference === "Yes") {
      if (!formData.foodPreference.trim()) {
        newErrors.foodPreference = "Please specify your food preference.";
      } else if (formData.foodPreference.length > 200) {
        newErrors.foodPreference =
          "Food preference cannot exceed 200 characters.";
      }
    }

    // ==========================================
    // MEDICAL NOTES
    // ==========================================

    if (formData.medicalNotes.length > 2000) {
      newErrors.medicalNotes = "Medical notes cannot exceed 2000 characters.";
    }

    setFieldErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (isSaving || isLoading) return;

    setError(null);
    setMessage(null);

    // ==========================================
    // VALIDATE PROFILE
    // ==========================================

    if (!validateProfile()) {
      setError("Please complete all required fields correctly.");

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      return;
    }

    setIsSaving(true);

    let saveSucceeded = false;

    try {
      const payload = new FormData();

      // ==========================================
      // EXISTING CONTACT DETAILS
      // ==========================================

      payload.append("mobileNumber", formData.mobileNumber);

      payload.append("whatsappNumber", formData.whatsappNumber);

      payload.append(
        "currentResponsibility",
        formData.currentResponsibility.trim(),
      );

      payload.append("permanentAddress", formData.permanentAddress.trim());

      // ==========================================
      // EMERGENCY CONTACT
      // ==========================================

      payload.append(
        "emergencyContactName",
        formData.emergencyContactName.trim(),
      );

      payload.append("emergencyRelation", formData.emergencyRelation.trim());

      payload.append(
        "emergencyMobileNumber",
        formData.emergencyMobileNumber.trim(),
      );

      // ==========================================
      // HEALTH AND PREFERENCES
      // ==========================================

      payload.append("hasFoodPreference", formData.hasFoodPreference);

      payload.append(
        "foodPreference",
        formData.hasFoodPreference === "Yes"
          ? formData.foodPreference.trim()
          : "",
      );

      payload.append("medicalNotes", formData.medicalNotes.trim());

      // ==========================================
      // PROFILE PHOTO
      // ==========================================

      if (profilePhoto) {
        payload.append("profilePhoto", profilePhoto);
      }

      // ==========================================
      // API REQUEST
      // ==========================================

      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/profile/update`,
        {
          method: "POST",
          credentials: "include",
          body: payload,
        },
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        let errorMessage = "Failed to update profile.";

        if (typeof result.detail === "string") {
          errorMessage = result.detail;
        } else if (Array.isArray(result.detail)) {
          errorMessage = result.detail.map((item) => item.msg).join(", ");
        } else if (result.detail?.message) {
          errorMessage = result.detail.message;
        }

        throw new Error(errorMessage);
      }

      saveSucceeded = true;

      setMessage("Profile updated successfully!");

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      setTimeout(() => {
        navigate("/dashboard");
      }, 1000);
    } catch (err) {
      setError(err.message || "Failed to update profile. Please try again.");

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } finally {
      if (!saveSucceeded) {
        setIsSaving(false);
      }
    }
  };

  if (isLoading) {
    return <ParticipantEditProfileSkeleton />;
  }

  if (!formData.email) {
    return (
      <div
        className="min-h-screen bg-slate-50
      flex items-center justify-center p-6"
      >
        <div
          className="bg-white border rounded-2xl
        shadow-sm p-8 text-center max-w-md"
        >
          <AlertCircle size={36} className="text-red-500 mx-auto mb-4" />

          <h2
            className="text-lg font-bold
          text-slate-800"
          >
            Unable to load profile
          </h2>

          <p className="text-sm text-slate-500 mt-2">
            {error || "Please try loading your profile again."}
          </p>

          <button
            type="button"
            onClick={fetchUserData}
            className="mt-5 bg-blue-600 hover:bg-blue-700
            text-white px-5 py-2.5 rounded-xl"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* 🔙 HEADER */}
        <div className="flex items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Edit Profile</h1>
            <p className="text-sm text-slate-500">
              Update your contact details, photo, and preferences.
            </p>
          </div>
        </div>

        <div>
          {message && (
            <div className="mb-6 flex items-start gap-3 bg-green-50 border border-green-200 text-green-800 px-5 py-4 rounded-xl shadow-sm animate-fade-in">
              {/* Icon */}
              <div className="mt-0.5">
                <svg
                  className="w-5 h-5 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>

              {/* Text */}
              <div className="flex-1 text-sm font-medium">{message}</div>

              {/* Optional Close Button */}
              <button
                onClick={() => setMessage(null)}
                className="text-green-500 hover:text-green-700"
              >
                ✕
              </button>
            </div>
          )}
          {error && (
            <div className="mb-6 flex items-start gap-3 bg-red-50 border border-red-200 text-red-800 px-5 py-4 rounded-xl shadow-sm">
              <div className="mt-0.5">
                <AlertCircle className="w-5 h-5 text-red-600" />
              </div>

              <div className="flex-1 text-sm font-medium">{error}</div>

              <button
                onClick={() => setError(null)}
                className="text-red-500 hover:text-red-700"
              >
                ✕
              </button>
            </div>
          )}
        </div>

        <form
          onSubmit={handleSave}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        >
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-50">
                <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                  <User size={20} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-800">
                    Identity Details
                  </h2>
                  <p className="text-xs text-slate-400">Verified & Locked</p>
                </div>
                <Lock size={14} className="ml-auto text-slate-300" />
              </div>

              <div className="space-y-4">
                <LockedField label="Full Name" value={formData.fullName} />
                <LockedField label="Email Address" value={formData.email} />
                <LockedField label="Date of Birth" value={formData.dob} />
                <LockedField label="Gender" value={formData.gender} />
                <LockedField label="Country" value={formData.country} />
                <LockedField label="Pranth" value={formData.pranth} />
                <LockedField label="Category" value={formData.category} />
                <LockedField label="Passport No." value="••••••••" />
              </div>

              <div className="mt-6 bg-blue-50 p-3 rounded-lg flex gap-3">
                <ShieldAlert className="text-blue-600 shrink-0" size={18} />
                <p className="text-xs text-blue-700 leading-relaxed">
                  To change these details, please contact the{" "}
                  <strong>Helpdesk</strong> or your{" "}
                  <strong>Pranth Coordinator</strong>.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col sm:flex-row items-center gap-6">
              <div className="shrink-0">
                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-md bg-slate-100 flex items-center justify-center">
                  {photoPreview ? (
                    <img
                      src={
                        photoPreview?.startsWith("blob:")
                          ? photoPreview
                          : getFileUrl(photoPreview)
                      }
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={40} className="text-slate-300" />
                  )}
                </div>
              </div>
              <div className="text-center sm:text-left">
                <h3 className="text-lg font-bold text-slate-800 mb-2">
                  Profile Photo
                </h3>

                <label
                  className="
    inline-block 
    cursor-pointer 
    bg-blue-600 
    text-white 
    px-4 
    py-2 
    rounded-lg
    text-sm
    hover:bg-blue-700
  "
                >
                  Change Photo
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handlePhotoChange}
                  />
                </label>

                <p className="text-xs text-slate-400 mt-2">
                  JPG or PNG allowed
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
              <SectionHeader
                icon={<Phone size={20} />}
                title="Contact & Responsibility"
                color="text-indigo-600"
                bg="bg-indigo-50"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputField
                  label="Mobile Number"
                  name="mobileNumber"
                  type="tel"
                  value={formData.mobileNumber}
                  onChange={handleChange}
                  icon={<Phone size={16} />}
                  error={fieldErrors.mobileNumber}
                  maxLength={15}
                  required
                />
                <InputField
                  label="WhatsApp Number"
                  name="whatsappNumber"
                  type="tel"
                  value={formData.whatsappNumber}
                  onChange={handleChange}
                  icon={<Phone size={16} />}
                  error={fieldErrors.whatsappNumber}
                  maxLength={15}
                  required
                />

                <div className="md:col-span-2">
                  <InputField
                    label="Current Responsibility"
                    name="currentResponsibility"
                    value={formData.currentResponsibility}
                    onChange={handleChange}
                    placeholder="Letters and spaces only"
                    icon={<FileText size={16} />}
                    error={fieldErrors.currentResponsibility}
                    maxLength={200}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <SectionHeader
                icon={<MapPin size={18} />}
                title="Permanent Address"
                color="text-emerald-600"
                bg="bg-emerald-50"
                maxLength={500}
                required
              />
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">
                  Full Residential Address
                </label>
                <textarea
                  name="permanentAddress"
                  value={formData.permanentAddress}
                  onChange={handleChange}
                  placeholder="Enter your complete permanent address including city, state, and postal/zip code..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-xs min-h-[90px] resize-y placeholder:text-slate-400"
                />
                {fieldErrors.permanentAddress && (
                  <p className="text-xs text-red-500 mt-1">
                    {fieldErrors.permanentAddress}
                  </p>
                )}
              </div>
            </div>

            {/* ========================================== */}
            {/* EMERGENCY CONTACT */}
            {/* ========================================== */}

            <div
              className="bg-white rounded-2xl shadow-sm
  border border-slate-100 p-6 md:p-8"
            >
              <SectionHeader
                icon={<ShieldAlert size={20} />}
                title="Emergency Contact"
                color="text-orange-600"
                bg="bg-orange-50"
              />

              <div
                className="grid grid-cols-1
    md:grid-cols-2 gap-6"
              >
                {/* EMERGENCY CONTACT NAME */}

                <InputField
                  label="Contact Name"
                  name="emergencyContactName"
                  value={formData.emergencyContactName}
                  onChange={handleChange}
                  placeholder="Name of relative/friend"
                  maxLength={200}
                  error={fieldErrors.emergencyContactName}
                  required
                />

                {/* RELATIONSHIP */}

                <InputField
                  label="Relationship"
                  name="emergencyRelation"
                  value={formData.emergencyRelation}
                  onChange={handleChange}
                  placeholder="e.g. Spouse, Father"
                  maxLength={100}
                  error={fieldErrors.emergencyRelation}
                  required
                />

                {/* EMERGENCY PHONE NUMBER */}

                <div className="md:col-span-2">
                  <InputField
                    label="Emergency Phone"
                    name="emergencyMobileNumber"
                    type="tel"
                    value={formData.emergencyMobileNumber}
                    onChange={handleChange}
                    placeholder="+971..."
                    icon={<Phone size={16} />}
                    maxLength={16}
                    error={fieldErrors.emergencyMobileNumber}
                    required
                  />

                  <p className="text-xs text-slate-400 mt-2">
                    Include the international country calling code.
                  </p>
                </div>
              </div>
            </div>

            {/* ========================================== */}
            {/* HEALTH AND PREFERENCES */}
            {/* ========================================== */}

            <div
              className="bg-white rounded-2xl shadow-sm
  border border-slate-100 p-6 md:p-8"
            >
              <SectionHeader
                icon={<HeartPulse size={20} />}
                title="Health & Preferences"
                color="text-rose-600"
                bg="bg-rose-50"
              />

              <div
                className="grid grid-cols-1
    md:grid-cols-2 gap-6"
              >
                {/* SPECIFIC FOOD PREFERENCE */}

                <div className="space-y-1.5">
                  <label
                    htmlFor="hasFoodPreference"
                    className="text-sm font-medium text-slate-700"
                  >
                    Specific Food Preference?
                    <span className="text-red-500 ml-1">*</span>
                  </label>

                  <div className="relative">
                    <div
                      className="absolute left-3 top-3
          text-slate-400 pointer-events-none"
                    >
                      <Utensils size={16} />
                    </div>

                    <select
                      id="hasFoodPreference"
                      name="hasFoodPreference"
                      value={formData.hasFoodPreference}
                      onChange={handleChange}
                      required
                      className={`w-full pl-10 pr-4 py-2.5
            bg-slate-50 border rounded-xl
            outline-none transition-all
            focus:ring-2 focus:ring-blue-500
            ${
              fieldErrors.hasFoodPreference
                ? "border-red-500 bg-red-50"
                : "border-slate-200"
            }`}
                    >
                      <option value="">Select an option</option>

                      <option value="Yes">Yes</option>

                      <option value="No">No</option>
                    </select>
                  </div>

                  {fieldErrors.hasFoodPreference && (
                    <p className="text-xs text-red-500 mt-1">
                      {fieldErrors.hasFoodPreference}
                    </p>
                  )}
                </div>

                {/* CONDITIONAL FOOD PREFERENCE FIELD */}

                {formData.hasFoodPreference === "Yes" && (
                  <InputField
                    label="Please Specify"
                    name="foodPreference"
                    value={formData.foodPreference}
                    onChange={handleChange}
                    placeholder="e.g. Jain, Vegan, Gluten-Free"
                    icon={<Utensils size={16} />}
                    maxLength={200}
                    error={fieldErrors.foodPreference}
                    required
                  />
                )}

                {/* MEDICAL NOTES AND ALLERGIES */}

                <div className="md:col-span-2 space-y-1.5">
                  <label
                    htmlFor="medicalNotes"
                    className="text-sm font-medium text-slate-700"
                  >
                    Medical Notes / Allergies
                  </label>

                  <textarea
                    id="medicalNotes"
                    name="medicalNotes"
                    value={formData.medicalNotes}
                    onChange={handleChange}
                    maxLength={2000}
                    rows={4}
                    placeholder="Please list any specific food allergies, daily medications, or medical conditions..."
                    className={`w-full p-4 bg-slate-50 border
          rounded-xl outline-none resize-y
          min-h-[110px] text-sm
          placeholder:text-slate-400
          focus:ring-2 focus:ring-blue-500
          ${
            fieldErrors.medicalNotes
              ? "border-red-500 bg-red-50"
              : "border-slate-200"
          }`}
                  />

                  <div
                    className="flex justify-between
        items-center gap-2"
                  >
                    <p className="text-xs text-slate-400">Optional</p>

                    <p className="text-xs text-slate-400">
                      {formData.medicalNotes.length}/2000
                    </p>
                  </div>

                  {fieldErrors.medicalNotes && (
                    <p className="text-xs text-red-500 mt-1">
                      {fieldErrors.medicalNotes}
                    </p>
                  )}
                </div>
              </div>

              {/* WELLBEING INFORMATION */}

              <div
                className="mt-6 bg-rose-50
    border border-rose-100 rounded-xl p-4
    flex items-start gap-3"
              >
                <HeartPulse
                  size={20}
                  className="text-rose-500 shrink-0 mt-0.5"
                />

                <div>
                  <h4
                    className="text-xs font-bold
        text-rose-800 uppercase tracking-wide"
                  >
                    Your Wellbeing
                  </h4>

                  <p
                    className="text-xs text-rose-700
        leading-relaxed mt-1"
                  >
                    Your dietary and health needs are important to us. Please be
                    accurate so our event catering and medical teams can prepare
                    accordingly in case of an emergency.
                  </p>
                </div>
              </div>
            </div>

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
                    <Save size={18} /> Save Changes
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

const SectionHeader = ({ icon, title, color, bg }) => (
  <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-50">
    <div className={`p-2 ${bg} ${color} rounded-lg`}>{icon}</div>
    <h2 className="text-lg font-bold text-slate-800">{title}</h2>
  </div>
);

const LockedField = ({ label, value }) => (
  <div>
    <label className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1 block">
      {label}
    </label>
    <div className="text-sm font-medium text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border border-slate-100 truncate">
      {value}
    </div>
  </div>
);

const InputField = ({
  label,
  name,
  value,
  onChange,
  icon,
  placeholder,
  required = false,
  type = "text",
  maxLength,
  error,
}) => (
  <div className="space-y-1.5">
    <label
      htmlFor={name}
      className="text-sm font-medium
        text-slate-700 flex items-center gap-1"
    >
      {label}

      {required && <span className="text-red-500">*</span>}
    </label>

    <div className="relative group">
      {icon && (
        <div
          className="absolute left-3 top-3
          text-slate-400 pointer-events-none
          group-focus-within:text-blue-500
          transition-colors"
        >
          {icon}
        </div>
      )}

      <input
        id={name}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        maxLength={maxLength}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        className={`w-full
          ${icon ? "pl-10" : "pl-4"}
          pr-4 py-2.5
          border rounded-xl
          outline-none transition-all
          placeholder:text-slate-400
          focus:ring-2 focus:ring-blue-500
          ${
            error ? "border-red-500 bg-red-50" : "border-slate-200 bg-slate-50"
          }`}
      />
    </div>

    {error && (
      <p id={`${name}-error`} className="text-xs text-red-500 mt-1">
        {error}
      </p>
    )}
  </div>
);

export default ParticipantEditProfile;
