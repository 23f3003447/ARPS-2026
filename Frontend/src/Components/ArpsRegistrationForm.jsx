import React, { useState, useEffect } from "react";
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
} from "lucide-react";

// --- Data Constants ---

const SIBIRARTHI_CATEGORIES = [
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

const InputGroup = ({ label, icon: Icon, children, required = false }) => (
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
  </div>
);

const inputClasses = (hasIcon, disabled = false) => `
  block w-full rounded-lg border-gray-300 border p-2.5 text-gray-900 
  outline-none transition-all
  ${hasIcon ? "pl-10" : ""}
  ${disabled ? "bg-gray-200 text-gray-500 cursor-not-allowed" : "bg-gray-50 focus:ring-blue-500 focus:border-blue-500"}
`;

// --- Main Component ---

const ArpsSignupForm = () => {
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

    sibirarthiCategory: "",
    selectedPranth: "",
    selectedCountry: "",

    currentResponsibility: "",
    passportNumber: "",
    dateOfIssue: "",
    dateOfExpiry: "",
    placeOfIssue: "",
    passportFile: null,
    visaRequired: "No",
  });

  const [isRegionDisabled, setIsRegionDisabled] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false); // Loading state
  const [statusMessage, setStatusMessage] = useState(null); // Success/Error message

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

  // 2. Handle Sibirarthi Category Logic
  useEffect(() => {
    const category = formData.sibirarthiCategory;

    if (category === "Viswa Vibhag" || category === "Bharat") {
      setIsRegionDisabled(true);
      setFormData((prev) => ({
        ...prev,
        selectedPranth: "NA",
        selectedCountry: "NA",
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
  }, [formData.sibirarthiCategory]);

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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    setFormData((prev) => ({ ...prev, passportFile: e.target.files[0] }));
  };

  // --- API CONNECTION LOGIC ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatusMessage(null);

    // 1. Prepare Data for Backend
    // Using FormData is best when uploading files (like the passport PDF)
    const dataToSend = new FormData();

    // Append standard text fields
    Object.keys(formData).forEach((key) => {
      if (key !== "passportFile") {
        dataToSend.append(key, formData[key]);
      }
    });

    // Append the file if it exists
    if (formData.passportFile) {
      dataToSend.append("passportFile", formData.passportFile);
    }

    // 2. Send Request
    try {
      // REPLACE THIS URL with your actual backend endpoint
      const response = await fetch("http://127.0.0.1:8000/register", {
        method: "POST",
        body: dataToSend,
        // Note: Do NOT set 'Content-Type': 'multipart/form-data' manually.
        // The browser sets it automatically with the correct boundary when using FormData.
      });

      if (response.ok) {
        const result = await response.json();
        setStatusMessage({ type: "success", text: "Registration successful!" });
        console.log("Server response:", result);
        // Optional: Reset form here
      } else {
        const errorData = await response.json();
        setStatusMessage({
          type: "error",
          text: errorData.message || "Registration failed.",
        });
      }
    } catch (error) {
      console.error("Network Error:", error);
      setStatusMessage({
        type: "error",
        text: "Network error. Please try again later.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-10 px-4 sm:px-6 lg:px-8 flex justify-center items-center">
      <div className="max-w-4xl w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-blue-900 px-8 py-6 text-white text-center">
          <h1 className="text-3xl font-bold tracking-wide uppercase">
            ARPS Registration
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="px-8 py-8 space-y-8">
          {/* Status Message Display */}
          {statusMessage && (
            <div
              className={`p-4 rounded-md text-center font-semibold ${statusMessage.type === "success" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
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
                >
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    className={inputClasses(true)}
                    placeholder="John Doe"
                    required
                  />
                </InputGroup>
              </div>

              <InputGroup label="Date of Birth" icon={Calendar} required>
                <input
                  type="date"
                  name="dob"
                  value={formData.dob}
                  onChange={handleChange}
                  className={inputClasses(true)}
                  required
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

                <InputGroup label="Gender" required>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className={inputClasses(false)}
                    required
                  >
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </InputGroup>
              </div>

              <div className="col-span-1 md:col-span-2">
                <InputGroup label="Email Address" icon={Mail} required>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className={inputClasses(true)}
                    placeholder="you@example.com"
                    required
                  />
                </InputGroup>
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mobile Number (Call) <span className="text-red-500">*</span>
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
                    className="flex-1 block w-full min-w-0 rounded-none rounded-r-md border-gray-300 p-2.5 border focus:ring-blue-500 focus:border-blue-500 outline-none"
                    required
                  />
                </div>
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mobile Number (WhatsApp)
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
                    className="flex-1 block w-full min-w-0 rounded-none rounded-r-md border-gray-300 p-2.5 border focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>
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
                <InputGroup label="Sibirarthi Category" icon={Layers} required>
                  <select
                    name="sibirarthiCategory"
                    value={formData.sibirarthiCategory}
                    onChange={handleChange}
                    className={inputClasses(true)}
                    required
                  >
                    <option value="">-- Select Category --</option>
                    {SIBIRARTHI_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    Note: For 'Viswa Vibhag' & 'Bharat', Region defaults to NA.
                  </p>
                </InputGroup>
              </div>

              <InputGroup label="Select Pranth / Region" icon={MapPin} required>
                <select
                  name="selectedPranth"
                  value={formData.selectedPranth}
                  onChange={handleChange}
                  className={inputClasses(true, isRegionDisabled)}
                  disabled={isRegionDisabled}
                  required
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
                <InputGroup label="Current Responsibility" icon={Briefcase}>
                  <input
                    type="text"
                    name="currentResponsibility"
                    value={formData.currentResponsibility}
                    onChange={handleChange}
                    className={inputClasses(true)}
                  />
                </InputGroup>
              </div>
            </div>
          </div>

          {/* --- Section 3: Passport Details --- */}
          <div>
            <h3 className="text-xl font-semibold text-gray-800 border-b pb-2 mb-6 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" /> Passport
              Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-1">
                <InputGroup label="Passport Number" required>
                  <input
                    type="text"
                    name="passportNumber"
                    value={formData.passportNumber}
                    onChange={handleChange}
                    className={inputClasses(false)}
                    required
                  />
                </InputGroup>
              </div>
              <div className="md:col-span-1">
                <InputGroup label="Date of Issue">
                  <input
                    type="date"
                    name="dateOfIssue"
                    value={formData.dateOfIssue}
                    onChange={handleChange}
                    className={inputClasses(false)}
                  />
                </InputGroup>
              </div>
              <div className="md:col-span-1">
                <InputGroup label="Date of Expiry">
                  <input
                    type="date"
                    name="dateOfExpiry"
                    value={formData.dateOfExpiry}
                    onChange={handleChange}
                    className={inputClasses(false)}
                  />
                </InputGroup>
              </div>
              <div className="md:col-span-2">
                <InputGroup label="Place of Issue">
                  <input
                    type="text"
                    name="placeOfIssue"
                    value={formData.placeOfIssue}
                    onChange={handleChange}
                    className={inputClasses(false)}
                  />
                </InputGroup>
              </div>
              <div className="md:col-span-1">
                <InputGroup label="Visa Required?">
                  <select
                    name="visaRequired"
                    value={formData.visaRequired}
                    onChange={handleChange}
                    className={inputClasses(false)}
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </InputGroup>
              </div>
              <div className="col-span-1 md:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Upload Passport Copy (.pdf)
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer">
                  <div className="space-y-1 text-center">
                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                    <div className="flex text-sm text-gray-600">
                      <label
                        htmlFor="file-upload"
                        className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500"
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
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-xs text-gray-500">PDF up to 5MB</p>
                    {formData.passportFile && (
                      <p className="text-sm text-green-600 font-semibold mt-2">
                        Selected: {formData.passportFile.name}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full text-white font-bold py-3 px-6 rounded-lg shadow-lg transition-all 
                    ${isSubmitting ? "bg-gray-400 cursor-not-allowed" : "bg-blue-900 hover:bg-blue-800 hover:shadow-xl"}`}
            >
              {isSubmitting ? "Registering..." : "Complete Registration"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ArpsSignupForm;
