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

const participant_CATEGORIES = [
  "Pranth",
  "Arab Region",
  "Viswa Vibhag",
  "Bharat",
];

const PRANTH_TO_COUNTRY_MAP = {
  Bahrain: "Bahrain",
  Egypt: "Egypt",
  "KSA Poorvam": "Kingdom of Saudi Arabia (KSA)",
  "KSA Madhyam": "Kingdom of Saudi Arabia (KSA)",
  "KSA Utharam": "Kingdom of Saudi Arabia (KSA)",
  Kuwait: "Kuwait",
  Muscat: "Oman",
  Salalah: "Oman",
  Qatar: "Qatar",
  "UAE Utharam": "United Arab Emirates (UAE)",
  "UAE Madhyam": "United Arab Emirates (UAE)",
  "UAE Dakshinam": "United Arab Emirates (UAE)",
};

const PRANTH_OPTIONS = Object.keys(PRANTH_TO_COUNTRY_MAP).sort();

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

    mobileCode: "+971",
    mobileNumber: "",
    whatsappCode: "+971",
    whatsappNumber: "",

    participantCategory: "",
    selectedPranth: "",
    selectedCountry: "",

    currentResponsibility: "",
    passportNumber: "",
    // dateOfIssue: "",
    // dateOfExpiry: "",
    // placeOfIssue: "",
    // passportFile: null,
    photoFile: null,
    // visaRequired: "No",
    // currentAddress: "",
    permanentAddress: "",
  });
  const [errors, setErrors] = useState({});
  const [isRegionDisabled, setIsRegionDisabled] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const navigate = useNavigate();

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

  // 2. Handle participant Category Logic
  useEffect(() => {
    const category = formData.participantCategory;
    if (category === "Viswa Vibhag" || category === "Bharat") {
      setIsRegionDisabled(true);
      setFormData((prev) => ({
        ...prev,
        selectedPranth: "NA",
        selectedCountry: "NA",
      }));
      setErrors((prev) => ({
        ...prev,
        selectedPranth: null,
        selectedCountry: null,
      }));
    } else {
      setIsRegionDisabled(false);
      if (formData.selectedPranth === "NA") {
        setFormData((prev) => ({
          ...prev,
          selectedPranth: "",
          selectedCountry: "",
        }));
      }
    }
  }, [formData.participantCategory]);

  // 3. Auto-Select Country
  useEffect(() => {
    if (isRegionDisabled) return;
    if (formData.selectedPranth) {
      const country = PRANTH_TO_COUNTRY_MAP[formData.selectedPranth];
      setFormData((prev) => ({ ...prev, selectedCountry: country || "" }));
    } else {
      setFormData((prev) => ({ ...prev, selectedCountry: "" }));
    }
  }, [formData.selectedPranth, isRegionDisabled]);

  useEffect(() => {
    if (formData.selectedCountry === "Oman") {
      setFormData((prev) => ({
        ...prev,
        passportNumber: "",
        // dateOfIssue: "",
        // dateOfExpiry: "",
        // placeOfIssue: "",
        // passportFile: null,
        // visaRequired: "No",
      }));
    }
  }, [formData.selectedCountry]);

  // --- Handlers ---

  const validateForm = () => {
    let newErrors = {};
    let isValid = true;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
    const allowedTypes = ["application/pdf"];

    // Personal Details
    if (!formData.fullName.trim()) newErrors.fullName = "Full Name is required";
    if (!formData.dob) newErrors.dob = "Date of Birth is required";
    if (!formData.gender) newErrors.gender = "Gender is required";
    // if (!formData.currentAddress.trim()) {
    //   newErrors.currentAddress = "Current Address is required";
    // }
    if (!formData.permanentAddress.trim()) {
      newErrors.permanentAddress = "Permanent Address is required";
    }
    const normalizedEmail = formData.email.trim().toLowerCase();
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!emailRegex.test(normalizedEmail)) {
      newErrors.email = "Invalid email format";
    }

    // Mobile validation
    if (!formData.mobileNumber.trim()) {
      newErrors.mobileNumber = "Mobile Number is required";
    } else if (
      formData.mobileNumber.length < 7 ||
      formData.mobileNumber.length > 15
    ) {
      newErrors.mobileNumber = "Mobile number must be between 7 and 15 digits";
    }

    // WhatsApp (Checking length)
    if (!formData.whatsappNumber.trim()) {
      newErrors.whatsappNumber = "WhatsApp Number is required";
    } else if (
      formData.whatsappNumber.length < 7 ||
      formData.whatsappNumber.length > 15
    ) {
      newErrors.whatsappNumber =
        "WhatsApp number must be between 7 and 15 digits";
    }

    // Region
    if (!formData.participantCategory)
      newErrors.participantCategory = "Category is required";
    if (!isRegionDisabled && !formData.selectedPranth) {
      newErrors.selectedPranth = "Pranth is required";
    }

    // Responsibility
    if (!formData.currentResponsibility.trim()) {
      newErrors.currentResponsibility = "Current Responsibility is required";
    } else if (!/^[A-Za-z\s]+$/.test(formData.currentResponsibility)) {
      newErrors.currentResponsibility = "Only letters and spaces are allowed";
    }
    if (formData.selectedCountry !== "Oman") {
      // Passport Details
      if (!formData.passportNumber.trim()) {
        newErrors.passportNumber = "Passport Number is required";
      } else if (formData.passportNumber.trim().length < 8) {
        newErrors.passportNumber =
          "Passport number must be greater than 8 characters";
      } else if (!/^[A-Za-z0-9]+$/.test(formData.passportNumber)) {
        newErrors.passportNumber =
          "Passport number must contain only letters and numbers";
      }
    }
    // --- File Validation ---
    if (!formData.photoFile) {
      newErrors.photoFile = "Passport size photo is required";
    } else {
      if (formData.photoFile.size > MAX_FILE_SIZE) {
        newErrors.photoFile = "Photo exceeds 2MB limit";
      }

      if (
        !["image/jpg", "image/jpeg", "image/png"].includes(
          formData.photoFile.type,
        )
      ) {
        newErrors.photoFile = "Only JPG, JPEG, or PNG files are allowed";
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      isValid = false;
    }

    return isValid;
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
    const file = files[0];
    const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

    const stateKey =
      name === "photoFile" || e.target.id === "photoFile"
        ? "photoFile"
        : "passportFile";

    setFormData((prev) => ({ ...prev, [stateKey]: file }));

    if (file && file.size > MAX_FILE_SIZE) {
      setErrors((prev) => ({
        ...prev,
        [stateKey]: "File size exceeds 2MB limit",
      }));
    } else {
      setErrors((prev) => ({ ...prev, [stateKey]: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);
    setErrors({});

    if (!validateForm()) {
      setStatusMessage({
        type: "error",
        text: "Please fill in all required fields correctly.",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setIsSubmitting(true);

    const dataToSend = new FormData();
    Object.keys(formData).forEach((key) => {
      if (key !== "passportFile" && key !== "photoFile") {
        dataToSend.append(key, formData[key]);
      }
    });
    if (formData.passportFile)
      dataToSend.append("passportFile", formData.passportFile);
    if (formData.photoFile) dataToSend.append("photoFile", formData.photoFile);
    for (let pair of dataToSend.entries()) {
      console.log(pair[0] + ": " + pair[1]);
    }

    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/register`,
        {
          method: "POST",
          body: dataToSend,
          credentials: "include", // Include cookies if your backend uses them for sessions
        },
      );

      const result = await response.json();

      if (response.ok) {
        setStatusMessage({ type: "success", text: "Registration successful!" });
        window.scrollTo({ top: 0, behavior: "smooth" });
        setTimeout(() => {
          navigate("/login");
        }, 2000);
      } else {
        if (result.errors) {
          setErrors(result.errors);
          setStatusMessage({
            type: "error",
            text: result.detail || "Please fix the errors below.",
          });
        } else {
          setStatusMessage({
            type: "error",
            text: result.detail || "Registration failed.",
          });
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (error) {
      setStatusMessage({ type: "error", text: "Network connection failed." });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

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
            ARPS Registration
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
                    placeholder="JOHN DOE"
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
                    className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-gray-600 text-sm focus:ring-blue-500 focus:border-blue-500"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.country} ({c.code})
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
                    {COUNTRY_CODES.map((c) => (
                      <option key={`${c.code}-wa`} value={c.code}>
                        {c.country} ({c.code})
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
                  label="Sibirarthi Category"
                  icon={Layers}
                  required
                  error={errors.participantCategory}
                >
                  <select
                    name="participantCategory"
                    value={formData.participantCategory}
                    onChange={handleChange}
                    className={inputClasses(
                      true,
                      false,
                      !!errors.participantCategory,
                    )}
                  >
                    <option value="">-- Select Category --</option>
                    {participant_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </InputGroup>
              </div>

              <InputGroup
                label="Select Pranth / Region"
                icon={MapPin}
                required
                error={errors.selectedPranth}
              >
                <select
                  name="selectedPranth"
                  value={formData.selectedPranth}
                  onChange={handleChange}
                  className={inputClasses(
                    true,
                    isRegionDisabled,
                    !!errors.selectedPranth,
                  )}
                  disabled={isRegionDisabled}
                >
                  {isRegionDisabled ? (
                    <option value="NA">NA (Not Applicable)</option>
                  ) : (
                    <>
                      <option value="">-- Choose Pranth --</option>
                      {PRANTH_OPTIONS.map((pranth) => (
                        <option key={pranth} value={pranth}>
                          {pranth}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </InputGroup>

              <InputGroup label="Country (Auto-Selected)" icon={Globe} required>
                <input
                  type="text"
                  name="selectedCountry"
                  value={formData.selectedCountry}
                  readOnly
                  className={`${inputClasses(true)} bg-gray-100 cursor-default font-semibold text-gray-600`}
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
          {formData.selectedCountry && formData.selectedCountry !== "Oman" && (
            <>
              <div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-800 border-b pb-2 mb-6 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-blue-600" /> Passport
                    Information
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-1">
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
                        />
                      </InputGroup>
                    </div>
                    {/* <div className="md:col-span-1">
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
                          className={inputClasses(
                            false,
                            false,
                            !!errors.dateOfIssue,
                          )}
                        />
                      </InputGroup>
                    </div>
                    <div className="md:col-span-1">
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
                    </div>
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
                          className={inputClasses(
                            false,
                            false,
                            !!errors.placeOfIssue,
                          )}
                        />
                      </InputGroup>
                    </div>
                    <div className="md:col-span-1">
                      <InputGroup label="Visa Required?" required>
                        <select
                          name="visaRequired"
                          value={formData.visaRequired}
                          onChange={handleChange}
                          className={inputClasses(false)}
                          disabled={formData.selectedCountry === "Oman"}
                        >
                          <option value="No">No</option>
                          <option value="Yes">Yes</option>
                        </select>
                      </InputGroup>
                    </div> */}

                    {/* PASSPORT COPY UPLOAD */}
                    {/* <div className="col-span-1 md:col-span-3">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Upload Passport Copy (.pdf){" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <div
                        className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-lg transition-colors cursor-pointer
                         ${errors.passportFile ? "border-red-500 bg-red-50" : "border-gray-300 bg-gray-50 hover:bg-gray-100"}`}
                      >
                        <div className="space-y-1 text-center">
                          <Upload
                            className={`mx-auto h-12 w-12 ${errors.passportFile ? "text-red-400" : "text-gray-400"}`}
                          />
                          <div className="flex text-sm text-gray-600 justify-center">
                            <label
                              htmlFor="file-upload"
                              className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500"
                            >
                              <span>Upload a file</span>
                              <input
                                id="file-upload"
                                name="file-upload"
                                type="file"
                                className="sr-only"
                                accept=".pdf"
                                onChange={handleFileChange}
                              />
                            </label>
                          </div>
                          <p className="text-xs text-gray-500">PDF up to 2MB</p>
                          {formData.passportFile && (
                            <p className="text-sm text-green-600 font-semibold mt-2">
                              Selected: {formData.passportFile.name}
                            </p>
                          )}
                          {errors.passportFile && (
                            <p className="text-sm text-red-600 font-semibold mt-2 animate-pulse">
                              {errors.passportFile}
                            </p>
                          )}
                        </div>
                      </div>
                    </div> */}
                  </div>
                </div>
              </div>
            </>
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
              disabled={isSubmitting}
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
