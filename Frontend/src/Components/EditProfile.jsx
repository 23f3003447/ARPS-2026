import React, { useState, useEffect } from "react";
import {
  User,
  Phone,
  Lock,
  Save,
  ArrowLeft,
  Utensils,
  Camera,
  FileText,
  ShieldAlert,
  HeartPulse,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { Link } from "react-router-dom";

// --- Skeleton Component (Matches UI Layout) ---
const SkeletonLoader = () => (
  <div className="max-w-5xl mx-auto animate-pulse">
    <div className="flex items-center gap-4 mb-8">
      <div className="w-10 h-10 bg-slate-200 rounded-xl" />
      <div className="space-y-2">
        <div className="h-6 w-32 bg-slate-200 rounded" />
        <div className="h-4 w-48 bg-slate-200 rounded" />
      </div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1 bg-white rounded-2xl p-6 border border-slate-100 space-y-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="h-3 w-16 bg-slate-100 rounded" />
            <div className="h-9 w-full bg-slate-50 rounded-lg" />
          </div>
        ))}
      </div>
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 h-32 flex gap-6 items-center">
          <div className="w-24 h-24 rounded-full bg-slate-200" />
          <div className="flex-1 space-y-3">
            <div className="h-5 w-32 bg-slate-200 rounded" />
            <div className="h-4 w-full bg-slate-100 rounded" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-8 border border-slate-100 h-64" />
      </div>
    </div>
  </div>
);

