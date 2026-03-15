import React from "react";
import { Link } from "react-router-dom";

const Header = () => {
  return (
    <header className="sticky top-0 z-50 w-full bg-blue-700 text-white shadow-md border-b border-blue-800">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-3 flex items-center justify-between">
        {/* 🌅 Clickable Logo pointing to Dashboard */}
        <Link
          to="/dashboard"
          className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          aria-label="Go to Dashboard"
        >
          <div className="text-yellow-400 font-bold text-xl tracking-widest flex items-center gap-1.5">
            <span className="text-2xl drop-shadow-sm">🌅</span> ARPS
          </div>
          <span className="hidden sm:block text-sm font-medium border-l border-blue-500 pl-3 ml-1 text-blue-100">
            Event Portal
          </span>
        </Link>

        {/* 👤 Right Side Placeholder (Optional: Profile Icon / Logout) */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col items-end mr-2">
            <span className="text-xs font-bold text-blue-100">
              Portal Access
            </span>
            <span className="text-[10px] text-blue-300">Secure Session</span>
          </div>

          {/* Simple Profile Avatar Placeholder */}
          <Link
            to="/dashboard"
            className="w-9 h-9 rounded-full bg-blue-600 border-2 border-blue-400 flex items-center justify-center hover:bg-blue-500 transition-colors shadow-inner"
          >
            <span className="text-sm font-bold text-white">👤</span>
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
