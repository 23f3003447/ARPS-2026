import React, { useState } from "react";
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
} from "lucide-react";
import { Link } from "react-router-dom";
import { useDialog } from "../context/DialogContext";

const EditProfile = ({ onBack, userData }) => {
  const { showAlert } = useDialog();
  const [formData, setFormData] = useState({
    // --- LOCKED FIELDS (From Registration - Read Only) ---
    fullName: userData?.fullName || "Rajesh Sharma",
    email: userData?.email || "rajesh.sharma@example.com",
    dob: userData?.dob || "1990-05-15",
    gender: userData?.gender || "Male",
    category: userData?.category || "Arab Region",
    country: userData?.country || "United Arab Emirates (UAE)",
    pranth: userData?.pranth || "UAE Utharam",
    passportNumber: userData?.passportNumber || "A12345678",

    // --- EDITABLE FIELDS (User can change these) ---
    currentResponsibility:
      userData?.currentResponsibility || "Testing Coordinator",
    mobileNumber: userData?.mobileNumber || "+971 501234567",
    whatsappNumber: userData?.whatsappNumber || "+971 501234567",

    emergencyContactName: userData?.emergencyContactName || "",
    emergencyContactPhone: userData?.emergencyContactPhone || "",
    emergencyRelation: userData?.emergencyRelation || "",

    // NEW: Yes/No Logic for Food Preference
    hasFoodPreference: userData?.hasFoodPreference || "No",
    foodPreference: userData?.foodPreference || "", // Starts empty for them to type

    medicalNotes: userData?.medicalNotes || "",
  });

  // State for Profile Photo
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(
    userData?.profilePhotoUrl || null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      e.target.value = "";

      await showAlert("File size must be less than 2MB.", {
        title: "Invalid file size",
        type: "warning",
      });

      return;
    }

    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);

    const payload = new FormData();

    // Append fields
    Object.keys(formData).forEach((key) => {
      // If they selected "No" for food preference, send "None"
      if (key === "foodPreference" && formData.hasFoodPreference === "No") {
        payload.append(key, "None");
      } else {
        payload.append(key, formData[key]);
      }
    });

    if (photoFile) {
      payload.append("profilePhoto", photoFile);
    }

    setTimeout(async () => {
      setIsSaving(false);

      await showAlert("Profile updated successfully!", {
        title: "Profile updated",
        type: "success",
        confirmText: "Done",
      });

      if (onBack) onBack();
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* 🔙 HEADER */}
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
              <div className="relative group shrink-0">
                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-md bg-slate-100 flex items-center justify-center">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Profile Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={40} className="text-slate-300" />
                  )}
                </div>
                <label className="absolute inset-0 bg-black/50 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  <Camera size={24} className="text-white mb-1" />
                  <span className="text-[10px] text-white font-semibold">
                    Change
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg, image/png, image/jpg"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                </label>
              </div>
              <div className="text-center sm:text-left">
                <h3 className="text-lg font-bold text-slate-800">
                  Profile Photo
                </h3>
                <p className="text-sm text-slate-500 mb-4">
                  Recommended size: 500x500px. JPG or PNG only (Max 2MB).
                </p>
                <label className="text-sm font-semibold text-blue-600 bg-blue-50 px-5 py-2.5 rounded-xl cursor-pointer hover:bg-blue-100 transition-colors inline-flex items-center gap-2">
                  <Camera size={16} /> Select New Image
                  <input
                    type="file"
                    accept="image/jpeg, image/png, image/jpg"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                </label>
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
                  required
                />
                <InputField
                  label="Relationship"
                  name="emergencyRelation"
                  value={formData.emergencyRelation}
                  onChange={handleChange}
                  placeholder="e.g. Spouse, Father"
                  required
                />
                <div className="md:col-span-2">
                  <InputField
                    label="Emergency Phone"
                    name="emergencyContactPhone"
                    value={formData.emergencyContactPhone}
                    onChange={handleChange}
                    icon={<Phone size={16} />}
                    placeholder="+971..."
                    required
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
