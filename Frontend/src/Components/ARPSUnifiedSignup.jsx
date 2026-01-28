import React, { useState } from "react";
import {
  UserCircle,
  ShieldCheck,
  Globe,
  Calendar,
  Mail,
  Lock,
  Phone,
  MapPin,
  Briefcase,
} from "lucide-react";

const ARPSUnifiedSignup = () => {
  const [userType, setUserType] = useState("participant"); // Toggle between 'participant' and 'karyakartha'
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    // Shared Fields
    email: "",
    dob: "",
    // Karyakartha Specific [cite: 10, 25, 27]
    fullName: "",
    mobileCountryCode: "+968",
    mobileNumber: "",
    pranth: "",
    department: "",
    // Participant Specific [cite: 37]
    passportNo: "",
  });

  // Country code options as per ARPS Masters
  const countryCodes = [
    { code: "+968", country: "Oman" },
    { code: "+971", country: "UAE" },
    { code: "+91", country: "India" },
    { code: "+973", country: "Bahrain" },
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const handleNumberChange = (e) => {
    const { name, value } = e.target;
    const sanitized = value.replace(/[^0-9]/g, "");
    setFormData((prev) => ({ ...prev, [name]: sanitized }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.email) newErrors.email = "Username (Email) is required";
    if (!formData.dob) newErrors.dob = "Date of birth is required ";

    if (userType === "karyakartha") {
      if (!formData.fullName) newErrors.fullName = "Name is required ";
      if (!formData.mobileNumber)
        newErrors.mobileNumber = "Mobile number is required ";
      if (!formData.pranth) newErrors.pranth = "Pranth is required ";
      if (!formData.department) newErrors.department = "Department is required";
    } else {
      if (!formData.passportNo)
        newErrors.passportNo = "Passport (Password) is required ";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      console.log(`Submitting ${userType} registration:`, formData);
      alert(`${userType.toUpperCase()} registration data sent to ERP `);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200">
        {/* Header & Toggle */}
        <div className="bg-indigo-900 p-8 text-white text-center relative">
          <h1 className="text-2xl font-black tracking-tight mb-6 italic">
            ARPS PORTAL SIGNUP
          </h1>
          <div className="flex bg-white/10 p-1 rounded-2xl backdrop-blur-md max-w-sm mx-auto">
            <button
              onClick={() => {
                setUserType("participant");
                setErrors({});
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black transition-all ${userType === "participant" ? "bg-white text-indigo-900 shadow-lg" : "text-indigo-200 hover:text-white"}`}
            >
              <UserCircle className="w-4 h-4" /> PARTICIPANT
            </button>
            <button
              onClick={() => {
                setUserType("karyakartha");
                setErrors({});
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black transition-all ${userType === "karyakartha" ? "bg-white text-indigo-900 shadow-lg" : "text-indigo-200 hover:text-white"}`}
            >
              <ShieldCheck className="w-4 h-4" /> KARYAKARTHA
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-10 space-y-5 ">
          {/* Shared Username Field (Email) */}
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
              Full Name *
            </label>
            <div className="flex items-center border-2 border-slate-100 rounded-2xl px-4 py-3 focus-within:border-indigo-600 transition-all">
              <UserCircle className="w-5 h-5 text-slate-400 mr-3" />
              <input
                name="fullName"
                type="text"
                value={formData.fullName}
                onChange={handleInputChange}
                placeholder="As per Passport"
                className="bg-transparent w-full outline-none text-sm font-semibold"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
              Email Address *
            </label>
            <div
              className={`flex items-center border-2 rounded-2xl px-4 py-3 transition-all ${errors.email ? "border-red-500 bg-red-50" : "border-slate-100 focus-within:border-indigo-600"}`}
            >
              <Mail className="w-5 h-5 text-slate-400 mr-3" />
              <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="email@arps.org"
                className="bg-transparent w-full outline-none text-sm font-semibold"
              />
            </div>
            {errors.email && (
              <p className="text-red-500 text-[10px] font-bold ml-1">
                {errors.email}
              </p>
            )}
          </div>

          {/* User-Specific Fields */}
          {userType === "participant" ? (
            /* PARTICIPANT VIEW */

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                Passport Number *
              </label>
              <div
                className={`flex items-center border-2 rounded-2xl px-4 py-3  ${errors.passportNo ? "border-red-500 bg-red-50" : "border-slate-100 focus-within:border-indigo-600"}`}
              >
                <Lock className="w-5 h-5 text-slate-400 mr-3" />
                <input
                  name="passportNo"
                  type="text"
                  value={formData.passportNo}
                  onChange={handleInputChange}
                  placeholder="Enter Passport No"
                  className="bg-transparent w-full outline-none text-sm font-semibold"
                />
              </div>
            </div>
          ) : (
            /* KARYAKARTHA VIEW */
            <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                    Mobile Number *
                  </label>
                  <div className="flex border-2 border-slate-100 rounded-2xl overflow-hidden focus-within:border-indigo-600 transition-all">
                    <select
                      name="mobileCountryCode"
                      value={formData.mobileCountryCode}
                      onChange={handleInputChange}
                      className="bg-slate-50 border-r border-slate-100 px-2 py-3 text-xs font-bold outline-none"
                    >
                      {countryCodes.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} ({c.country})
                        </option>
                      ))}
                    </select>
                    <input
                      name="mobileNumber"
                      type="text"
                      value={formData.mobileNumber}
                      onChange={handleNumberChange}
                      placeholder="Number"
                      className="flex-grow px-4 py-3 text-sm font-semibold outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                    Pranth *
                  </label>
                  <div className="flex items-center border-2 border-slate-100 rounded-2xl px-4 py-3 focus-within:border-indigo-600 transition-all">
                    <MapPin className="w-5 h-5 text-slate-400 mr-3" />
                    <input
                      name="pranth"
                      type="text"
                      value={formData.pranth}
                      onChange={handleInputChange}
                      placeholder="State/Region"
                      className="bg-transparent w-full outline-none text-sm font-semibold"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                  Department *
                </label>
                <div className="flex items-center border-2 border-slate-100 rounded-2xl px-4 py-3 focus-within:border-indigo-600 transition-all">
                  <Briefcase className="w-5 h-5 text-slate-400 mr-3" />
                  <input
                    name="department"
                    type="text"
                    value={formData.department}
                    onChange={handleInputChange}
                    placeholder="Assigned Department"
                    className="bg-transparent w-full outline-none text-sm font-semibold"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Shared DOB Field */}
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
              Date of Birth *
            </label>
            <div
              className={`flex items-center border-2 rounded-2xl px-4 py-3 transition-all ${errors.dob ? "border-red-500 bg-red-50" : "border-slate-100 focus-within:border-indigo-600"}`}
            >
              <Calendar className="w-5 h-5 text-slate-400 mr-3" />
              <input
                name="dob"
                type="date"
                value={formData.dob}
                onChange={handleInputChange}
                className="bg-transparent w-full outline-none text-sm font-semibold"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black text-sm shadow-xl shadow-indigo-100 hover:bg-indigo-700 hover:scale-[1.01] transition-all transform active:scale-95 mt-6"
          >
            CREATE {userType.toUpperCase()} ACCOUNT
          </button>
        </form>

        <div className="p-6 bg-slate-50 border-t border-slate-100 text-center">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
            ARPS ERP Security & Compliance System
          </p>
        </div>
      </div>
    </div>
  );
};

export default ARPSUnifiedSignup;
