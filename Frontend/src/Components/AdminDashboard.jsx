import React from "react";
import { useNavigate } from "react-router-dom";

const AdminDashboard = () => {
  const navigate = useNavigate();

  const teams = [
    { id: "visa", name: "Visa Team" },
    { id: "transportation", name: "Transportation Team" },
    { id: "accommodation", name: "Accommodation Team" },
  ];

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {teams.map((team) => (
          <div
            key={team.id}
            onClick={() => navigate(`/admin/${team.id}`)}
            className="bg-white p-6 rounded-xl shadow hover:shadow-lg cursor-pointer transition"
          >
            <h2 className="text-lg font-bold text-center">{team.name}</h2>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
