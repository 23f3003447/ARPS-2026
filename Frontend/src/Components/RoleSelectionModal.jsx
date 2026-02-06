import React from "react";
import { Users, UserCheck } from "lucide-react";

const RoleSelectionModal = ({ onSelect }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 transition-all duration-300">
      {/* The Modal Box itself (White container remains opaque) */}
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden transform transition-all scale-100 animate-fade-in-up">
        <div className="bg-blue-900 p-6 text-center">
          <h2 className="text-2xl font-bold text-white uppercase tracking-wider">
            Welcome
          </h2>
          <p className="text-blue-100 mt-2">
            To begin registration, please tell us who you are.
          </p>
        </div>

        <div className="p-8 grid grid-cols-1 gap-5">
          {/* Participant Button */}
          <button
            onClick={() => onSelect("participant")}
            className="group flex items-center p-5 border-2 border-gray-100 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <div className="bg-blue-100 p-4 rounded-full group-hover:bg-blue-200 transition-colors">
              <Users className="w-8 h-8 text-blue-700" />
            </div>
            <div className="ml-5 text-left">
              <h3 className="text-xl font-bold text-gray-800 group-hover:text-blue-800 transition-colors">
                Sibirarthi
              </h3>
              <p className="text-gray-500 text-sm mt-1">
                I am attending the event as a participant.
              </p>
            </div>
          </button>

          {/* Karyakarta Button */}
          <button
            onClick={() => onSelect("karyakarta")}
            className="group flex items-center p-5 border-2 border-gray-100 rounded-xl hover:border-green-500 hover:bg-green-50 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <div className="bg-green-100 p-4 rounded-full group-hover:bg-green-200 transition-colors">
              <UserCheck className="w-8 h-8 text-green-700" />
            </div>
            <div className="ml-5 text-left">
              <h3 className="text-xl font-bold text-gray-800 group-hover:text-green-800 transition-colors">
                Karyakarta
              </h3>
              <p className="text-gray-500 text-sm mt-1">
                I am an active volunteer/organizer.
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoleSelectionModal;
