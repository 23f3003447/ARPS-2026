import React, { useEffect, useState } from "react";

const BASE_URL = import.meta.env.VITE_BACKEND_URL;

const TeamMemberDashboard = () => {
  const [members, setMembers] = useState([]);
  const [participants, setParticipants] = useState([]);

  useEffect(() => {
    fetch(`${BASE_URL}/member/team`, { credentials: "include" })
      .then(res => res.json())
      .then(setMembers);

    fetch(`${BASE_URL}/member/participants`, { credentials: "include" })
      .then(res => res.json())
      .then(setParticipants);
  }, []);

  const updateDetails = async (p) => {
    const formData = new FormData();
    formData.append("participant_id", p.participant_id);
    formData.append("agency", p.agency || "");
    formData.append("locality", p.locality || "");

    await fetch(`${BASE_URL}/member/update-details`, {
      method: "POST",
      body: formData,
      credentials: "include"
    });

    alert("Updated!");
  };

  const uploadVisa = async (file, participant_id) => {
    const formData = new FormData();
    formData.append("participant_id", participant_id);
    formData.append("visaFile", file);

    await fetch(`${BASE_URL}/member/upload-visa`, {
      method: "POST",
      body: formData,
      credentials: "include"
    });

    alert("Visa Uploaded!");
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">

      {/* TEAM MEMBERS */}
      <h2 className="text-lg font-semibold mb-3">Team Members</h2>
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        {members.map(m => (
          <div key={m.id} className="bg-white p-4 rounded-xl shadow">
            <img src={`${BASE_URL}/${m.photo}`} className="w-12 h-12 rounded-full mb-2"/>
            <h3>{m.name}</h3>
          </div>
        ))}
      </div>

      {/* PARTICIPANTS */}
      <h2 className="text-lg font-semibold mb-3">My Participants</h2>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-100">
            <tr>
              <th>Badge</th>
              <th>Name</th>
              <th>Agency</th>
              <th>Locality</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {participants.map(p => (
              <tr key={p.participant_id} className="border-t text-center">

                <td>{p.badge_id}</td>
                <td>{p.name}</td>

                <td>
                  <input
                    value={p.agency || ""}
                    onChange={(e) => p.agency = e.target.value}
                    className="border px-2 py-1"
                  />
                </td>

                <td>
                  <input
                    value={p.locality || ""}
                    onChange={(e) => p.locality = e.target.value}
                    className="border px-2 py-1"
                  />
                </td>

                <td className="flex gap-2 justify-center">

                  <a href={`${BASE_URL}/${p.photo}`} target="_blank">
                    <button className="btn">Photo</button>
                  </a>

                  {p.passport_file && (
                    <a href={`${BASE_URL}/${p.passport_file}`} target="_blank">
                      <button className="btn">Passport</button>
                    </a>
                  )}

                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => uploadVisa(e.target.files[0], p.participant_id)}
                  />

                  <button onClick={() => updateDetails(p)}>
                    Save
                  </button>

                </td>

              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TeamMemberDashboard;