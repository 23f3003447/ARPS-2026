import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Calendar,
  MapPin,
  Briefcase,
  FileText,
  Upload,
  Globe,
  Layers,
  Mail,
  Camera,
} from "lucide-react";

const API_URL = import.meta.env.VITE_BACKEND_URL;
// --- Helper Components ---

const InputGroup = ({
  label,
  icon: Icon,
  children,
  required = false,
  error,
}) => (
  <div className="mb-4">
    <label className="block text-sm font-medium text-gray-700 mb-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <div className="relative rounded-md shadow-sm">
      {Icon && (
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Icon className="h-5 w-5 text-gray-400" />
        </div>
      )}
      {children}
    </div>
    {error && (
      <p className="mt-1 text-sm text-red-600 animate-pulse">{error}</p>
    )}
  </div>
);

const inputClasses = (hasIcon, disabled = false, hasError = false) => `
  block w-full rounded-lg border p-2.5 text-gray-900 
  outline-none transition-all
  ${hasIcon ? "pl-10" : ""}
  ${
    disabled
      ? "bg-gray-200 text-gray-500 cursor-not-allowed border-gray-300"
      : hasError
        ? "bg-red-50 border-red-500 focus:ring-red-500 focus:border-red-500"
        : "bg-gray-50 border-gray-300 focus:ring-blue-500 focus:border-blue-500"
  }
`;

// --- Main Component ---

