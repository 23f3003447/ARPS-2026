import React, { useEffect, useState } from "react";
import { Users, Layers } from "lucide-react";
import { useNavigate } from "react-router-dom";

const BASE_URL = import.meta.env.VITE_BACKEND_URL;

const AdminDashboard = () => {
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchParticipants = async () => {
      const res = await fetch(`${BASE_URL}/admin/dashboard/participants`, {
        credentials: "include",
      });
      const data = await res.json();
      setParticipants(data);
      setLoading(false);
    };

    fetchParticipants();
  }, []);

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* HEADER */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">
          Admin Dashboard
        </h1>
        <p className="text-sm text-slate-500">
          Manage participants and teams
        </p>
      </div>

      {/* ACTION CARDS */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <div
          onClick={() => navigate("/admin/teams")}
          className="bg-white p-5 rounded-xl shadow cursor-pointer hover:shadow-md"
        >
          <Layers className="text-blue-600 mb-2" />
          <h3 className="font-semibold text-slate-800">Teams</h3>
          <p className="text-xs text-slate-500">Manage team modules</p>
        </div>
        {/* Approve Volunteers */}
        <div
          onClick={() => navigate("/admin/volunteers")}
          className="bg-white p-5 rounded-xl shadow cursor-pointer hover:shadow-md"
        >
          <Users className="text-purple-600 mb-2" />
          <h3 className="font-semibold">Approve Volunteers</h3>
        </div>
        
        <div className="bg-white p-5 rounded-xl shadow">
          <Users className="text-green-600 mb-2" />
          <h3 className="font-semibold text-slate-800">
            Total Participants
          </h3>
          <p className="text-xl font-bold">{participants.length}</p>
        </div>
      </div>
      <h2 className="text-lg font-semibold mb-3 text-slate-700">
  Participants
</h2>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="p-3">Sr No.</th>
              <th className="p-3">Badge</th>
              <th>Photo</th>
              <th>Name</th>
              <th>Pranth</th>
              <th>Country</th>
              <th>Visa</th>
            </tr>
          </thead>

          <tbody>
            {participants.map((p, index) => (
              <tr key={p.badge_id} className="border-t text-center">
                <td>{index + 1}</td>
                <td>{p.badge_id}</td>

                <td>
                  <img
                    src={`${BASE_URL}/${p.photo}`}
                    className="w-10 h-10 rounded-full mx-auto"
                  />
                </td>

                <td className="font-medium">{p.full_name}</td>
                <td>{p.pranth}</td>
                <td>{p.country}</td>

                <td>
                  <span
                    className={`px-2 py-1 rounded text-xs font-semibold ${
                      p.visa_status === "Approved"
                        ? "bg-green-100 text-green-600"
                        : p.visa_status === "Pending"
                        ? "bg-yellow-100 text-yellow-600"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {p.visa_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminDashboard;