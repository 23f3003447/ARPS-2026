import { useState, useEffect } from "react";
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
const API_URL = import.meta.env.VITE_BACKEND_URL;
const VyasthaRegistrationForm = () => {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",

    mobileCode: "",
    mobileNumber: "",

    whatsappCode: "",
    whatsappNumber: "",

    bhag: "",
    vibhag: "",
    yoga: "",

    photo: null,
  });

  // Change the variable name to reflect reality: Vibhag maps to many Bhags
  const [photoPreview, setPhotoPreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [message, setMessage] = useState({ type: "", text: "" });
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();

  // ==========================================
  // DYNAMIC MASTER DATA STATE
  // ==========================================

  const [masterData, setMasterData] = useState({
    vibhags: [],
    bhags: [],
    country_codes: [],
  });

  const [masterDataLoading, setMasterDataLoading] = useState(true);

  const [masterDataError, setMasterDataError] = useState("");

  const [reloadMasterData, setReloadMasterData] = useState(0);

  // ==========================================
  // FETCH REGISTRATION MASTER DATA
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const fetchMasterData = async () => {
      setMasterDataLoading(true);
      setMasterDataError("");

      try {
        const response = await fetch(`${API_URL}/master-data/registration`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to load volunteer registration options.");
        }

        const data = await response.json();

        if (
          !Array.isArray(data.vibhags) ||
          !Array.isArray(data.bhags) ||
          !Array.isArray(data.country_codes)
        ) {
          throw new Error("Invalid registration configuration.");
        }

        setMasterData({
          vibhags: data.vibhags,
          bhags: data.bhags,
          country_codes: data.country_codes,
        });

        setFormData((prev) => {
          const validCodes = new Set(
            data.country_codes.map((item) => item.dial_code),
          );

          const defaultCode = validCodes.has("+968")
            ? "+968"
            : data.country_codes[0]?.dial_code || "";

          const selectedVibhag = data.vibhags.find(
            (item) => item.name === prev.vibhag,
          );

          const selectedBhag = data.bhags.find(
            (item) =>
              item.name === prev.bhag && item.vibhag_id === selectedVibhag?.id,
          );

          return {
            ...prev,

            mobileCode: validCodes.has(prev.mobileCode)
              ? prev.mobileCode
              : defaultCode,

            whatsappCode: validCodes.has(prev.whatsappCode)
              ? prev.whatsappCode
              : defaultCode,

            vibhag: selectedVibhag?.name || "",

            bhag: selectedBhag?.name || "",
          };
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          setMasterDataError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setMasterDataLoading(false);
        }
      }
    };

    fetchMasterData();

    return () => controller.abort();
  }, [reloadMasterData]);

  // ==========================================
  // DYNAMIC DROPDOWN OPTIONS
  // ==========================================

  const vibhagOptions = masterData.vibhags;

  const countryCodes = masterData.country_codes;

  // ==========================================
  // SELECTED VIBHAG
  // ==========================================

  const selectedVibhag = vibhagOptions.find(
    (item) => item.name === formData.vibhag,
  );

  // ==========================================
  // FILTER BHAGS BY SELECTED VIBHAG
  // ==========================================

  const bhagOptions = selectedVibhag
    ? masterData.bhags.filter((item) => item.vibhag_id === selectedVibhag.id)
    : [];

  // ==========================================
  // SELECTED BHAG
  // ==========================================

  const selectedBhag = bhagOptions.find((item) => item.name === formData.bhag);

  const handleChange = (e) => {
    const { name, value } = e.target;

    let processedValue = value;

    // Full name

    if (name === "fullName") {
      processedValue = value
        .toUpperCase()
        .replace(/[^A-Z\s]/g, "")
        .slice(0, 200);
    }

    // Email address

    if (name === "email") {
      processedValue = value.toLowerCase().replace(/\s/g, "");
    }

    // Mobile and WhatsApp numbers

    if (name === "mobileNumber" || name === "whatsappNumber") {
      processedValue = value.replace(/\D/g, "").slice(0, 15);
    }

    // Yoga

    if (name === "yoga") {
      processedValue = value.replace(/[^a-zA-Z\s]/g, "").slice(0, 50);
    }

    // Reset Bhag when Vibhag changes

    if (name === "vibhag") {
      setFormData((prev) => ({
        ...prev,
        vibhag: processedValue,
        bhag: "",
      }));

      setErrors((prev) => ({
        ...prev,
        vibhag: null,
        bhag: null,
      }));

      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: processedValue,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: null,
    }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0] || null;

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];

    let errorMessage = null;

    if (!file) {
      errorMessage = "Profile photo is required";
    } else if (file.size === 0) {
      errorMessage = "Selected photo is empty";
    } else if (file.size > 2 * 1024 * 1024) {
      errorMessage = "Photo size must not exceed 2MB";
    } else if (!allowedTypes.includes(file.type)) {
      errorMessage = "Only JPG, JPEG and PNG files are allowed";
    }

    if (errorMessage) {
      setFormData((prev) => ({
        ...prev,
        photo: null,
      }));

      setPhotoPreview(null);

      setErrors((prev) => ({
        ...prev,
        photo: errorMessage,
      }));

      e.target.value = "";

      return;
    }

    setErrors((prev) => ({
      ...prev,
      photo: null,
    }));

    setFormData((prev) => ({
      ...prev,
      photo: file,
    }));

    setPhotoPreview(null);
  };

  useEffect(() => {
    if (!formData.photo) {
      setPhotoPreview(null);
      return;
    }

    const previewUrl = URL.createObjectURL(formData.photo);

    setPhotoPreview(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [formData.photo]);

  const validateForm = () => {
    const newErrors = {};

    if (masterDataLoading || masterDataError) {
      return false;
    }

    // ==========================================
    // FULL NAME
    // ==========================================

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required";
    } else if (!/^[A-Z\s]+$/.test(formData.fullName)) {
      newErrors.fullName = "Only uppercase letters and spaces are allowed";
    } else if (formData.fullName.length > 200) {
      newErrors.fullName = "Full name cannot exceed 200 characters";
    }

    // ==========================================
    // EMAIL ADDRESS
    // ==========================================

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formData.email.trim()) {
      newErrors.email = "Email address is required";
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address";
    }

    // ==========================================
    // PASSWORD
    // ==========================================

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must contain at least 8 characters";
    } else if (new TextEncoder().encode(formData.password).length > 72) {
      newErrors.password = "Password cannot exceed 72 bytes";
    }

    // ==========================================
    // ACTIVE COUNTRY CALLING CODES
    // ==========================================

    const activeCodes = new Set(countryCodes.map((item) => item.dial_code));

    if (!activeCodes.has(formData.mobileCode)) {
      newErrors.mobileCode = "Please select a valid mobile country code";
    }

    if (!activeCodes.has(formData.whatsappCode)) {
      newErrors.whatsappCode = "Please select a valid WhatsApp country code";
    }

    // ==========================================
    // PHONE NUMBERS
    // ==========================================

    if (!/^\d{7,15}$/.test(formData.mobileNumber)) {
      newErrors.mobileNumber = "Mobile number must contain 7 to 15 digits";
    }

    if (!/^\d{7,15}$/.test(formData.whatsappNumber)) {
      newErrors.whatsappNumber = "WhatsApp number must contain 7 to 15 digits";
    }

    // ==========================================
    // VIBHAG
    // ==========================================

    if (!selectedVibhag) {
      newErrors.vibhag = "Please select a valid Vibhag";
    }

    // ==========================================
    // BHAG
    // ==========================================

    if (!selectedBhag) {
      newErrors.bhag = "Please select a valid Bhag";
    }

    // ==========================================
    // YOGA
    // ==========================================

    if (!formData.yoga.trim()) {
      newErrors.yoga = "Yoga is required";
    } else if (!/^[A-Za-z\s]+$/.test(formData.yoga)) {
      newErrors.yoga = "Only letters and spaces are allowed";
    } else if (formData.yoga.length > 50) {
      newErrors.yoga = "Yoga cannot exceed 50 characters";
    }

    // ==========================================
    // PROFILE PHOTOGRAPH
    // ==========================================

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];

    if (!formData.photo) {
      newErrors.photo = "Profile photo is required";
    } else if (formData.photo.size === 0) {
      newErrors.photo = "Selected photograph is empty";
    } else if (formData.photo.size > 2 * 1024 * 1024) {
      newErrors.photo = "Photo size must not exceed 2MB";
    } else if (!allowedTypes.includes(formData.photo.type)) {
      newErrors.photo = "Only JPG, JPEG and PNG files are allowed";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting || masterDataLoading || masterDataError) {
      return;
    }

    setMessage({
      type: "",
      text: "",
    });

    if (!validateForm()) {
      setMessage({
        type: "error",
        text: "Please correct the highlighted errors.",
      });

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      return;
    }

    setIsSubmitting(true);

    let registrationSucceeded = false;

    try {
      const data = new FormData();

      // ==========================================
      // PERSONAL DETAILS
      // ==========================================

      data.append("fullName", formData.fullName.trim());

      data.append("email", formData.email.trim().toLowerCase());

      data.append("password", formData.password);

      // ==========================================
      // CONTACT DETAILS
      // ==========================================

      data.append("mobileCode", formData.mobileCode);

      data.append("mobileNumber", formData.mobileNumber);

      data.append("whatsappCode", formData.whatsappCode);

      data.append("whatsappNumber", formData.whatsappNumber);

      // ==========================================
      // ORGANIZATION DETAILS
      // ==========================================

      data.append("vibhag", selectedVibhag.name);

      data.append("bhag", selectedBhag.name);

      data.append("yoga", formData.yoga.trim());

      // ==========================================
      // PROFILE PHOTOGRAPH
      // ==========================================

      data.append("photo", formData.photo);

      // ==========================================
      // API REQUEST
      // ==========================================

      const response = await fetch(`${API_URL}/volunteer/register`, {
        method: "POST",
        credentials: "include",
        body: data,
      });

      const result = await response.json().catch(() => ({}));

      if (response.ok) {
        registrationSucceeded = true;

        setMessage({
          type: "success",
          text: "Registration successful! " + "Pending admin approval.",
        });

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });

        setTimeout(() => {
          navigate("/login", {
            replace: true,
          });
        }, 2000);
      } else {
        let errorMessage = "Volunteer registration failed.";

        if (typeof result.detail === "string") {
          errorMessage = result.detail;
        } else if (Array.isArray(result.detail)) {
          errorMessage = result.detail.map((item) => item.msg).join(", ");
        } else if (result.detail?.message) {
          errorMessage = result.detail.message;
        }

        setMessage({
          type: "error",
          text: errorMessage,
        });

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: "Network error. Please try again.",
      });

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } finally {
      if (!registrationSucceeded) {
        setIsSubmitting(false);
      }
    }
  };

  // ==========================================
  // LOADING REGISTRATION CONFIGURATION
  // ==========================================

  if (masterDataLoading) {
    return (
      <div
        className="min-h-screen bg-slate-50
      flex items-center justify-center p-6"
      >
        <div
          className="bg-white rounded-2xl
        shadow-sm border p-8 text-center"
        >
          <div
            className="w-10 h-10 mx-auto mb-4
          border-4 border-slate-200
          border-t-indigo-600 rounded-full
          animate-spin"
          />

          <h2 className="text-lg font-bold text-slate-800">
            Loading Volunteer Registration
          </h2>

          <p className="text-sm text-slate-500 mt-2">
            Fetching the latest registration options...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // REGISTRATION CONFIGURATION ERROR
  // ==========================================

  if (masterDataError) {
    return (
      <div
        className="min-h-screen bg-slate-50
      flex items-center justify-center p-6"
      >
        <div
          className="bg-white rounded-2xl
        shadow-sm border p-8 text-center max-w-md"
        >
          <AlertCircle size={40} className="text-red-500 mx-auto mb-4" />

          <h2 className="text-xl font-bold text-slate-800">
            Registration Temporarily Unavailable
          </h2>

          <p className="text-sm text-slate-500 mt-3">{masterDataError}</p>

          <button
            type="button"
            onClick={() => setReloadMasterData((prev) => prev + 1)}
            className="mt-6 bg-indigo-600
            hover:bg-indigo-700 text-white
            px-6 py-3 rounded-xl font-medium"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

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
                          disabled={
                            masterDataLoading || Boolean(masterDataError)
                          }
                          className="w-35 h-full pl-3 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none appearance-none text-sm font-medium text-slate-700 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all cursor-pointer"
                        >
                          <option value="">Code</option>

                          {countryCodes.map((item) => (
                            <option key={item.id} value={item.dial_code}>
                              {item.country_name} ({item.dial_code})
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
                    {errors.mobileCode && (
                      <p className="text-xs text-red-500 font-medium mt-1">
                        {errors.mobileCode}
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
                          disabled={
                            masterDataLoading || Boolean(masterDataError)
                          }
                          className="w-35 h-full pl-3 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none appearance-none text-sm font-medium text-slate-700 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all cursor-pointer"
                        >
                          <option value="">Code</option>

                          {countryCodes.map((item) => (
                            <option key={item.id} value={item.dial_code}>
                              {item.country_name} ({item.dial_code})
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
                    {errors.whatsappCode && (
                      <p className="text-xs text-red-500 font-medium mt-1">
                        {errors.whatsappCode}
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
                        onChange={handleChange}
                        disabled={masterDataLoading || Boolean(masterDataError)}
                        className={`w-full px-4 py-2.5 bg-slate-50
    border rounded-xl outline-none appearance-none ${
      errors.vibhag ? "border-red-500" : "border-slate-200"
    }`}
                      >
                        <option value="">Select Vibhag</option>

                        {vibhagOptions.map((item) => (
                          <option key={item.id} value={item.name}>
                            {item.name}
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
                        value={formData.bhag}
                        onChange={handleChange}
                        disabled={
                          !selectedVibhag ||
                          masterDataLoading ||
                          Boolean(masterDataError) ||
                          bhagOptions.length === 0
                        }
                        className={`w-full px-4 py-2.5 border
    rounded-xl outline-none appearance-none ${
      !selectedVibhag || bhagOptions.length === 0
        ? "bg-slate-200"
        : "bg-slate-50"
    } ${errors.bhag ? "border-red-500" : "border-slate-200"}`}
                      >
                        <option value="">
                          {!selectedVibhag
                            ? "Select Vibhag first"
                            : bhagOptions.length === 0
                              ? "No Bhags available"
                              : "Select Bhag"}
                        </option>

                        {bhagOptions.map((item) => (
                          <option key={item.id} value={item.name}>
                            {item.name}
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
                      Yoga *
                    </label>

                    <input
                      type="text"
                      name="yoga"
                      value={formData.yoga}
                      onChange={handleChange}
                      maxLength={50}
                      className={`w-full px-4 py-2.5 bg-slate-50
      border rounded-xl outline-none ${
        errors.yoga
          ? "border-red-500"
          : "border-slate-200 focus:border-indigo-500"
      }`}
                      placeholder="Enter Yoga"
                    />

                    {errors.yoga && (
                      <p className="text-xs text-red-500 mt-1">{errors.yoga}</p>
                    )}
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
                disabled={
                  isSubmitting || masterDataLoading || Boolean(masterDataError)
                }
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