const EditProfile = ({ onBack }) => {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    dob: "",
    gender: "",
    category: "",
    country: "",
    pranth: "",
    passportNumber: "",
    currentResponsibility: "",
    mobileNumber: "",
    whatsappNumber: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    emergencyRelation: "",
    hasFoodPreference: "No",
    foodPreference: "",
    medicalNotes: "",
  });

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchUserData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/profile`,
        {
          method: "GET",
          credentials: "include", // Include cookies if your backend uses them for sessions
        },
      );
      if (!response.ok) throw new Error("Failed to fetch data");
      const result = await response.json();

      setFormData({
        ...result,
        hasFoodPreference:
          result.foodPreference && result.foodPreference !== "None"
            ? "Yes"
            : "No",
        foodPreference:
          result.foodPreference === "None" ? "" : result.foodPreference,
      });
      if (result.profilePhotoUrl) setPhotoPreview(result.profilePhotoUrl);
    } catch (err) {
      setError("Network error: Unable to retrieve profile information.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUserData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("File size must be less than 2MB");
      return;
    }

    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);

    const payload = new FormData();

    // =========================
    // 📦 BUILD FORM DATA
    // =========================
    payload.append("mobileNumber", formData.mobileNumber);
    payload.append("whatsappNumber", formData.whatsappNumber);
    payload.append("currentResponsibility", formData.currentResponsibility);

    payload.append("emergencyContactName", formData.emergencyContactName);
    payload.append("emergencyContactPhone", formData.emergencyContactPhone);
    payload.append("emergencyRelation", formData.emergencyRelation);

    payload.append(
      "foodPreference",
      formData.hasFoodPreference === "No" ? "None" : formData.foodPreference,
    );

    payload.append("medicalNotes", formData.medicalNotes || "");

    if (photoFile) {
      payload.append("profilePhoto", photoFile);
    }

    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/profile/update`,
        {
          method: "POST",
          body: payload,
          credentials: "include", // ✅ USE COOKIE AUTH ONLY
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Update failed");
      }

      alert(result.message || "Profile updated successfully!");

      if (onBack) onBack();
    } catch (error) {
      alert(error.message || "Something went wrong");
    } finally {
      setIsSaving(false);
    }
  };

  // --- RENDERING LOGIC ---

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 md:p-8">
        <SkeletonLoader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-sm border border-slate-100 p-8 text-center">
          <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">
            Connection Error
          </h2>
          <p className="text-slate-500 text-sm mb-8 leading-relaxed">{error}</p>
          <button
            onClick={fetchUserData}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-blue-700 transition-all"
          >
            <RefreshCw size={18} /> Try Again
          </button>
          <Link
            to="/dashboard"
            className="block mt-4 text-sm text-slate-400 hover:text-slate-600 font-medium"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={onBack}
            className="p-2.5 bg-white rounded-xl shadow-sm border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-200 transition-all"
          >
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
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
              <SectionHeader
                icon={<User size={20} />}
                title="Identity Details"
                subtitle="Verified & Locked"
                locked
              />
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
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            {/* PHOTO SECTION */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col sm:flex-row items-center gap-6">
              <div className="relative group shrink-0">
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
                <label className="absolute inset-0 bg-black/50 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  <Camera size={24} className="text-white" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                </label>
              </div>
              <div className="text-center sm:text-left">
                <h3 className="text-lg font-bold text-slate-800">
                  Profile Photo
                </h3>
                <label className="mt-4 text-sm font-semibold text-blue-600 bg-blue-50 px-5 py-2.5 rounded-xl cursor-pointer hover:bg-blue-100 inline-flex items-center gap-2">
                  <Camera size={16} /> Select New Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                </label>
              </div>
            </div>

            {/* CONTACT & RESPONSIBILITY */}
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
                  value={formData.mobileNumber}
                  onChange={handleChange}
                  icon={<Phone size={16} />}
                />
                <InputField
                  label="WhatsApp Number"
                  name="whatsappNumber"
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
                    icon={<FileText size={16} />}
                  />
                </div>
              </div>
            </div>

            {/* EMERGENCY CONTACT */}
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
                  required
                />
                <InputField
                  label="Relationship"
                  name="emergencyRelation"
                  value={formData.emergencyRelation}
                  onChange={handleChange}
                  required
                />
                <div className="md:col-span-2">
                  <InputField
                    label="Emergency Phone"
                    name="emergencyContactPhone"
                    value={formData.emergencyContactPhone}
                    onChange={handleChange}
                    icon={<Phone size={16} />}
                    required
                  />
                </div>
              </div>
            </div>

            {/* HEALTH & PREFERENCES */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
              <SectionHeader
                icon={<HeartPulse size={20} />}
                title="Health & Preferences"
                color="text-rose-600"
                bg="bg-rose-50"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">
                    Food Preference?
                  </label>
                  <select
                    name="hasFoodPreference"
                    value={formData.hasFoodPreference}
                    onChange={handleChange}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
                {formData.hasFoodPreference === "Yes" && (
                  <InputField
                    label="Please Specify"
                    name="foodPreference"
                    value={formData.foodPreference}
                    onChange={handleChange}
                    icon={<Utensils size={16} />}
                    required
                  />
                )}
                <div className="md:col-span-2">
                  <label className="text-sm font-medium text-slate-700">
                    Medical Notes
                  </label>
                  <textarea
                    name="medicalNotes"
                    value={formData.medicalNotes}
                    onChange={handleChange}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl min-h-[100px]"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pb-10">
              <button
                type="submit"
                disabled={isSaving}
                className="bg-blue-600 text-white px-8 py-3 rounded-xl font-semibold shadow-lg hover:scale-[1.02] flex items-center gap-2 disabled:opacity-70 transition-all"
              >
                {isSaving ? (
                  "Saving..."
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
const SectionHeader = ({
  icon,
  title,
  subtitle,
  color = "text-blue-600",
  bg = "bg-blue-50",
  locked,
}) => (
  <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-50">
    <div className={`p-2 ${bg} ${color} rounded-lg`}>{icon}</div>
    <div>
      <h2 className="text-base font-bold text-slate-800">{title}</h2>
      {subtitle && (
        <p className="text-[10px] text-slate-400 uppercase tracking-wider">
          {subtitle}
        </p>
      )}
    </div>
    {locked && <Lock size={14} className="ml-auto text-slate-300" />}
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
    <label className="text-sm font-medium text-slate-700">
      {label} {required && "*"}
    </label>
    <div className="relative">
      {icon && (
        <div className="absolute left-3 top-3 text-slate-400">{icon}</div>
      )}
      <input
        type="text"
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className={`w-full ${icon ? "pl-10" : "pl-4"} pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all`}
      />
    </div>
  </div>
);

export default EditProfile;