const ParticipantRegistrationForm = () => {
  const [formData, setFormData] = useState({
    fullName: "",
    dob: "",
    gender: "",
    age: "",
    email: "",

    mobileCode: "",
    mobileNumber: "",
    whatsappCode: "",
    whatsappNumber: "",

    participantCategory: "",
    selectedPranth: "",
    selectedCountry: "",

    currentResponsibility: "",
    permanentAddress: "",

    passportNumber: "",
    dateOfIssue: "",
    dateOfExpiry: "",
    placeOfIssue: "",
    passportFile: null,

    visaRequired: "",

    photoFile: null,
  });

  const [errors, setErrors] = useState({});

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [statusMessage, setStatusMessage] = useState(null);

  const [masterData, setMasterData] = useState({
    master_country_id: null,
    master_country: "",
    countries: [],
    pranths: [],
    country_codes: [],
    participant_categories: [],
  });

  const [masterDataLoading, setMasterDataLoading] = useState(true);

  const [masterDataError, setMasterDataError] = useState("");

  const [reloadMasterData, setReloadMasterData] = useState(0);

  const navigate = useNavigate();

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
          throw new Error("Unable to load registration options.");
        }

        const data = await response.json();

        if (
          !data.master_country_id ||
          !Array.isArray(data.countries) ||
          !Array.isArray(data.pranths) ||
          !Array.isArray(data.country_codes) ||
          !Array.isArray(data.participant_categories)
        ) {
          throw new Error("Invalid registration configuration.");
        }

        setMasterData(data);

        // Preserve selected codes only if they
        // are still available.

        setFormData((prev) => {
          const validCodes = new Set(
            data.country_codes.map((item) => item.dial_code),
          );

          const defaultCode = validCodes.has("+968")
            ? "+968"
            : data.country_codes[0]?.dial_code || "";

          const categoryExists = data.participant_categories.some(
            (category) => category.name === prev.participantCategory,
          );

          const pranthExists = data.pranths.some(
            (pranth) => pranth.name === prev.selectedPranth,
          );

          return {
            ...prev,

            mobileCode: validCodes.has(prev.mobileCode)
              ? prev.mobileCode
              : defaultCode,

            whatsappCode: validCodes.has(prev.whatsappCode)
              ? prev.whatsappCode
              : defaultCode,

            participantCategory: categoryExists ? prev.participantCategory : "",

            selectedPranth:
              categoryExists && pranthExists ? prev.selectedPranth : "",

            selectedCountry: "",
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
  // DYNAMIC REGISTRATION OPTIONS
  // ==========================================

  const participantCategories = masterData.participant_categories;

  const pranthOptions = masterData.pranths;

  const countryCodes = masterData.country_codes;

  // ==========================================
  // SELECTED CATEGORY
  // ==========================================

  const selectedCategory = participantCategories.find(
    (category) => category.name === formData.participantCategory,
  );

  // ==========================================
  // REGION REQUIREMENT
  // ==========================================

  const isRegionDisabled = Boolean(
    selectedCategory && !selectedCategory.requires_region,
  );

  // ==========================================
  // SELECTED PRANTH
  // ==========================================

  const selectedPranth = pranthOptions.find(
    (pranth) => pranth.name === formData.selectedPranth,
  );

  // ==========================================
  // SELECTED COUNTRY
  // ==========================================

  const selectedCountry = masterData.countries.find(
    (country) => country.id === selectedPranth?.country_id,
  );

  // ==========================================
  // MASTER COUNTRY CHECK
  // ==========================================

  const isMasterCountry = Boolean(
    selectedCategory?.requires_region &&
    selectedCountry &&
    selectedCountry.id === masterData.master_country_id,
  );

  // ==========================================
  // PASSPORT REQUIREMENT
  // ==========================================

  const passportRequired = Boolean(
    !masterDataLoading &&
    !masterDataError &&
    selectedCategory &&
    (isRegionDisabled || (selectedCountry && !isMasterCountry)),
  );

  // 1. Auto-Calculate Age
  useEffect(() => {
    if (formData.dob) {
      const today = new Date();
      const birthDate = new Date(formData.dob);
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      setFormData((prev) => ({ ...prev, age: age >= 0 ? age : 0 }));
    }
  }, [formData.dob]);

  // ==========================================
  // CATEGORY AND COUNTRY SYNCHRONIZATION
  // ==========================================

  useEffect(() => {
    if (masterDataLoading || masterDataError) {
      return;
    }

    setFormData((prev) => {
      let nextPranth = prev.selectedPranth;
      let nextCountry = "";

      if (!selectedCategory) {
        nextPranth = "";
      } else if (isRegionDisabled) {
        nextPranth = "NA";
        nextCountry = "NA";
      } else {
        if (!selectedPranth || !selectedCountry) {
          nextPranth = "";
        } else {
          nextCountry = selectedCountry.name;
        }
      }

      if (
        prev.selectedPranth === nextPranth &&
        prev.selectedCountry === nextCountry
      ) {
        return prev;
      }

      return {
        ...prev,
        selectedPranth: nextPranth,
        selectedCountry: nextCountry,
      };
    });

    if (isRegionDisabled) {
      setErrors((prev) => ({
        ...prev,
        selectedPranth: null,
        selectedCountry: null,
      }));
    }
  }, [
    selectedCategory,
    selectedPranth,
    selectedCountry,
    isRegionDisabled,
    masterDataLoading,
    masterDataError,
  ]);

  // ==========================================
  // CLEAR UNNECESSARY PASSPORT DETAILS
  // ==========================================

  useEffect(() => {
    if (masterDataLoading || masterDataError || passportRequired) {
      return;
    }

    setFormData((prev) => ({
      ...prev,

      passportNumber: "",
      dateOfIssue: "",
      dateOfExpiry: "",
      placeOfIssue: "",
      passportFile: null,
      visaRequired: "",
    }));

    setErrors((prev) => ({
      ...prev,

      passportNumber: null,
      dateOfIssue: null,
      dateOfExpiry: null,
      placeOfIssue: null,
      passportFile: null,
      visaRequired: null,
    }));
  }, [passportRequired, masterDataLoading, masterDataError]);

  // --- Handlers ---

  const validateForm = () => {
    const newErrors = {};

    if (masterDataLoading || masterDataError) {
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const MAX_FILE_SIZE = 2 * 1024 * 1024;

    const PHOTO_TYPES = ["image/jpeg", "image/jpg", "image/png"];

    const DOCUMENT_TYPES = [
      "application/pdf",
      "image/jpeg",
      "image/jpg",
      "image/png",
    ];

    const now = new Date();

    const today = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");

    // ==========================================
    // PERSONAL DETAILS
    // ==========================================

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full Name is required";
    } else if (!/^[A-Z\s]+$/.test(formData.fullName)) {
      newErrors.fullName = "Only uppercase letters and spaces are allowed";
    } else if (formData.fullName.length > 200) {
      newErrors.fullName = "Full name cannot exceed 200 characters";
    }

    if (!formData.dob) {
      newErrors.dob = "Date of Birth is required";
    } else if (formData.dob >= today) {
      newErrors.dob = "Invalid date of birth";
    }

    if (!formData.gender) {
      newErrors.gender = "Gender is required";
    }

    // ==========================================
    // CONTACT DETAILS
    // ==========================================

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = "Invalid email format";
    }

    const activeCodes = new Set(countryCodes.map((item) => item.dial_code));

    if (!activeCodes.has(formData.mobileCode)) {
      newErrors.mobileCode = "Please select a valid mobile country code";
    }

    if (!activeCodes.has(formData.whatsappCode)) {
      newErrors.whatsappCode = "Please select a valid WhatsApp country code";
    }

    if (!/^\d{7,15}$/.test(formData.mobileNumber)) {
      newErrors.mobileNumber = "Mobile number must contain 7 to 15 digits";
    }

    if (!/^\d{7,15}$/.test(formData.whatsappNumber)) {
      newErrors.whatsappNumber = "WhatsApp number must contain 7 to 15 digits";
    }

    // ==========================================
    // PERMANENT ADDRESS
    // ==========================================

    if (!formData.permanentAddress.trim()) {
      newErrors.permanentAddress = "Permanent Address is required";
    } else if (formData.permanentAddress.length > 500) {
      newErrors.permanentAddress = "Address cannot exceed 500 characters";
    }

    // ==========================================
    // ORGANIZATIONAL DETAILS
    // ==========================================

    if (!selectedCategory) {
      newErrors.participantCategory =
        "Please select a valid participant category";
    }

    if (selectedCategory?.requires_region) {
      if (!selectedPranth) {
        newErrors.selectedPranth = "Please select a valid Pranth";
      }

      if (!selectedCountry) {
        newErrors.selectedCountry =
          "No valid country is associated with this Pranth";
      }
    }

    if (!formData.currentResponsibility.trim()) {
      newErrors.currentResponsibility = "Current Responsibility is required";
    } else if (!/^[A-Za-z\s]+$/.test(formData.currentResponsibility)) {
      newErrors.currentResponsibility = "Only letters and spaces are allowed";
    } else if (formData.currentResponsibility.length > 200) {
      newErrors.currentResponsibility =
        "Responsibility cannot exceed 200 characters";
    }

    // ==========================================
    // PASSPORT DETAILS - NON-OMAN ONLY
    // ==========================================

    if (passportRequired) {
      if (!formData.passportNumber.trim()) {
        newErrors.passportNumber = "Passport Number is required";
      } else if (!/^[A-Za-z0-9]+$/.test(formData.passportNumber)) {
        newErrors.passportNumber =
          "Passport number must contain only letters and numbers";
      }

      // Date of Issue
      if (!formData.dateOfIssue) {
        newErrors.dateOfIssue = "Passport issue date is required";
      } else if (formData.dateOfIssue >= today) {
        newErrors.dateOfIssue = "Issue date must be before today";
      }

      // Date of Expiry
      if (!formData.dateOfExpiry) {
        newErrors.dateOfExpiry = "Passport expiry date is required";
      } else if (formData.dateOfExpiry <= today) {
        newErrors.dateOfExpiry = "Passport must not be expired";
      } else if (
        formData.dateOfIssue &&
        formData.dateOfExpiry <= formData.dateOfIssue
      ) {
        newErrors.dateOfExpiry = "Expiry date must be after issue date";
      }

      // Place of Issue
      if (!formData.placeOfIssue.trim()) {
        newErrors.placeOfIssue = "Passport place of issue is required";
      } else if (formData.placeOfIssue.length > 100) {
        newErrors.placeOfIssue = "Place of issue cannot exceed 100 characters";
      }

      // Visa Requirement
      if (!["Yes", "No"].includes(formData.visaRequired)) {
        newErrors.visaRequired = "Please select whether a visa is required";
      }

      // Passport Document
      if (!formData.passportFile) {
        newErrors.passportFile = "Passport document is required";
      } else if (formData.passportFile.size === 0) {
        newErrors.passportFile = "Passport document is empty";
      } else if (formData.passportFile.size > MAX_FILE_SIZE) {
        newErrors.passportFile = "Passport document exceeds 2MB";
      } else if (!DOCUMENT_TYPES.includes(formData.passportFile.type)) {
        newErrors.passportFile = "Only PDF, JPG, JPEG or PNG files are allowed";
      }
    }

    // ==========================================
    // PARTICIPANT PHOTOGRAPH
    // ==========================================

    if (!formData.photoFile) {
      newErrors.photoFile = "Passport size photo is required";
    } else if (formData.photoFile.size === 0) {
      newErrors.photoFile = "Photo is empty";
    } else if (formData.photoFile.size > MAX_FILE_SIZE) {
      newErrors.photoFile = "Photo exceeds 2MB limit";
    } else if (!PHOTO_TYPES.includes(formData.photoFile.type)) {
      newErrors.photoFile = "Only JPG, JPEG or PNG files are allowed";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    let finalValue = value;
    // Prevent spaces in email
    if (name === "email") {
      if (/\s/.test(value)) return;
      finalValue = value.toLowerCase();
    }

    // 1. Force Uppercase & Allow ONLY Letters/Spaces for Full Name
    if (name === "fullName") {
      if (value !== "" && !/^[A-Za-z\s]*$/.test(value)) {
        return;
      }
      finalValue = value.toUpperCase();
    }
    if (name === "passportNumber") {
      finalValue = value.toUpperCase();
    }

    // 2. Prevent non-numeric entry & Limit to 15 Digits
    if (
      type === "tel" ||
      name === "mobileNumber" ||
      name === "whatsappNumber"
    ) {
      if (value !== "" && !/^\d+$/.test(value)) {
        return;
      }
      if (value.length > 15) {
        return;
      }
    }

    setFormData((prev) => ({ ...prev, [name]: finalValue }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;

    const file = files?.[0] || null;

    const MAX_FILE_SIZE = 2 * 1024 * 1024;

    const stateKey = name === "photoFile" ? "photoFile" : "passportFile";

    const allowedTypes =
      stateKey === "photoFile"
        ? ["image/jpeg", "image/jpg", "image/png"]
        : ["application/pdf", "image/jpeg", "image/jpg", "image/png"];

    let errorMessage = null;

    if (file) {
      if (file.size === 0) {
        errorMessage = "Selected file is empty";
      } else if (file.size > MAX_FILE_SIZE) {
        errorMessage = "File size exceeds 2MB limit";
      } else if (!allowedTypes.includes(file.type)) {
        errorMessage =
          stateKey === "photoFile"
            ? "Only JPG, JPEG or PNG files are allowed"
            : "Only PDF, JPG, JPEG or PNG files are allowed";
      }
    }

    setFormData((prev) => ({
      ...prev,
      [stateKey]: errorMessage ? null : file,
    }));

    setErrors((prev) => ({
      ...prev,
      [stateKey]: errorMessage,
    }));

    if (errorMessage) {
      e.target.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setStatusMessage(null);

    if (isSubmitting || masterDataLoading || masterDataError) {
      return;
    }
    if (!validateForm()) {
      setStatusMessage({
        type: "error",
        text: "Please fill in all required fields correctly.",
      });

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      return;
    }

    setIsSubmitting(true);

    const dataToSend = new FormData();

    // ==========================================
    // PERSONAL DETAILS
    // ==========================================

    dataToSend.append("fullName", formData.fullName.trim());

    dataToSend.append("dob", formData.dob);
    dataToSend.append("gender", formData.gender);

    dataToSend.append("email", formData.email.trim().toLowerCase());

    // ==========================================
    // CONTACT DETAILS
    // ==========================================

    dataToSend.append("mobileCode", formData.mobileCode);

    dataToSend.append("mobileNumber", formData.mobileNumber);

    dataToSend.append("whatsappCode", formData.whatsappCode);

    dataToSend.append("whatsappNumber", formData.whatsappNumber);

    dataToSend.append("permanentAddress", formData.permanentAddress.trim());

    // ==========================================
    // ORGANIZATIONAL DETAILS
    // ==========================================

    dataToSend.append("participantCategory", formData.participantCategory);

    dataToSend.append(
      "selectedPranth",
      isRegionDisabled ? "NA" : selectedPranth?.name || "",
    );

    dataToSend.append(
      "selectedCountry",
      isRegionDisabled ? "NA" : selectedCountry?.name || "",
    );

    dataToSend.append(
      "currentResponsibility",
      formData.currentResponsibility.trim(),
    );

    // ==========================================
    // PASSPORT DETAILS - NON-OMAN ONLY
    // ==========================================

    if (passportRequired) {
      dataToSend.append(
        "passportNumber",
        formData.passportNumber.trim().toUpperCase(),
      );

      dataToSend.append("dateOfIssue", formData.dateOfIssue);

      dataToSend.append("dateOfExpiry", formData.dateOfExpiry);

      dataToSend.append("placeOfIssue", formData.placeOfIssue.trim());

      dataToSend.append("visaRequired", formData.visaRequired);

      dataToSend.append("passportFile", formData.passportFile);
    }

    // ==========================================
    // PHOTOGRAPH
    // ==========================================

    dataToSend.append("photoFile", formData.photoFile);

    // ==========================================
    // API REQUEST
    // ==========================================

    let registrationSucceeded = false;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/register`,
        {
          method: "POST",
          body: dataToSend,
          credentials: "include",
        },
      );

      const result = await response.json().catch(() => ({}));

      if (response.ok) {
        registrationSucceeded = true;

        setStatusMessage({
          type: "success",
          text: "Registration successful! Your application is pending admin approval.",
        });

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });

        setTimeout(() => {
          navigate("/login");
        }, 2000);
      } else {
        let errorMessage = "Registration failed.";

        if (typeof result.detail === "string") {
          errorMessage = result.detail;
        } else if (Array.isArray(result.detail)) {
          errorMessage = result.detail.map((error) => error.msg).join(", ");

          const fieldErrors = {};

          result.detail.forEach((error) => {
            const field = error.loc?.at(-1);

            if (field) {
              fieldErrors[field] = error.msg;
            }
          });

          setErrors(fieldErrors);
        }

        if (result.errors && typeof result.errors === "object") {
          setErrors(result.errors);
        }

        setStatusMessage({
          type: "error",
          text: errorMessage,
        });

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network connection failed. Please try again.",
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
  // MASTER DATA LOADING STATE
  // ==========================================

  if (masterDataLoading) {
    return (
      <div
        className="min-h-screen bg-gray-50
      flex items-center justify-center p-6"
      >
        <div
          className="bg-white rounded-xl
        shadow-md p-8 text-center"
        >
          <div
            className="w-10 h-10 border-4
          border-gray-200 border-t-blue-600
          rounded-full animate-spin mx-auto mb-4"
          />

          <h2 className="font-semibold text-gray-800">
            Loading Registration Form
          </h2>

          <p className="text-sm text-gray-500 mt-2">
            Fetching the latest registration options...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // MASTER DATA ERROR STATE
  // ==========================================

  if (masterDataError) {
    return (
      <div
        className="min-h-screen bg-gray-50
      flex items-center justify-center p-6"
      >
        <div
          className="bg-white rounded-xl shadow-md
        max-w-md w-full p-8 text-center"
        >
          <h2 className="text-xl font-bold text-red-600">
            Registration Temporarily Unavailable
          </h2>

          <p className="text-gray-600 text-sm mt-3">{masterDataError}</p>

          <button
            type="button"
            onClick={() => setReloadMasterData((prev) => prev + 1)}
            className="mt-5 bg-blue-900 text-white
            px-6 py-3 rounded-lg hover:bg-blue-800"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-10 px-4 sm:px-6 lg:px-8 flex justify-center items-center">
      <div className="max-w-4xl w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-blue-900 px-8 py-6 text-white text-center">
          <img
            src="/logo.jpeg"
            alt="Logo"
            className="h-16 w-auto mx-auto mb-4 rounded-full"
          />
          <h1 className="text-3xl font-bold tracking-wide uppercase">
            AR Registration
          </h1>
        </div>

        <form
          onSubmit={handleSubmit}
          className="px-8 py-8 space-y-8"
          noValidate
        >
          {statusMessage && (
            <div
              className={`p-4 rounded-md text-center font-semibold border ${statusMessage.type === "success" ? "bg-green-100 text-green-700 border-green-200" : "bg-red-100 text-red-700 border-red-200"}`}
            >
              {statusMessage.text}
            </div>
          )}

          {/* --- Section 1: Personal Information --- */}
          <div>
            <h3 className="text-xl font-semibold text-gray-800 border-b pb-2 mb-6 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" /> Personal Details
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="col-span-1 md:col-span-2">
                <InputGroup
                  label="Full Name (As per Passport)"
                  icon={User}
                  required
                  error={errors.fullName}
                >
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    className={inputClasses(true, false, !!errors.fullName)}
                    placeholder="AMAL DEV"
                  />
                </InputGroup>
              </div>

              <InputGroup
                label="Date of Birth"
                icon={Calendar}
                required
                error={errors.dob}
              >
                <input
                  type="date"
                  name="dob"
                  value={formData.dob}
                  onChange={handleChange}
                  className={inputClasses(true, false, !!errors.dob)}
                />
              </InputGroup>

              <div className="grid grid-cols-2 gap-4">
                <InputGroup label="Age">
                  <input
                    type="text"
                    value={formData.age}
                    readOnly
                    className="block w-full rounded-lg bg-gray-100 border border-gray-200 p-2.5 text-gray-500 cursor-not-allowed text-center font-bold"
                  />
                </InputGroup>

                <InputGroup label="Gender" required error={errors.gender}>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className={inputClasses(false, false, !!errors.gender)}
                  >
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </InputGroup>
              </div>

              <div className="col-span-1 md:col-span-2">
                <InputGroup
                  label="Email Address"
                  icon={Mail}
                  required
                  error={errors.email}
                >
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className={inputClasses(true, false, !!errors.email)}
                    placeholder="you@example.com"
                  />
                </InputGroup>
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mobile Number (Numbers only){" "}
                  <span className="text-red-500">*</span>
                </label>
                <div className="flex rounded-md shadow-sm">
                  <select
                    name="mobileCode"
                    value={formData.mobileCode}
                    onChange={handleChange}
                    disabled={masterDataLoading || Boolean(masterDataError)}
                    className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-gray-600 text-sm focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Code</option>

                    {countryCodes.map((item) => (
                      <option key={item.id} value={item.dial_code}>
                        {item.country_name} ({item.dial_code})
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    name="mobileNumber"
                    value={formData.mobileNumber}
                    onChange={handleChange}
                    placeholder="9876543210"
                    className={`flex-1 block w-full min-w-0 rounded-none rounded-r-md p-2.5 border outline-none 
                        ${errors.mobileNumber ? "border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500" : "border-gray-300 focus:ring-blue-500 focus:border-blue-500"}`}
                  />
                </div>
                {errors.mobileNumber && (
                  <p className="mt-1 text-sm text-red-600 animate-pulse">
                    {errors.mobileNumber}
                  </p>
                )}
                {errors.mobileCode && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.mobileCode}
                  </p>
                )}
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  WhatsApp Number (Numbers only){" "}
                  <span className="text-red-500">*</span>
                </label>
                <div className="flex rounded-md shadow-sm">
                  <select
                    name="whatsappCode"
                    value={formData.whatsappCode}
                    onChange={handleChange}
                    className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-gray-600 text-sm focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Code</option>

                    {countryCodes.map((item) => (
                      <option key={`wa-${item.id}`} value={item.dial_code}>
                        {item.country_name} ({item.dial_code})
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    name="whatsappNumber"
                    value={formData.whatsappNumber}
                    onChange={handleChange}
                    placeholder="9876543210"
                    className={`flex-1 block w-full min-w-0 rounded-none rounded-r-md p-2.5 border outline-none 
                        ${errors.whatsappNumber ? "border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500" : "border-gray-300 focus:ring-blue-500 focus:border-blue-500"}`}
                  />
                </div>
                {errors.whatsappNumber && (
                  <p className="mt-1 text-sm text-red-600 animate-pulse">
                    {errors.whatsappNumber}
                  </p>
                )}
                {errors.whatsappCode && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.whatsappCode}
                  </p>
                )}
              </div>

              <div className="col-span-1 md:col-span-2">
                <InputGroup
                  label="Permanent Address (Bharath)"
                  icon={MapPin}
                  required
                  error={errors.permanentAddress}
                >
                  <textarea
                    name="permanentAddress"
                    value={formData.permanentAddress}
                    onChange={handleChange}
                    placeholder="Enter your full address"
                    className={`${inputClasses(
                      true,
                      false,
                      !!errors.permanentAddress,
                    )} resize-none pt-3`}
                  />
                </InputGroup>
              </div>
            </div>
          </div>

          {/* --- Section 2: Region Logic --- */}
          <div>
            <h3 className="text-xl font-semibold text-gray-800 border-b pb-2 mb-6 flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-600" /> Category & Region
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="col-span-1 md:col-span-2">
                <InputGroup
                  label="Category"
                  icon={Layers}
                  required
                  error={errors.participantCategory}
                >
                  <select
                    name="participantCategory"
                    value={formData.participantCategory}
                    onChange={handleChange}
                    disabled={masterDataLoading || Boolean(masterDataError)}
                    className={inputClasses(
                      true,
                      false,
                      !!errors.participantCategory,
                    )}
                  >
                    <option value="">-- Select Category --</option>

                    {participantCategories.map((category) => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </InputGroup>
              </div>

              <InputGroup
                label="Select Pranth / Region"
                icon={MapPin}
                required={Boolean(selectedCategory?.requires_region)}
                error={errors.selectedPranth}
              >
                <select
                  name="selectedPranth"
                  value={formData.selectedPranth}
                  onChange={handleChange}
                  className={inputClasses(
                    true,
                    isRegionDisabled || !selectedCategory,
                    !!errors.selectedPranth,
                  )}
                  disabled={
                    masterDataLoading ||
                    Boolean(masterDataError) ||
                    isRegionDisabled ||
                    !selectedCategory
                  }
                >
                  {isRegionDisabled ? (
                    <option value="NA">NA (Not Applicable)</option>
                  ) : (
                    <>
                      <option value="">-- Choose Pranth --</option>

                      {pranthOptions.map((pranth) => (
                        <option key={pranth.id} value={pranth.name}>
                          {pranth.name}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </InputGroup>

              <InputGroup
                label="Country (Auto-Selected)"
                icon={Globe}
                required={Boolean(selectedCategory?.requires_region)}
                error={errors.selectedCountry}
              >
                <input
                  type="text"
                  name="selectedCountry"
                  value={isRegionDisabled ? "NA" : selectedCountry?.name || ""}
                  readOnly
                  className={
                    `${inputClasses(true)} ` +
                    "bg-gray-100 cursor-default " +
                    "font-semibold text-gray-600"
                  }
                  placeholder="Country will appear here..."
                />
              </InputGroup>

              <div className="col-span-1 md:col-span-2">
                <InputGroup
                  label="Current Responsibility"
                  icon={Briefcase}
                  required
                  error={errors.currentResponsibility}
                >
                  <input
                    type="text"
                    name="currentResponsibility"
                    value={formData.currentResponsibility}
                    onChange={handleChange}
                    className={inputClasses(
                      true,
                      false,
                      !!errors.currentResponsibility,
                    )}
                  />
                </InputGroup>
              </div>
            </div>
          </div>

          {/* --- Section 3: Passport Details --- */}

          {/* --- Section 3: Passport Details --- */}

          {passportRequired && (
            <div>
              <h3 className="text-xl font-semibold text-gray-800 border-b pb-2 mb-6 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Passport Information
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* PASSPORT NUMBER */}

                <InputGroup
                  label="Passport Number"
                  required
                  error={errors.passportNumber}
                >
                  <input
                    type="text"
                    name="passportNumber"
                    value={formData.passportNumber}
                    onChange={handleChange}
                    className={inputClasses(
                      false,
                      false,
                      !!errors.passportNumber,
                    )}
                    placeholder="Enter passport number"
                  />
                </InputGroup>

                {/* DATE OF ISSUE */}

                <InputGroup
                  label="Date of Issue"
                  required
                  error={errors.dateOfIssue}
                >
                  <input
                    type="date"
                    name="dateOfIssue"
                    value={formData.dateOfIssue}
                    onChange={handleChange}
                    className={inputClasses(false, false, !!errors.dateOfIssue)}
                  />
                </InputGroup>

                {/* DATE OF EXPIRY */}

                <InputGroup
                  label="Date of Expiry"
                  required
                  error={errors.dateOfExpiry}
                >
                  <input
                    type="date"
                    name="dateOfExpiry"
                    value={formData.dateOfExpiry}
                    onChange={handleChange}
                    className={inputClasses(
                      false,
                      false,
                      !!errors.dateOfExpiry,
                    )}
                  />
                </InputGroup>

                {/* PLACE OF ISSUE */}

                <div className="md:col-span-2">
                  <InputGroup
                    label="Place of Issue"
                    required
                    error={errors.placeOfIssue}
                  >
                    <input
                      type="text"
                      name="placeOfIssue"
                      value={formData.placeOfIssue}
                      onChange={handleChange}
                      maxLength={100}
                      className={inputClasses(
                        false,
                        false,
                        !!errors.placeOfIssue,
                      )}
                      placeholder="Enter place of issue"
                    />
                  </InputGroup>
                </div>

                {/* VISA REQUIREMENT */}

                <InputGroup
                  label="Visa Required?"
                  required
                  error={errors.visaRequired}
                >
                  <select
                    name="visaRequired"
                    value={formData.visaRequired}
                    onChange={handleChange}
                    className={inputClasses(
                      false,
                      false,
                      !!errors.visaRequired,
                    )}
                  >
                    <option value="">-- Select --</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </InputGroup>

                {/* PASSPORT DOCUMENT UPLOAD */}

                <div className="col-span-1 md:col-span-3">
                  <label
                    htmlFor="passportFile"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Upload Passport Copy <span className="text-red-500">*</span>
                  </label>

                  <label
                    htmlFor="passportFile"
                    className={`mt-1 flex justify-center px-6 pt-5 pb-6
              border-2 border-dashed rounded-lg
              transition-colors cursor-pointer
              ${
                errors.passportFile
                  ? "border-red-500 bg-red-50"
                  : "border-gray-300 bg-gray-50 hover:bg-gray-100"
              }`}
                  >
                    <div className="space-y-2 text-center">
                      <Upload
                        className={`mx-auto h-12 w-12 ${
                          errors.passportFile ? "text-red-400" : "text-gray-400"
                        }`}
                      />

                      <span className="text-sm font-medium text-blue-600">
                        Upload passport document
                      </span>

                      <input
                        id="passportFile"
                        name="passportFile"
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="sr-only"
                        onChange={handleFileChange}
                      />

                      <p className="text-xs text-gray-500">
                        PDF, JPG, JPEG or PNG up to 2MB
                      </p>

                      {formData.passportFile && (
                        <p className="text-sm text-green-600 font-semibold">
                          Selected: {formData.passportFile.name}
                        </p>
                      )}
                    </div>
                  </label>

                  {errors.passportFile && (
                    <p className="mt-2 text-sm text-red-600">
                      {errors.passportFile}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
          {/* PASSPORT SIZE PHOTO */}
          <div className="col-span-1 md:col-span-3">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Upload Passport Size Photo (.jpeg, .jpg, .png){" "}
              <span className="text-red-500">*</span>
            </label>
            <div
              className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-lg transition-colors cursor-pointer
                         ${errors.photoFile ? "border-red-500 bg-red-50" : "border-gray-300 bg-gray-50 hover:bg-gray-100"}`}
            >
              <div className="space-y-1 text-center">
                <Camera
                  className={`mx-auto h-12 w-12 ${errors.photoFile ? "text-red-400" : "text-gray-400"}`}
                />
                <div className="flex text-sm text-gray-600 justify-center">
                  <label
                    htmlFor="photoFile"
                    className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500"
                  >
                    <span>Upload a photo</span>
                    <input
                      id="photoFile"
                      name="photoFile"
                      type="file"
                      className="sr-only"
                      accept=".jpg,.jpeg,.png"
                      onChange={handleFileChange}
                    />
                  </label>
                </div>
                <p className="text-xs text-gray-500">
                  JPG, JPEG, or PNG up to 2MB
                </p>
                {formData.photoFile && (
                  <p className="text-sm text-green-600 font-semibold mt-2">
                    Selected: {formData.photoFile.name}
                  </p>
                )}
                {errors.photoFile && (
                  <p className="text-sm text-red-600 font-semibold mt-2 animate-pulse">
                    {errors.photoFile}
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="pt-4">
            <button
              type="submit"
              disabled={
                isSubmitting || masterDataLoading || Boolean(masterDataError)
              }
              className={`w-full text-white font-bold py-3 px-6 rounded-lg shadow-lg transition-all uppercase
                    ${isSubmitting ? "bg-gray-400 cursor-not-allowed" : "bg-blue-900 hover:bg-blue-800 hover:shadow-xl"}`}
            >
              {isSubmitting ? "Processing..." : "Complete Registration"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ParticipantRegistrationForm;
