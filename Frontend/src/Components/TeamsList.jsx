import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const BASE_URL = import.meta.env.VITE_BACKEND_URL;

const TeamsList = () => {
  const [teams, setTeams] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTeams = async () => {
      const res = await fetch(`${BASE_URL}/admin/teams`, {
        credentials: "include",
      });
      const data = await res.json();
      setTeams(data);
    };

    fetchTeams();
  }, []);

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-4">Teams</h1>

      <div className="grid gap-4">
        {teams.map((team) => (
          <div
            key={team.name}
            onClick={() =>
              team.name === "Visa" &&
              navigate("/admin/team/visa")
            }
            className="p-4 bg-white shadow rounded cursor-pointer hover:bg-gray-50"
          >
            {team.name}
          </div>
        ))}
      </div>
    </div>
  );
};

export default TeamsList;