import React, { useState } from "react";
import { Mail, Lock, LogIn, ArrowRight, Eye, EyeOff } from "lucide-react"; // Added Eye, EyeOff
import { Link } from "react-router-dom";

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
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  // New state for toggling password visibility
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error instantly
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
      // REPLACE with your actual Login API endpoint
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        },
      );

      const result = await response.json();

      if (response.ok) {
        setStatusMessage({
          type: "success",
          text: "Login successful! Redirecting...",
        });
        console.log("Login Token:", result.token);
        // TODO: Redirect user to dashboard
        // window.location.href = '/dashboard';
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="bg-blue-900 px-8 py-8 text-white text-center">
          <div className="mx-auto bg-blue-800 w-16 h-16 rounded-full flex items-center justify-center mb-4">
            {/* <LogIn className="w-8 h-8 text-blue-200" /> */}
            <img
              src="/src/assets/logo.jpeg"
              alt="ARPS Logo"
              srcSet=""
              className="rounded-full "
            />
          </div>
          <h2 className="text-3xl font-bold tracking-wide uppercase">
            Welcome
          </h2>
          <p className="text-blue-200 text-sm mt-2">
            Sign in to access your ARPS dashboard
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-2" noValidate>
          {statusMessage && (
            <div
              className={`mb-4 p-3 rounded-md text-center text-sm font-semibold border ${statusMessage.type === "success" ? "bg-green-100 text-green-700 border-green-200" : "bg-red-100 text-red-700 border-red-200"}`}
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
              // Toggle type between text and password
              type={showPassword ? "text" : "password"}
              name="password"
              value={formData.password}
              onChange={handleChange}
              // Added pr-10 to prevent text from overlapping with the eye icon
              className={`${inputClasses(true, !!errors.password)} pr-10`}
              placeholder="••••••••"
            />

            {/* Toggle Button Positioned Absolute Right */}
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

          {/* Changed justify-between to justify-end since "Remember me" is gone */}
          <div className="flex items-center justify-end text-sm mb-6">
            <Link
              to="/forgot-password"
              replace={true}
              className="font-medium text-blue-700 hover:text-blue-500"
            >
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full flex justify-center items-center text-white font-bold py-3 px-4 rounded-lg shadow-lg transition-all 
                ${isSubmitting ? "bg-gray-400 cursor-not-allowed" : "bg-blue-900 hover:bg-blue-800 hover:shadow-xl"}`}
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
              className="font-bold text-blue-900 hover:text-blue-700"
            >
              Register here
            </Link>
          </p>
        </div>
      </div>

      <p className="mt-8 text-center text-xs text-gray-500">
        &copy; 2024 ARPS Organization. All rights reserved.
      </p>
    </div>
  );
};

export default ArpsLoginPage;
