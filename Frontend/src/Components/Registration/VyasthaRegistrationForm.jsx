import React, { useState } from "react";
import {
  User,
  Mail,
  Lock,
  Phone,
  Users,
  MapPin,
  Camera,
  HeartPulse,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  EyeOff,
  Eye,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

const VyasthaRegistrationForm = () => {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    mobileCode: "+968",
    mobileNumber: "",
    whatsappCode: "+968",
    whatsappNumber: "",
    bhag: "",
    vibhag: "",
    yoga: "",
    photo: null,
  });

  // Change the variable name to reflect reality: Vibhag maps to many Bhags
  const vibhagMapping = {
    "Ruwi Vibhag": ["Wadi kabir", "Ruwi", "Amerat"],
    "Ghala Vibhag": ["Alkuwair", "Ghubra", "Ghala", "Al Ansab"],
    "Seeb Vibhag": ["Mawelah", "Seeb"],
    "Barka Vibhag": ["Barka", "Musanna"],
    "Sohar Vibhag": ["Sohar", "Liwa", "Buraimi"],
    "Nizwa Vibhag": ["Ibri", "Nizwa", "Haima"],
    "Sur Vibhag": ["Ibra", "Jalan", "Sur"],
  };
  const COUNTRY_CODES = [
    { code: "+971", country: "UAE" },
    { code: "+973", country: "Bahrain" },
    { code: "+20", country: "Egypt" },
    { code: "+966", country: "KSA" },
    { code: "+965", country: "Kuwait" },
    { code: "+968", country: "Oman" },
    { code: "+974", country: "Qatar" },
    { code: "+91", country: "India" },
    { code: "+1", country: "USA" },
    { code: "+44", country: "UK" },
  ];
  const [photoPreview, setPhotoPreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [message, setMessage] = useState({ type: "", text: "" });
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    let processedValue = value;
    setErrors((prev) => ({ ...prev, [name]: null })); // Clear error on change

    // 1. Full Name: Uppercase, only letters and spaces
    if (name === "fullName") {
      processedValue = value.toUpperCase().replace(/[^A-Z\s]/g, "");
    }

    // 2. Phone Numbers: Only digits
    if (name === "mobileNumber" || name === "whatsappNumber") {
      processedValue = value.replace(/\D/g, "");
    }

    // 3. Yoga: Only Alphabets and spaces
    if (name === "yoga") {
      processedValue = value.replace(/[^a-zA-Z\s]/g, "");
    }
    if (name === "password") {
      processedValue = value.replace(/\s/g, "");
    }

    setFormData((prev) => ({ ...prev, [name]: processedValue }));

    // Clear specific error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];

    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setErrors((prev) => ({
          ...prev,
          photo: "Photo size must be less than 2MB",
        }));
        e.target.value = null;
        return;
      }

      if (!allowedTypes.includes(file.type)) {
        setErrors((prev) => ({
          ...prev,
          photo: "Only JPG, JPEG, and PNG allowed",
        }));
        e.target.value = null;
        return;
      }

      setErrors((prev) => ({ ...prev, photo: null }));
      setFormData((prev) => ({ ...prev, photo: file }));
      const reader = new FileReader();
      reader.onloadend = () => setPhotoPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const validateForm = () => {
    let newErrors = {};

    // 1. Check for Required Fields first
    // We check every key in formData to ensure it's not empty
    Object.keys(formData).forEach((key) => {
      if (!formData[key]) {
        newErrors[key] = "This field is required";
      }
    });

    // 2. Specific Validation (Only if the field isn't already empty)
    // Email Check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }
    if (formData.password && formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters long";
    }

    // Mobile Number Length Check
    if (
      formData.mobileNumber &&
      (formData.mobileNumber.length < 7 || formData.mobileNumber.length > 15)
    ) {
      newErrors.mobileNumber = "Mobile Number must be between 7 and 15 digits";
    }
    if (
      formData.whatsappNumber &&
      (formData.whatsappNumber.length < 7 ||
        formData.whatsappNumber.length > 15)
    ) {
      newErrors.whatsappNumber =
        "Whatsapp Number must be between 7 and 15 digits";
    }

    // Photo Check (handled specifically since it's an object/file)
    if (!formData.photo) {
      newErrors.photo = "Profile photo is required";
    }

    setErrors(newErrors);

    // Return true only if the error object is empty
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    // 1. Run validation
    if (!validateForm()) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setMessage({
        type: "error",
        text: "Please correct the highlighted errors.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // 2. Initialize FormData
      const data = new FormData();

      // 3. Append all text fields
      Object.keys(formData).forEach((key) => {
        if (key !== "photo") {
          data.append(key, formData[key]);
        }
      });

      // 4. Append the binary photo file
      if (formData.photo) {
        data.append("photo", formData.photo);
      }
      // This will print every key and value currently inside the FormData
      for (let [key, value] of data.entries()) {
        console.log(`${key}:`, value);
      }

      // 5. Send to Backend
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/volunteer/register`,
        {
          method: "POST",
          credentials: "include",
          body: data, // No 'Content-Type' header! Fetch sets it automatically for FormData
        },
      );

      const result = await response.json();

      if (response.ok) {
        setMessage({
          type: "success",
          text: "Registration successful! Pending admin approval.",
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
        setTimeout(() => {
          setMessage({ type: "", text: "" });
          navigate("/login", { replace: true }); // Redirect to login after successful registration
          // Optional: Clear form or redirect
        }, 2000);
        // Optional: Clear form or redirect
      } else {
        setMessage({
          type: "error",
          text: result.detail || "Registration failed.",
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: "Network error. Please try again later.",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans py-12 px-4 md:px-6">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-600 text-white rounded-2xl shadow-xl shadow-indigo-100 mb-4">
            <Users size={32} />
          </div>
          <h1 className="text-3xl font-bold text-slate-800">
            Volunteer Enrollment
          </h1>
          <p className="text-slate-500 mt-2">
            Join the ARPS 2026 workforce and serve with excellence.
          </p>
          {message.text && (
            <div
              className={`mt-6 p-4 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 ${message.type === "success" ? "bg-emerald-50 text-emerald-800 border border-emerald-100" : "bg-red-50 text-red-800 border border-red-100"}`}
            >
              {message.type === "success" ? (
                <CheckCircle2 className="text-emerald-500" />
              ) : (
                <AlertCircle className="text-red-500" />
              )}
              <p className="text-sm font-medium">{message.text}</p>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 md:p-10 space-y-10">
              {/* 1. BASIC IDENTITY */}
              <section>
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                    <User size={20} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Basic Identity
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">
                      Full Name *
                    </label>
                    <div className="relative">
                      <User
                        className={`absolute left-3 top-3 ${errors.fullName ? "text-red-400" : "text-slate-400"}`}
                        size={18}
                      />
                      <input
                        type="text"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleChange}
                        className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 border rounded-xl outline-none transition-all ${
                          errors.fullName
                            ? "border-red-500 ring-4 ring-red-50"
                            : "border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"
                        }`}
                        placeholder="JOHN DOE"
                      />
                    </div>
                    {errors.fullName && (
                      <p className="text-xs text-red-500 font-medium mt-1">
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">
                      Email Address *
                    </label>
                    <div className="relative">
                      <Mail
                        className={`absolute left-3 top-3 ${errors.email ? "text-red-400" : "text-slate-400"}`}
                        size={18}
                      />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 border rounded-xl outline-none transition-all ${
                          errors.email
                            ? "border-red-500 ring-4 ring-red-50"
                            : "border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"
                        }`}
                        placeholder="name@company.com"
                      />
                    </div>
                    {errors.email && (
                      <p className="text-xs text-red-500 font-medium mt-1">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">
                      Password *
                    </label>
                    <div className="relative group">
                      <Lock
                        className={`absolute left-3 top-3 ${errors.password ? "text-red-400" : "text-slate-400"}`}
                        size={18}
                      />

                      <input
                        type={showPassword ? "text" : "password"} // Dynamic type switching
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        className={`w-full pl-10 pr-12 py-2.5 bg-slate-50 border rounded-xl outline-none transition-all ${
                          errors.password
                            ? "border-red-500 ring-4 ring-red-50"
                            : "border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"
                        }`}
                        placeholder="••••••••"
                      />

                      {/* --- EYE BUTTON --- */}
                      <button
                        type="button" // Critical: prevents form submission on click
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-indigo-600 transition-colors"
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>

                    {errors.password && (
                      <p className="text-xs text-red-500 font-medium mt-1">
                        {errors.password}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* 2. COMMUNICATION */}
              <section>
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                    <Phone size={20} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Communication
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">
                      Mobile Number *
                    </label>
                    <div className="flex gap-2">
                      {/* --- COUNTRY CODE SELECTOR --- */}
                      <div className="relative shrink-0">
                        <select
                          name="mobileCode"
                          value={formData.mobileCode}
                          onChange={handleChange}
                          className="w-35 h-full pl-3 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none appearance-none text-sm font-medium text-slate-700 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all cursor-pointer"
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option key={`${c.code}-wa`} value={c.code}>
                              {c.country} ({c.code})
                            </option>
                          ))}
                        </select>
                        {/* Custom Chevron for Select */}
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M19 9l-7 7-7-7"
                            />
                          </svg>
                        </div>
                      </div>

                      {/* --- PHONE NUMBER INPUT --- */}
                      <div className="flex-1">
                        <input
                          type="tel"
                          name="mobileNumber"
                          value={formData.mobileNumber}
                          onChange={handleChange}
                          className={`w-full px-4 py-2.5 bg-slate-50 border rounded-xl outline-none transition-all placeholder:text-slate-400 text-slate-700 ${
                            errors.mobileNumber
                              ? "border-red-500 ring-4 ring-red-50"
                              : "border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"
                          }`}
                          placeholder="98765 43210"
                        />
                      </div>
                    </div>

                    {/* Error Message */}
                    {errors.mobileNumber && (
                      <p className="text-xs text-red-500 font-medium mt-1 ml-1">
                        {errors.mobileNumber}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">
                      WhatsApp Number *
                    </label>
                    <div className="flex gap-2">
                      {/* --- COUNTRY CODE SELECTOR --- */}
                      <div className="relative shrink-0">
                        <select
                          name="whatsappCode"
                          value={formData.whatsappCode}
                          onChange={handleChange}
                          className="w-35 h-full pl-3 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none appearance-none text-sm font-medium text-slate-700 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all cursor-pointer"
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option key={`${c.code}-wa`} value={c.code}>
                              {c.country} ({c.code})
                            </option>
                          ))}
                        </select>
                        {/* Custom Chevron for Select */}
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M19 9l-7 7-7-7"
                            />
                          </svg>
                        </div>
                      </div>

                      {/* --- PHONE NUMBER INPUT --- */}
                      <div className="flex-1">
                        <input
                          type="tel"
                          name="whatsappNumber"
                          value={formData.whatsappNumber}
                          onChange={handleChange}
                          className={`w-full px-4 py-2.5 bg-slate-50 border rounded-xl outline-none transition-all placeholder:text-slate-400 text-slate-700 ${
                            errors.whatsappNumber
                              ? "border-red-500 ring-4 ring-red-50"
                              : "border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"
                          }`}
                          placeholder="98765 43210"
                        />
                      </div>
                    </div>

                    {/* Error Message */}
                    {errors.whatsappNumber && (
                      <p className="text-xs text-red-500 font-medium mt-1 ml-1">
                        {errors.whatsappNumber}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* 3. ORGANIZATION DETAILS */}
              <section>
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                    <MapPin size={20} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Organization Details
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {/* 1. VIBHAG SELECTOR (Pick this first) */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">
                      Vibhag *
                    </label>
                    <div className="relative">
                      <select
                        name="vibhag"
                        value={formData.vibhag}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            vibhag: e.target.value,
                            bhag: "", // Reset bhag when vibhag changes
                          })
                        }
                        className={`w-full px-4 py-2.5 bg-slate-50 border rounded-xl outline-none appearance-none ${
                          errors.vibhag ? "border-red-500" : "border-slate-200"
                        }`}
                      >
                        <option value="">Select Vibhag</option>
                        {Object.keys(vibhagMapping).map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                    {errors.vibhag && (
                      <p className="text-xs text-red-500 mt-1">
                        {errors.vibhag}
                      </p>
                    )}
                  </div>

                  {/* 2. BHAG SELECTOR (Dependent on Vibhag) */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">
                      Bhag *
                    </label>
                    <div className="relative">
                      <select
                        name="bhag"
                        disabled={!formData.vibhag}
                        value={formData.bhag}
                        onChange={handleChange}
                        className={`w-full px-4 py-2.5 border rounded-xl outline-none appearance-none ${
                          !formData.vibhag ? "bg-slate-200" : "bg-slate-50"
                        } ${errors.bhag ? "border-red-500" : "border-slate-200"}`}
                      >
                        <option value="">Select Bhag</option>
                        {formData.vibhag &&
                          vibhagMapping[formData.vibhag].map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                      </select>
                    </div>
                    {errors.bhag && (
                      <p className="text-xs text-red-500 mt-1">{errors.bhag}</p>
                    )}
                  </div>

                  {/* 3. YOGA INPUT */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">
                      Yoga
                    </label>
                    <input
                      type="text"
                      name="yoga"
                      value={formData.yoga}
                      onChange={handleChange}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none"
                      placeholder="Enter Yoga"
                    />
                  </div>
                </div>
              </section>

              {/* 4. PHOTO UPLOAD */}
              <section className="pt-4 border-t border-slate-100">
                <div className="flex flex-col md:flex-row items-center gap-8">
                  <div className="relative group text-center">
                    <div
                      className={`w-32 h-32 bg-slate-100 rounded-2xl border-2 border-dashed flex items-center justify-center overflow-hidden transition-all ${errors.photo ? "border-red-500" : "border-slate-300 group-hover:border-indigo-400"}`}
                    >
                      {photoPreview ? (
                        <img
                          src={photoPreview}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Camera size={32} className="text-slate-400" />
                      )}
                    </div>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png"
                      onChange={handlePhotoChange}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    {errors.photo && (
                      <p className="text-[10px] text-red-500 font-bold mt-2">
                        {errors.photo}
                      </p>
                    )}
                  </div>
                  <div className="flex-1 text-center md:text-left">
                    <h3 className="text-base font-bold text-slate-800">
                      Profile Photo *
                    </h3>
                    <p className="text-sm text-slate-500 mt-1 max-w-sm">
                      Upload a clear headshot (Max 2MB, JPG/PNG/JPEG).
                    </p>
                  </div>
                </div>
              </section>
            </div>

            <div className="bg-slate-50 p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-slate-200">
              <div className="flex items-start gap-3">
                <HeartPulse size={16} className="text-indigo-500 mt-1" />
                <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                  By registering, you agree to serve with dedication during ARPS
                  2026.
                </p>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full md:w-auto px-10 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg transition-all active:scale-95 disabled:opacity-70"
              >
                {isSubmitting ? (
                  "Enrolling..."
                ) : (
                  <span className="flex items-center gap-2">
                    Complete Registration <ArrowRight size={18} />
                  </span>
                )}
              </button>
            </div>
          </div>
        </form>

        <p className="text-center mt-8 text-slate-500 text-sm">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-indigo-600 font-bold hover:underline"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default VyasthaRegistrationForm;
