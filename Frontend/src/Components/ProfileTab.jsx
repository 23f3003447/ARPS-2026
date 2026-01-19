const ProfileTab = ({
  formData,
  handleInputChange,
  handleNumberChange,
  errors,
}) => (
  <div className="space-y-6 animate-in fade-in">
    <h2 className="text-2xl font-bold text-slate-800">2. Personal Profile</h2>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="col-span-2">
        <label className="text-xs font-bold text-slate-500 uppercase">
          Full Name (As per Passport) *
        </label>
        <input
          name="fullName"
          value={formData.fullName}
          onChange={handleInputChange}
          className={`w-full border p-3 rounded-xl ${
            errors.fullName ? "border-red-500 bg-red-50" : "border-slate-200"
          } `}
          placeholder="Full Name"
        />
        {errors.fullName && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.fullName}
          </p>
        )}
      </div>
      <div>
        <label className="text-xs font-bold text-slate-500 uppercase">
          WhatsApp Number *
        </label>
        <input
          name="mobileWhatsapp"
          value={formData.mobileWhatsapp}
          onChange={handleNumberChange}
          className={`w-full border p-3 rounded-xl ${
            errors.mobileWhatsapp
              ? "border-red-500 bg-red-50"
              : "border-slate-200"
          }`}
          placeholder="Numbers only"
        />
        {errors.mobileWhatsapp && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.mobileWhatsapp}
          </p>
        )}
      </div>
      <div>
        <label className="text-xs font-bold text-slate-500 uppercase">
          Email Address *
        </label>
        <input
          type="email"
          name="email"
          value={formData.email}
          onChange={handleInputChange}
          className={`w-full border p-3 rounded-xl ${
            errors.email ? "border-red-500 bg-red-50" : "border-slate-200"
          }`}
          placeholder="email@example.com"
        />
        {errors.email && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.email}
          </p>
        )}
      </div>
      <div>
        <label className="text-xs font-bold text-slate-500 uppercase">
          Date of Birth *
        </label>
        <input
          type="date"
          name="dob"
          value={formData.dob}
          onChange={handleInputChange}
          className={`w-full border p-3 rounded-xl ${
            errors.dob ? "border-red-500 bg-red-50" : "border-slate-200"
          }`}
        />
        {errors.dob && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.dob}
          </p>
        )}
      </div>
      <div>
        <label className="text-xs font-bold text-slate-500 uppercase">
          Gender *
        </label>
        <select
          name="gender"
          value={formData.gender}
          onChange={handleInputChange}
          className={`w-full border p-3 rounded-xl ${
            errors.gender ? "border-red-500 bg-red-50" : "border-slate-200"
          }`}
        >
          <option value="">Select</option>
          <option>Male</option>
          <option>Female</option>
        </select>
        {errors.gender && (
          <p className="text-red-500 text-[10px] mt-1 font-bold italic">
            {errors.gender}
          </p>
        )}
      </div>
    </div>
  </div>
);
export default ProfileTab;
