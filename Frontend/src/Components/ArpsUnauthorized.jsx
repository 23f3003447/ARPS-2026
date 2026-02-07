import React from "react";
import { Link } from "react-router-dom";
import { Lock, Home, LogIn } from "lucide-react";

const ArpsUnauthorized = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden text-center relative">
        {/* Top accent bar */}
        <div className="absolute top-0 left-0 w-full h-2 bg-red-600"></div>

        <div className="p-8 sm:p-10">
          {/* Icon Container */}
          <div className="mx-auto flex items-center justify-center h-24 w-24 rounded-full bg-red-50 mb-6 ring-8 ring-red-50/50">
            <Lock className="h-10 w-10 text-red-600" />
          </div>

          {/* Heading */}
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mb-2">
            Access Denied
          </h1>

          <p className="text-gray-500 mb-8 text-lg">
            You do not have permission to view this page. Please log in with the
            appropriate credentials.
          </p>

          {/* Action Buttons */}
          <div className="space-y-3">
            <Link
              to="/login"
              className="w-full flex justify-center items-center px-4 py-3 border border-transparent text-base font-medium rounded-xl text-white bg-blue-900 hover:bg-blue-800 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              <LogIn className="mr-2 h-5 w-5" />
              Log In
            </Link>

            <Link
              to="/"
              className="w-full flex justify-center items-center px-4 py-3 border border-gray-200 text-base font-medium rounded-xl text-gray-700 bg-white hover:bg-gray-50 transition-colors"
            >
              <Home className="mr-2 h-5 w-5" />
              Return Home
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-8 py-4 border-t border-gray-100">
          <p className="text-xs text-gray-400">Error Code: 403_FORBIDDEN</p>
        </div>
      </div>
    </div>
  );
};

export default ArpsUnauthorized;
