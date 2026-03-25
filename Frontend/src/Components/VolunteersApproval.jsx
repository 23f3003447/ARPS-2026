import React, { useEffect, useState } from "react";

const BASE_URL = import.meta.env.VITE_BACKEND_URL;

const VolunteersApproval = () => {

  // 🔴 NEW: Store pending volunteers
  const [volunteers, setVolunteers] = useState([]);

  // 🔴 NEW: Store teams (Visa, Travel, etc.)
  const [teams, setTeams] = useState([]);

  // 🔴 NEW: Store selected team per volunteer
  const [selectedTeam, setSelectedTeam] = useState({});

  const [loading, setLoading] = useState(true);

  // 🟡 MODIFIED: Fetch pending volunteers
  const fetchVolunteers = async () => {
    try {
      const res = await fetch(`${BASE_URL}/admin/pending-volunteers`, {
        credentials: "include",
      });

      const data = await res.json();
      setVolunteers(data);
    } catch (err) {
      console.error("Error fetching volunteers:", err);
    }
  };

  // 🔴 NEW: Fetch available teams from backend
  const fetchTeams = async () => {
    try {
      const res = await fetch(`${BASE_URL}/admin/teams`, {
        credentials: "include",
      });

      const data = await res.json();
      setTeams(data);
    } catch (err) {
      console.error("Error fetching teams:", err);
    }
  };

  // 🟡 MODIFIED: Load both volunteers + teams
  useEffect(() => {
    const init = async () => {
      await fetchVolunteers();
      await fetchTeams();
      setLoading(false);
    };

    init();
  }, []);

  // 🟡 MODIFIED: Approve with dynamic team selection
  const approve = async (id) => {
    try {
      const team = selectedTeam[id];

      // 🔴 NEW: Validation for team selection
      if (!team) {
        alert("Please select a team before approving");
        return;
      }

      const formData = new FormData();
      formData.append("volunteer_id", id);
      formData.append("team_name", team); // 🔴 NEW dynamic team

      const res = await fetch(`${BASE_URL}/admin/approve-volunteer`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      if (!res.ok) {
        throw new Error("Approval failed");
      }

      alert("Volunteer Approved!");

      // 🔴 NEW: Refresh list after approval
      fetchVolunteers();

    } catch (err) {
      console.error(err);
      alert("Error approving volunteer");
    }
  };

  if (loading) return <p className="p-6">Loading...</p>;

  return (
    <div className="p-6 bg-slate-50 min-h-screen">

      {/* 🔴 NEW: Page Title */}
      <h1 className="text-xl font-bold mb-6">Pending Volunteers</h1>

      {volunteers.length === 0 ? (
        <p className="text-slate-500">No pending volunteers</p>
      ) : (

        <div className="grid gap-4">

          {volunteers.map((v) => (
            <div
            key={v.volunteerId}
            className="bg-white p-5 rounded-xl shadow flex justify-between items-center"
            >

            {/* 🔴 LEFT: PHOTO + INFO */}
            <div className="flex items-center gap-4">

                {/* 🔴 NEW: PROFILE PHOTO */}
                <img
                src={`${BASE_URL}/${v.photo}`}
                alt="Profile"
                className="w-12 h-12 rounded-full object-cover border"
                />

                {/* TEXT INFO */}
                <div>
                <h3 className="font-semibold text-slate-800">
                    {v.fullName}
                </h3>

                <p className="text-sm text-slate-500">
                    {v.email}
                </p>

                <p className="text-xs text-slate-400">
                    {v.vibhag || "-"} / {v.bhag || "-"} / {v.yoga || "-"}
                </p>
                </div>
            </div>

            {/* 🔴 RIGHT: ACTIONS */}
            <div className="flex items-center gap-3">

                {/* TEAM SELECT */}
                <select
                className="border border-slate-300 px-3 py-1.5 rounded-lg text-sm"
                value={selectedTeam[v.volunteerId] || ""}
                onChange={(e) =>
                    setSelectedTeam((prev) => ({
                    ...prev,
                    [v.volunteerId]: e.target.value,
                    }))
                }
                >
                <option value="">Select Team</option>
                {teams.map((t) => (
                    <option key={t.id} value={t.name}>
                    {t.name}
                    </option>
                ))}
                </select>

                {/* APPROVE BUTTON */}
                <button
                onClick={() => approve(v.volunteerId)}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
                >
                Approve
                </button>

            </div>
            </div>
          ))}

        </div>
      )}
    </div>
  );
};

export default VolunteersApproval;