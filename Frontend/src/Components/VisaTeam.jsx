import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const BASE_URL = import.meta.env.VITE_BACKEND_URL;

const VisaTeam = () => {
  const [data, setData] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${BASE_URL}/admin/teams/visa`, {
      credentials: "include",
    })
      .then((res) => res.json())
      .then(setData);
  }, []);

  if (!data) return <p className="p-6">Loading...</p>;

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <h1 className="text-xl font-bold mb-6">Visa Team</h1>

      {/* TEAM LEAD */}
      {data.lead && (
        <div className="bg-blue-600 text-white p-6 rounded-xl mb-6 flex items-center gap-4 shadow">
          <img
            src={`${BASE_URL}/${data.lead.photo}`}
            className="w-16 h-16 rounded-full border-2 border-white"
          />
          <div>
            <h3 className="text-lg font-bold">{data.lead.name}</h3>
            <p className="text-sm opacity-80">
              {data.lead.vibhag} / {data.lead.bhag} / {data.lead.yoga}
            </p>
          </div>
        </div>
      )}
        <h2 className="text-lg font-semibold mb-3 text-slate-700">
        Team Members
        </h2>
      {/* MEMBERS */}
      <div className="grid md:grid-cols-3 gap-4">
        {data.members.map((m) => (
          <div
            key={m.id}
            onClick={() => navigate(`/admin/visa/member/${m.id}`)}
            className="bg-white p-4 rounded-xl shadow hover:shadow-md cursor-pointer"
          >
            <img
              src={`${BASE_URL}/${m.photo}`}
              className="w-12 h-12 rounded-full mb-2"
            />
            <h3 className="font-semibold">{m.name}</h3>
            <p className="text-xs text-slate-500">
              {m.vibhag} / {m.bhag}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default VisaTeam;