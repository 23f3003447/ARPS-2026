import React, { useState } from "react";
import { Mail, ArrowRight, ArrowLeft, KeyRound } from "lucide-react";
import { Link } from "react-router-dom"; // Using Link for client-side routing

const ArpsForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [error, setError] = useState("");

  const validate = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      setError("Email is required");
      return false;
    }
    if (!emailRegex.test(email)) {
      setError("Invalid email address");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);
    setError("");

    if (!validate()) return;

    setIsSubmitting(true);

    try {
      // REPLACE with your actual API endpoint
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/auth/forgot-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
          credentials: "include", // Include cookies if your backend uses them for sessions
        },
      );

      const result = await response.json();

      if (response.ok) {
        setStatusMessage({
          type: "success",
          text: "Reset link sent! Check your inbox.",
        });
        setTimeout(() => {
          navigate("/login", { replace: true });
        }, 2000);
      } else {
        setStatusMessage({
          type: "error",
          text: result.message || "Failed to send reset link.",
        });
      }
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: "Network error. Please try again.",
      });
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
            <KeyRound className="w-8 h-8 text-blue-200" />
          </div>
          <h2 className="text-2xl font-bold tracking-wide uppercase">
            recover Password
          </h2>
          <p className="text-blue-200 text-sm mt-2">
            Enter your email to recover your password
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6" noValidate>
          {statusMessage && (
            <div
              className={`p-3 rounded-md text-center text-sm font-semibold border ${statusMessage.type === "success" ? "bg-green-100 text-green-700 border-green-200" : "bg-red-100 text-red-700 border-red-200"}`}
            >
              {statusMessage.text}
            </div>
          )}

          <div className="relative">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <div className="relative rounded-md shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                className={`block w-full rounded-lg border p-3 pl-10 text-gray-900 outline-none transition-all ${error ? "bg-red-50 border-red-500 focus:ring-red-500" : "bg-gray-50 border-gray-300 focus:ring-blue-500"}`}
                placeholder="you@example.com"
              />
            </div>
            {error && (
              <p className="mt-1 text-sm text-red-600 animate-pulse">{error}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full flex justify-center items-center text-white font-bold py-3 px-4 rounded-lg shadow-lg transition-all 
                ${isSubmitting ? "bg-gray-400 cursor-not-allowed" : "bg-blue-900 hover:bg-blue-800 hover:shadow-xl"}`}
          >
            {isSubmitting ? "Sending..." : "Send Reset Link"}
            {!isSubmitting && <ArrowRight className="ml-2 h-5 w-5" />}
          </button>
        </form>

        {/* Footer */}
        <div className="bg-gray-50 px-8 py-4 border-t border-gray-100 text-center">
          <Link
            to="/login"
            replace={true}
            className="inline-flex items-center text-sm font-bold text-blue-900 hover:text-blue-700"
          >
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ArpsForgotPassword;
