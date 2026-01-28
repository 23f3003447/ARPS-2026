import React, { useState } from "react";
import { Mail, Lock, LogIn, ShieldAlert } from "lucide-react";

const ARPSLogin = () => {
  const [loginData, setLoginData] = useState({
    email: "",
    password: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setLoginData((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Definition: Login uses Email as Username and Passport as Password [cite: 25, 37]
    try {
      console.log("Authenticating with ARPS ERP:", loginData);
      // Simulate API latency for ERP authentication
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Basic simulation logic
      if (loginData.email && loginData.password) {
        alert("Login Successful! Redirecting to ARPS Dashboard.");
      } else {
        setError("Invalid Username or Password.");
      }
    } catch (err) {
      setError("Server error. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200">
        {/* Branding Header */}
        <div className="bg-indigo-900 p-10 text-white text-center">
          <h1 className="text-3xl font-black tracking-tighter italic">
            ARPS LOGIN
          </h1>
        </div>

        <form onSubmit={handleLogin} className="p-10 space-y-6">
          {/* Email / Username Field */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
              Username *{" "}
            </label>
            <div className="flex items-center border-2 border-slate-100 rounded-2xl px-4 py-3 focus-within:border-indigo-600 transition-all">
              <Mail className="w-5 h-5 text-slate-300 mr-3" />
              <input
                name="email"
                type="email"
                required
                value={loginData.email}
                onChange={handleInputChange}
                placeholder="email@arps.org"
                className="bg-transparent w-full outline-none text-sm font-semibold"
              />
            </div>
          </div>

          {/* Password / Passport Field */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
              Password *{" "}
            </label>
            <div className="flex items-center border-2 border-slate-100 rounded-2xl px-4 py-3 focus-within:border-indigo-600 transition-all">
              <Lock className="w-5 h-5 text-slate-300 mr-3" />
              <input
                name="password"
                type="password"
                required
                value={loginData.password}
                onChange={handleInputChange}
                placeholder="••••••••"
                className="bg-transparent w-full outline-none text-sm font-semibold"
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-50 p-3 rounded-xl flex items-center gap-2 text-red-600 border border-red-100">
              <ShieldAlert className="w-4 h-4" />
              <span className="text-[11px] font-bold">{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black text-sm shadow-xl shadow-indigo-100 hover:bg-indigo-700 hover:scale-[1.02] transition-all transform active:scale-95 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              "AUTHENTICATING..."
            ) : (
              <>
                SIGN IN <LogIn className="w-4 h-4" />
              </>
            )}
          </button>

          <div className="text-center pt-4">
            <p className="text-xs text-slate-400 font-medium">
              Forgot password? Please contact the{" "}
              <span className="text-indigo-600 font-bold cursor-pointer">
                ARPS Admin
              </span>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ARPSLogin;
