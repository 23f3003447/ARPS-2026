import React, { useState } from "react";
import { Mail, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// --- Helper Components ---

const InputGroup = ({
  label,
  icon: Icon,
  children,
  required = false,
  error,
}) => (
  <div className="mb-5">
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

const inputClasses = (hasIcon, hasError = false) => `
  block w-full rounded-lg border p-3 text-gray-900 
  outline-none transition-all
  ${hasIcon ? "pl-10" : ""}
  ${
    hasError
      ? "bg-red-50 border-red-500 focus:ring-red-500 focus:border-red-500"
      : "bg-gray-50 border-gray-300 focus:ring-blue-500 focus:border-blue-500"
  }
`;

// --- Main Component ---

const ArpsLoginPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const { user, setUser } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validateForm = () => {
    let newErrors = {};
    let isValid = true;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = "Invalid email address";
    }

    if (!formData.password.trim()) {
      newErrors.password = "Password is required";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      isValid = false;
    }

    return isValid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);
    setErrors({});

    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/auth/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
          credentials: "include", // Include cookies if your backend uses them for sessions
        },
      );

      const result = await response.json();
      if (response.status === 403) {
        setStatusMessage({
          type: "error",
          text:
            result.detail?.message || // Safe check for the object
            result.detail || // Fallback if detail is just a string
            "Your account is pending admin approval.", // Final fallback
        });
      } else if (response.ok) {
        setStatusMessage({
          type: "success",
          text: "Login successful! Redirecting...",
        });
        navigate("/dashboard", { replace: true });
        setUser({
          userId: result.userId,
          name: result.name,
          role: result.role,
          team: result.team,
          display_role: result.display_role,
        });
      } else {
        setStatusMessage({
          type: "error",
          text: result.message || "Invalid email or password.",
        });
      }
    } catch (error) {
      setStatusMessage({ type: "error", text: "Network connection failed." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex font-sans">
      {/* --- Left Half: FULL PAGE LOGO --- */}
      <div className="hidden lg:block lg:w-1/2 relative bg-blue-900">
        <img
          src="/logo.jpeg"
          alt="ARPS Logo"
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Optional: Slight dark overlay to ensure it looks distinct from the white form */}
        <div className="absolute inset-0 bg-black/10"></div>
      </div>

      {/* --- Right Half: Login Form --- */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-4 sm:p-8 bg-gray-50">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="bg-white px-8 pt-10 pb-6 text-center">
            {/* Mobile-only logo (Since left side is hidden on mobile) */}
            <div className="lg:hidden mx-auto bg-blue-50 w-24 h-24 rounded-full flex items-center justify-center mb-6 overflow-hidden">
              <img
                src="/logo.jpeg"
                alt="ARPS Logo"
                className="w-full h-full object-cover"
              />
            </div>

            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              Welcome Back
            </h2>
            <p className="text-gray-500 text-sm mt-2">
              Please enter your details to sign in
            </p>
          </div>

          {/* Form */}
          <form
            onSubmit={handleSubmit}
            className="px-8 pb-8 pt-2 space-y-5"
            noValidate
          >
            {statusMessage && (
              <div
                className={`p-3 rounded-md text-center text-sm font-semibold border ${
                  statusMessage.type === "success"
                    ? "bg-green-50 text-green-700 border-green-200"
                    : "bg-red-50 text-red-700 border-red-200"
                }`}
              >
                {statusMessage.text}
              </div>
            )}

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
                className={inputClasses(true, !!errors.email)}
                placeholder="you@example.com"
              />
            </InputGroup>

            <InputGroup
              label="Password"
              icon={Lock}
              required
              error={errors.password}
            >
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                className={`${inputClasses(true, !!errors.password)} pr-10`}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </InputGroup>

            <div className="flex items-center justify-end text-sm mt-2">
              <Link
                to="/forgot-password"
                className="font-medium text-blue-700 hover:text-blue-500 transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full flex justify-center items-center text-white font-bold py-3.5 px-4 rounded-lg shadow-lg transition-all transform hover:-translate-y-0.5 
                  ${
                    isSubmitting
                      ? "bg-gray-400 cursor-not-allowed"
                      : "bg-blue-900 hover:bg-blue-800 hover:shadow-xl"
                  }`}
            >
              {isSubmitting ? "Signing in..." : "Sign In"}
              {!isSubmitting && <ArrowRight className="ml-2 h-5 w-5" />}
            </button>
          </form>

          {/* Footer */}
          <div className="bg-gray-50 px-8 py-4 border-t border-gray-100 text-center">
            <p className="text-sm text-gray-600">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="font-bold text-blue-900 hover:text-blue-700 transition-colors"
              >
                Register here
              </Link>
            </p>
          </div>
        </div>

        <p className="mt-8 text-center text-xs text-gray-400">
          &copy; 2026 ARPS Event. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default ArpsLoginPage;
