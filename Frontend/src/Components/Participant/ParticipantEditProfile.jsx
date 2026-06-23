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

const ParticipantEditProfile = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [profilePhoto, setProfilePhoto] = useState(null);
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
    permanentAddress: "",
    // emergencyContactName: "",
    // emergencyMobileNumber: "",
    // emergencyRelation: "",
    // // hasFoodPreference: "No",
    // foodPreference: "",
    // medicalNotes: "",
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
        permanentAddress: data.permanentAddress || "",
        // emergencyContactName: data.emergencyContactName || "",
        // emergencyMobileNumber: data.emergencyMobileNumber || "",
        // emergencyRelation: data.emergencyRelation || "",
        // // hasFoodPreference:
        // //   data.foodPreference && data.foodPreference !== "None" ? "Yes" : "No",
        // foodPreference:
        //   data.foodPreference === "None" ? "" : data.foodPreference,
        // medicalNotes: data.medicalNotes || "",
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

    if (name === "mobileNumber" || name === "whatsappNumber") {
      sanitizedValue = value.replace(/[^0-9]/g, "").slice(0, 15);
    }
    // else if (name === "emergencyMobileNumber") {
    //   let temp = value.replace(/[^0-9+]/g, "");
    //   if (temp.includes("+")) {
    //     const hasLeadingPlus = temp.startsWith("+");
    //     const digitsOnly = temp.replace(/\+/g, "");
    //     temp = hasLeadingPlus ? "+" + digitsOnly : digitsOnly;
    //   }
    //   sanitizedValue = temp.slice(0, 16);
    // } else if (
    //   [
    //     "currentResponsibility",
    //     "emergencyContactName",
    //     "emergencyRelation",
    //     "foodPreference",
    //   ].includes(name)
    // ) {
    //   sanitizedValue = value.replace(/[^a-zA-Z\s]/g, "");
    // }

    setFormData((prev) => ({ ...prev, [name]: sanitizedValue }));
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

  const handleSave = async (e) => {
    e.preventDefault();
    setError(null);

    if (
      formData.mobileNumber.length < 7 ||
      formData.whatsappNumber.length < 7
    ) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setError("Mobile and WhatsApp numbers must be at least 7 digits long.");
      return;
    }

    setIsSaving(true);

    try {
      const payload = new FormData();

      payload.append("mobileNumber", formData.mobileNumber);
      payload.append("whatsappNumber", formData.whatsappNumber);
      payload.append("currentResponsibility", formData.currentResponsibility);
      payload.append("permanentAddress", formData.permanentAddress);
      if (profilePhoto) {
        payload.append("profilePhoto", profilePhoto);
      }
      // payload.append("emergencyMobileNumber", formData.emergencyMobileNumber);
      // payload.append("emergencyContactName", formData.emergencyContactName);
      // payload.append("emergencyRelation", formData.emergencyRelation);
      // payload.append("hasFoodPreference", formData.hasFoodPreference);

      // const foodVal =
      //   formData.hasFoodPreference === "No" ? "None" : formData.foodPreference;
      // payload.append("foodPreference", foodVal);

      // payload.append("medicalNotes", formData.medicalNotes);
      for (let pair of payload.entries()) {
        console.log(pair[0] + ": " + pair[1]);
      }

      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/profile/update`,
        {
          method: "POST",
          credentials: "include",
          body: payload,
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update profile");
      }

      setMessage("Profile updated successfully!");
      window.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(() => {
        setMessage(null);
        navigate("/dashboard");
      }, 1000);
    } catch (err) {
      setError("Failed to update profile. Please try again.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <ParticipantEditProfileSkeleton />;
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
                          : `${import.meta.env.VITE_BACKEND_URL}/${photoPreview}`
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

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <SectionHeader
                icon={<MapPin size={18} />}
                title="Permanent Address"
                color="text-emerald-600"
                bg="bg-emerald-50"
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

export default ParticipantEditProfile;
