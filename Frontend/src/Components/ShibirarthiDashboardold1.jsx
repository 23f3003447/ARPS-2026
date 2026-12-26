import React, { useState, useEffect } from "react";
import {
  CheckCircle,
  Plane,
  Bed,
  Bus,
  QrCode,
  User,
  Download,
  ChevronRight,
  Edit3,
} from "lucide-react";
import { Link } from "react-router-dom";

const API_BASE = import.meta.env.VITE_BACKEND_URL;

const SibirarthiDashboard = () => {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      setUserData({
        fullName: data.full_name,
        badgeId: data.badge_id,
        visaStatus: data.visa_status || "Pending",
        travel: {
          departure: data.departure_date || "Not Submitted",
          arrival: data.arrival_date || "Not Submitted",
        },
        accommodation: {
          room: data.room_number || "Pending",
          block: data.block || "Pending",
          status: "Assigned",
        },
        transport: {
          busNo: data.bus_number || "Pending",
          reporting: data.reporting_time || "TBD",
        },
        profileCompletion: data.profile_completion || 60,
      });

      setLoading(false);
    } catch (err) {
      console.error("Profile load failed", err);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        Loading Dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-10">
      {/* HEADER */}
      <header className="bg-blue-700 text-white px-6 py-4 flex justify-between items-center shadow-sm sticky top-0 z-10">
        <h1 className="text-xl font-medium tracking-wide">
          Sibirarthi Dashboard
        </h1>

        <div className="text-yellow-400 font-bold text-lg tracking-widest flex items-center gap-1">
          <span className="text-xl">??</span> ARPS
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <div className="p-4 md:p-6 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4">
        {/* LEFT PROFILE */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="h-20 bg-gradient-to-r from-blue-600 to-blue-500"></div>

            <div className="px-6 pb-6 relative">
              <div className="absolute -top-10 left-6">
                <div className="w-20 h-20 bg-white rounded-full p-1 shadow-sm">
                  <div className="w-full h-full bg-slate-100 rounded-full flex items-center justify-center">
                    <User size={32} className="text-slate-400" />
                  </div>
                </div>
              </div>

              <Link
                to="/edit-profile"
                className="absolute top-4 right-6 text-sm text-blue-600 font-medium flex items-center gap-1 hover:text-blue-700 transition-colors bg-blue-50 px-3 py-1.5 rounded-md"
              >
                <Edit3 size={14} /> Edit
              </Link>

              <div className="pt-14">
                <h2 className="text-xl font-bold text-slate-800">
                  {userData.fullName}
                </h2>
                <p className="text-sm text-slate-500 font-medium">
                  ID: {userData.badgeId}
                </p>
              </div>

              {/* Profile Completion */}
              <div className="w-full mt-5 pt-4 border-t border-slate-100">
                <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5">
                  <span>Profile Completion</span>
                  <span className="text-green-600">
                    {userData.profileCompletion}%
                  </span>
                </div>

                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className="bg-green-500 h-1.5 rounded-full"
                    style={{ width: `${userData.profileCompletion}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* QR Badge */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center gap-4">
            <div className="bg-white border-2 border-slate-100 p-2 rounded-lg shrink-0">
              <QrCode size={70} className="text-slate-800" />
            </div>

            <div className="flex-1">
              <h3 className="text-sm font-bold text-slate-800 mb-1">
                E-Badge Ready
              </h3>

              <p className="text-xs text-slate-500 mb-3">
                ARPS 2027 Entry Pass
              </p>

              <button className="text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 px-3 rounded-md transition-colors flex items-center gap-1.5 w-max">
                <Download size={14} /> Download
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE MODULES */}
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-lg font-bold text-slate-800">
              Logistics Overview
            </h2>

            <span className="text-xs font-medium text-slate-500 bg-slate-200 px-2.5 py-1 rounded-full">
              4 Modules Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ModuleCard
              icon={<CheckCircle size={22} className="text-green-600" />}
              title="Visa Status"
              value={userData.visaStatus}
              subValue="Documentation verified"
              bgColor="bg-green-50"
            />

            <ModuleCard
              icon={<Plane size={22} className="text-blue-600" />}
              title="Travel Itinerary"
              value={`Dep: ${userData.travel.departure}`}
              subValue={`Arr: ${userData.travel.arrival}`}
              bgColor="bg-blue-50"
            />

            <ModuleCard
              icon={<Bed size={22} className="text-indigo-600" />}
              title="Accommodation"
              value={`Room ${userData.accommodation.room}`}
              subValue={`Block ${userData.accommodation.block}`}
              bgColor="bg-indigo-50"
            />

            <ModuleCard
              icon={<Bus size={22} className="text-orange-600" />}
              title="Local Transport"
              value={`Bus ${userData.transport.busNo}`}
              subValue={`Reporting: ${userData.transport.reporting}`}
              bgColor="bg-orange-50"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const ModuleCard = ({ icon, title, value, subValue, bgColor }) => (
  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer group flex flex-col justify-between h-40">
    <div className="flex items-center gap-3">
      <div
        className={`w-10 h-10 rounded-lg ${bgColor} flex items-center justify-center`}
      >
        {icon}
      </div>
      <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider">
        {title}
      </h3>
    </div>

    <div className="mt-auto">
      <div className="text-xl font-bold text-slate-800">{value}</div>

      <div className="flex items-center justify-between mt-1">
        <p className="text-xs text-slate-500 font-medium truncate pr-2">
          {subValue}
        </p>

        <ChevronRight
          size={16}
          className="text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all"
        />
      </div>
    </div>
  </div>
);

export default SibirarthiDashboard;
