import React, { useState, useEffect } from "react";
import {
  User,
  Mail,
  MapPin,
  Calendar,
  HeartPulse,
  ShieldAlert,
  Phone,
  Lock,
  Save,
  ArrowLeft,
  Utensils,
  Camera,
  FileText,
  Loader2,
} from "lucide-react";
import { Link } from "react-router-dom";

const EditProfile = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    dob: "",
    gender: "",
    category: "",
    country: "",
    pranth: "",
    currentResponsibility: "",
    mobileNumber: "",
    whatsappNumber: "",
    emergencyContactName: "",
    emergencyMobileNumber: "",
    emergencyRelation: "",
    hasFoodPreference: "No",
    foodPreference: "",
    medicalNotes: "",
  });

  const fetchUserData = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/profile`,
        {
          method: "GET",
          credentials: "include",
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch profile data");
      }

      const data = await response.json();

      setFormData({
        fullName: data.fullName || "",
        email: data.email || "",
        dob: data.dob || "",
        gender: data.gender || "",
        category: data.category || "",
        country: data.country || "",
        pranth: data.pranth || "",
        currentResponsibility: data.currentResponsibility || "",
        mobileNumber: data.mobileNumber || "",
        whatsappNumber: data.whatsappNumber || "",
        emergencyContactName: data.emergencyContactName || "",
        emergencyMobileNumber: data.emergencyMobileNumber || "",
        emergencyRelation: data.emergencyRelation || "",
        hasFoodPreference:
          data.foodPreference && data.foodPreference !== "None" ? "Yes" : "No",
        foodPreference:
          data.foodPreference === "None" ? "" : data.foodPreference,
        medicalNotes: data.medicalNotes || "",
      });

      if (data.profilePhotoUrl) {
        setPhotoPreview(data.profilePhotoUrl);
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

    if (name === "mobileNumber" || name === "whatsappNumber") {
      sanitizedValue = value.replace(/[^0-9]/g, "").slice(0, 15);
    } else if (name === "emergencyMobileNumber") {
      let temp = value.replace(/[^0-9+]/g, "");
      if (temp.includes("+")) {
        const hasLeadingPlus = temp.startsWith("+");
        const digitsOnly = temp.replace(/\+/g, "");
        temp = hasLeadingPlus ? "+" + digitsOnly : digitsOnly;
      }
      sanitizedValue = temp.slice(0, 16);
    } else if (
      [
        "currentResponsibility",
        "emergencyContactName",
        "emergencyRelation",
        "foodPreference",
      ].includes(name)
    ) {
      sanitizedValue = value.replace(/[^a-zA-Z\s]/g, "");
    }

    setFormData((prev) => ({ ...prev, [name]: sanitizedValue }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (
      formData.mobileNumber.length < 7 ||
      formData.whatsappNumber.length < 7
    ) {
      alert("Mobile and WhatsApp numbers must be at least 7 digits long.");
      return;
    }

    setIsSaving(true);

    try {
      const payload = new FormData();
      console.log("payload:", payload);

      payload.append("mobileNumber", formData.mobileNumber);
      payload.append("whatsappNumber", formData.whatsappNumber);
      payload.append("currentResponsibility", formData.currentResponsibility);
      payload.append("emergencyMobileNumber", formData.emergencyMobileNumber);
      payload.append("emergencyContactName", formData.emergencyContactName);
      payload.append("emergencyRelation", formData.emergencyRelation);
      payload.append("hasFoodPreference", formData.hasFoodPreference);
      payload.append("remarks", ""); // or connect later to UI

      const foodVal =
        formData.hasFoodPreference === "No" ? "None" : formData.foodPreference;
      payload.append("foodPreference", foodVal);

      payload.append("medicalNotes", formData.medicalNotes);

      if (photoFile) {
        payload.append("profilePhoto", photoFile);
      }

      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/profile/update`,
        {
          method: "POST",
          credentials: "include", // 🔥 REQUIRED
          body: payload,
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update profile");
      }

      alert("Profile updated successfully!");
      navigate("/dashboard");
    } catch (err) {
      console.error("Submission Error:", err);
      alert(`Error: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };
  const handlePhotoChange = (e) => {
    const file = e.target.files[0];

    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("File size must be less than 2MB");

        return;
      }

      setPhotoFile(file);

      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-4" />
        <p className="text-slate-500 font-medium">Loading your profile...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-red-100 text-center max-w-md">
          <ShieldAlert className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Fetch Error</h2>
          <p className="text-slate-500 mb-6">{error}</p>
          <button
            onClick={() => fetchUserData()}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold"
          >
            Try Again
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
          <button className="p-2.5 bg-white rounded-xl shadow-sm border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-200 transition-all">
            <Link to="/dashboard">
              <ArrowLeft size={20} />
            </Link>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Edit Profile</h1>
            <p className="text-sm text-slate-500">
              Update your contact details, photo, and preferences.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        >
          {/* ========================================== */}
          {/* 🔒 LEFT COLUMN: LOCKED BASIC DETAILS */}
          {/* ========================================== */}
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

          {/* ========================================== */}
          {/* ✍️ RIGHT COLUMN: EDITABLE FIELDS */}
          {/* ========================================== */}
          <div className="lg:col-span-2 space-y-6">
            {/* 📸 Profile Photo Upload Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col sm:flex-row items-center gap-6">
              {/* 📸 Profile Photo Container (Non-Interactive) */}
              <div className="shrink-0">
                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-md bg-slate-100 flex items-center justify-center">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={40} className="text-slate-300" />
                  )}
                </div>
              </div>

              {/* ℹ️ Info Section (No Buttons/Inputs) */}
              <div className="text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-2 mb-1">
                  <h3 className="text-lg font-bold text-slate-800">
                    Profile Photo
                  </h3>
                  <Lock size={14} className="text-slate-300" />{" "}
                  {/* Visual cue for locked status */}
                </div>
                <p className="text-sm text-slate-500">
                  Your profile photo is verified. To update your photo, please
                  contact the
                  <span className="font-semibold text-slate-700 ml-1">
                    Helpdesk
                  </span>
                  .
                </p>
              </div>
            </div>

            {/* 📞 Contact Info & Responsibility Card */}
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
                />
                <InputField
                  label="WhatsApp Number"
                  name="whatsappNumber"
                  type="tel"
                  value={formData.whatsappNumber}
                  onChange={handleChange}
                  icon={<Phone size={16} />}
                />

                <div className="md:col-span-2">
                  <InputField
                    label="Current Responsibility"
                    name="currentResponsibility"
                    value={formData.currentResponsibility}
                    onChange={handleChange}
                    placeholder="Letters and spaces only"
                    icon={<FileText size={16} />}
                  />
                </div>
              </div>
            </div>

            {/* 🚨 Emergency Contact Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
              <SectionHeader
                icon={<ShieldAlert size={20} />}
                title="Emergency Contact"
                color="text-orange-600"
                bg="bg-orange-50"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputField
                  label="Contact Name"
                  name="emergencyContactName"
                  value={formData.emergencyContactName}
                  onChange={handleChange}
                  placeholder="Name of relative/friend"
                />
                <InputField
                  label="Relationship"
                  name="emergencyRelation"
                  value={formData.emergencyRelation}
                  onChange={handleChange}
                  placeholder="e.g. Spouse, Father"
                />
                <div className="md:col-span-2">
                  <InputField
                    label="Emergency Phone"
                    name="emergencyMobileNumber"
                    value={formData.emergencyMobileNumber}
                    onChange={handleChange}
                    placeholder="e.g. +919876543210"
                    icon={<Phone size={16} />}
                  />
                </div>
              </div>
            </div>

            {/* ❤️ Preferences Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
              <SectionHeader
                icon={<HeartPulse size={20} />}
                title="Health & Preferences"
                color="text-rose-600"
                bg="bg-rose-50"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 🥦 Left: Yes/No Dropdown */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">
                    Specific Food Preference?
                  </label>
                  <div className="relative">
                    <Utensils
                      className="absolute left-3 top-3 text-slate-400"
                      size={16}
                    />
                    <select
                      name="hasFoodPreference"
                      value={formData.hasFoodPreference}
                      onChange={handleChange}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all appearance-none"
                    >
                      <option value="No">No</option>
                      <option value="Yes">Yes</option>
                    </select>
                  </div>
                </div>

                {/* 🥦 Right: Text Input (Only shows if 'Yes' is selected) */}
                {formData.hasFoodPreference === "Yes" ? (
                  <InputField
                    label="Please Specify"
                    name="foodPreference"
                    value={formData.foodPreference}
                    onChange={handleChange}
                    icon={<Utensils size={16} />}
                    placeholder="e.g. Jain, Vegan, Gluten-Free"
                    required
                  />
                ) : (
                  // Invisible placeholder to keep the grid perfectly aligned if "No"
                  <div className="hidden md:block"></div>
                )}

                {/* 📝 Full Width: Medical Notes */}
                <div className="md:col-span-2 space-y-1.5 mt-1">
                  <label className="text-sm font-medium text-slate-700">
                    Medical Notes / Allergies
                  </label>
                  <textarea
                    name="medicalNotes"
                    value={formData.medicalNotes}
                    onChange={handleChange}
                    placeholder="Please list any specific food allergies, daily medications, or medical conditions..."
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all min-h-[100px] resize-y text-sm placeholder:text-slate-400"
                  />
                </div>

                {/* ℹ️ Full Width Bottom: Info Banner */}
                <div className="md:col-span-2 bg-rose-50 border border-rose-100 rounded-xl p-4 flex items-start gap-3 mt-2">
                  <HeartPulse
                    className="text-rose-500 shrink-0 mt-0.5"
                    size={18}
                  />
                  <div>
                    <h4 className="text-xs font-bold text-rose-800 uppercase tracking-wider mb-1">
                      Your Wellbeing
                    </h4>
                    <p className="text-xs text-rose-700 leading-relaxed">
                      Your dietary and health needs are important to us. Please
                      be accurate so our event catering and medical teams can
                      prepare accordingly in case of an emergency.
                    </p>
                  </div>
                </div>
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

// --- Sub-Components ---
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
        type="text"
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className={`w-full ${icon ? "pl-10" : "pl-4"} pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400`}
      />
    </div>
  </div>
);

export default EditProfile;
