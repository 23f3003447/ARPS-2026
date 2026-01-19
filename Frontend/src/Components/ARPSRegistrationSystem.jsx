import React, { useState } from "react";
import { ChevronRight, ChevronLeft, Send } from "lucide-react";

// Sub-components as defined in your project
import CategoryTab from "./CategoryTab";
import ProfileTab from "./ProfileTab";
import LocationTab from "./LocationTab";
import PassportTab from "./PassportTab";
import AccompanyingTab from "./AccompanyingTab";
import MedicalTab from "./MedicalTab";
import SanghTab from "./SanghTab";
import VisaTab from "./VisaTab";
import TravelTab from "./TravelTab";
import AccommodationTab from "./AccommodationTab";
import TransportTab from "./TransportTab";

const ARPSRegistrationSystem = () => {
  const [activeTab, setActiveTab] = useState(1);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  console.log(errors);

  const [formData, setFormData] = useState({
    category: "",
    fullName: "",
    gender: "",
    dob: "",
    email: "",
    mobileCall: "",
    mobileWhatsapp: "",
    country: "",
    city: "",
    isMuscatKaryakartha: "No",
    reqAccommMuscat: "No",
    ownVehicle: "No",
    passportNo: "",
    passportIssueDate: "",
    passportExpiryDate: "",
    passportPlace: "",
    hasAccompanying: "No",
    accompanyingPersons: [],
    emergName: "",
    emergRelation: "",
    emergPhone: "",
    allergies: "",
    medCondition: "",
    emergMeds: "",
    dietary: "",
    respLevel: "",
    responsibility: "",
    vargCompleted: "No",
    visaReq: "No",
    arrDate: "",
    arrTime: "",
    arrLoc: "",
    arrFlight: "",
    depDate: "",
    depTime: "",
    depLoc: "",
    depFlight: "",
    accommRequired: "No",
    prefStay: "",
    airportPickup: "No",
    venueTrans: "No",
    returnTrans: "No",
  });

  // Validation Logic based on ARPS Document [cite: 20-88]
  const TAB_VALIDATION_RULES = {
    1: ["category"],
    2: ["fullName", "gender", "dob", "mobileWhatsapp", "email"],
    3: ["country", "city", "isMuscatKaryakartha"],
    4: [
      "passportNo",
      "passportIssueDate",
      "passportExpiryDate",
      "passportPlace",
    ],
    6: [
      "emergName",
      "emergRelation",
      "emergPhone",
      "allergies",
      "medCondition",
      "emergMeds",
      "dietary",
    ],
    7: ["respLevel", "responsibility", "vargCompleted"],
    8: ["visaReq"],
    9: [
      "arrDate",
      "arrTime",
      "arrLoc",
      "arrFlight",
      "depDate",
      "depTime",
      "depLoc",
      "depFlight",
    ],
    10: ["accommRequired"],
    11: ["airportPickup", "venueTrans", "returnTrans"],
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear specific error when user types
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const handleNumberChange = (e) => {
    const { name, value } = e.target;
    const sanitizedValue = (value || "").replace(/[^0-9+]/g, "");
    setFormData((prev) => ({ ...prev, [name]: sanitizedValue }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validateCurrentTab = () => {
    const fieldsToValidate = TAB_VALIDATION_RULES[activeTab] || [];
    const newErrors = {};
    fieldsToValidate.forEach((field) => {
      if (!formData[field] || formData[field].toString().trim() === "") {
        newErrors[field] = "This field is required";
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isFormComplete = () => {
    const allMandatoryFields = Object.values(TAB_VALIDATION_RULES).flat();
    return allMandatoryFields.every(
      (f) => formData[f] && formData[f].toString().trim() !== ""
    );
  };

  const handleNext = () => {
    if (validateCurrentTab()) {
      setActiveTab((prev) => Math.min(11, prev + 1));
    }
  };

  const handleSubmit = async () => {
    if (validateCurrentTab() && isFormComplete()) {
      setIsSubmitting(true);
      const BACKEND_URL = "https://api.arps-portal.org/v1/register";
      try {
        console.log("Submitting Data:", formData);
        await new Promise((r) => setTimeout(r, 2000));
        alert("Registration Submitted Successfully!");
      } finally {
        setIsSubmitting(false);
      }
    } else {
      alert("Please ensure all mandatory fields across all tabs are filled.");
    }
  };

  const renderComponent = () => {
    const props = {
      formData,
      handleInputChange,
      handleNumberChange,
      setFormData,
      errors,
    };
    switch (activeTab) {
      case 1:
        return <CategoryTab {...props} />;
      case 2:
        return <ProfileTab {...props} />;
      case 3:
        return <LocationTab {...props} />;
      case 4:
        return <PassportTab {...props} />;
      case 5:
        return <AccompanyingTab {...props} />;
      case 6:
        return <MedicalTab {...props} />;
      case 7:
        return <SanghTab {...props} />;
      case 8:
        return <VisaTab {...props} />;
      case 9:
        return <TravelTab {...props} />;
      case 10:
        return <AccommodationTab {...props} />;
      case 11:
        return <TransportTab {...props} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-10 flex flex-col items-center font-sans">
      <div className="w-full max-w-6xl bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200">
        {/* Tab Header */}
        <div className="flex bg-slate-100 border-b overflow-x-auto no-scrollbar  justify-evenly">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => (
            <button
              key={n}
              onClick={() => {
                if (n < activeTab || validateCurrentTab()) setActiveTab(n);
              }}
              className={`px-6 py-4 text-[10px] font-black tracking-widest transition-all border-b-4 whitespace-nowrap  ${
                activeTab === n
                  ? "border-indigo-600 text-indigo-600 bg-white"
                  : "border-transparent text-slate-400"
              }`}
            >
              TAB {n}
            </button>
          ))}
        </div>

        <div className="p-10 min-h-[450px]">{renderComponent()}</div>

        {/* Action Footer */}
        <div className="p-8 bg-slate-50 border-t flex justify-between items-center">
          <button
            onClick={() => setActiveTab((p) => Math.max(1, p - 1))}
            disabled={activeTab === 1}
            className="flex items-center font-bold text-slate-400 hover:text-indigo-600 disabled:opacity-0 transition-all"
          >
            <ChevronLeft className="w-5 h-5 mr-1" /> Back
          </button>

          {activeTab < 11 ? (
            <button
              onClick={handleNext}
              className="bg-indigo-600 text-white px-10 py-3 rounded-xl font-black shadow-lg hover:bg-indigo-700 active:scale-95 transition-all flex items-center"
            >
              Next <ChevronRight className="w-5 h-5 ml-1" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className={`px-12 py-4 rounded-xl font-black text-white shadow-xl transition-all flex items-center gap-2 ${
                isFormComplete()
                  ? "bg-green-600 hover:bg-green-700"
                  : "bg-slate-300 cursor-not-allowed"
              }`}
            >
              {isSubmitting ? "Syncing..." : "Submit Registration"}{" "}
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      {activeTab === 11 && !isFormComplete() && (
        <p className="text-red-500 text-[10px] font-bold mt-4 animate-pulse uppercase tracking-widest">
          * Mandatory fields are missing in previous tabs. Please review all
          sections.
        </p>
      )}
    </div>
  );
};

export default ARPSRegistrationSystem;
