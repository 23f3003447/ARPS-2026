import React from "react";
import { Link } from "react-router-dom";
import { LogIn, UserPlus, ArrowRight, ShieldCheck } from "lucide-react";

const ArpsHomePage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col font-sans">
      {/* --- Main Hero Body --- */}
      <main className="flex-grow flex flex-col items-center justify-center text-center px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* decorative circles (optional) */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute top-20 right-10 w-72 h-72 bg-indigo-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>

        <div className="relative z-10 max-w-3xl mx-auto space-y-8">
          {/* Logo Section */}
          <div className="flex justify-center mb-6">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
              <img
                src="logo.jpeg"
                alt="ARPS Official Logo"
                className="relative h-32 w-32 sm:h-60 sm:w-60 rounded-full border-4 border-white shadow-2xl object-cover transform transition duration-500 hover:scale-105"
              />
            </div>
          </div>

          {/* Text Content */}
          <div className="space-y-4">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-gray-900 tracking-tight">
              Welcome to <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-600">
                ARPS Portal
              </span>
            </h1>
            <p className="max-w-xl mx-auto text-lg sm:text-xl text-gray-600">
              Manage your registrations, update your details, and stay connected
              with the event seamlessly.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mt-8">
            <Link
              to="/login"
              className="w-full sm:w-auto inline-flex justify-center items-center px-8 py-4 text-base font-bold rounded-xl text-white bg-blue-900 hover:bg-blue-800 transition-all transform hover:-translate-y-1 shadow-lg hover:shadow-xl"
            >
              Log In
              <LogIn className="w-4 h-4 ml-2" />
            </Link>

            <Link
              to="/register"
              className="w-full sm:w-auto inline-flex justify-center items-center px-8 py-4 text-base font-bold rounded-xl text-blue-900 bg-white border border-blue-200 hover:bg-blue-50 hover:border-blue-300 transition-all shadow-sm hover:shadow-md"
            >
              <UserPlus className="ml-2 w-5 h-5 mr-2" />
              New Registration
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ArpsHomePage;
