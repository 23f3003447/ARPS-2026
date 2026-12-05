import React from "react";
import { Link } from "react-router-dom";
import { Home, AlertTriangle, ArrowLeft } from "lucide-react";

const ArpsNotFound = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden text-center relative">
        {/* Decorative background circle */}
        <div className="absolute top-0 left-0 w-full h-2 bg-blue-900"></div>

        <div className="p-8 sm:p-10">
          {/* Icon Container */}
          <div className="mx-auto flex items-center justify-center h-24 w-24 rounded-full bg-red-50 mb-6">
            <AlertTriangle className="h-12 w-12 text-red-500 animate-pulse" />
          </div>

          {/* 404 Text */}
          <h1 className="text-6xl font-extrabold text-blue-900 tracking-tighter mb-2">
            404
          </h1>

          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Page Not Found
          </h2>

          <p className="text-gray-500 mb-8">
            The page you are looking for might have been removed, had its name
            changed, or is temporarily unavailable.
          </p>

          {/* Action Buttons */}
          <div className="space-y-3">
            <Link
              to="/"
              className="w-full flex justify-center items-center px-4 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-blue-900 hover:bg-blue-800 transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
            >
              <Home className="mr-2 h-5 w-5" />
              Go to Home
            </Link>

            <Link
              to="/login"
              className="w-full flex justify-center items-center px-4 py-3 border border-gray-200 text-base font-medium rounded-lg text-blue-900 bg-white hover:bg-gray-50 transition-colors"
            >
              <ArrowLeft className="mr-2 h-5 w-5" />
              Back to Login
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-8 py-4 border-t border-gray-100">
          <p className="text-xs text-gray-500">Error Code: 404_NOT_FOUND</p>
        </div>
      </div>
    </div>
  );
};

export default ArpsNotFound;
