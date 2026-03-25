import React, { useEffect, useState } from "react";

const BASE_URL = import.meta.env.VITE_BACKEND_URL;

const TeamLeadDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [members, setMembers] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [unassigned, setUnassigned] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const [pRes, mRes, uRes] = await Promise.all([
          fetch(`${BASE_URL}/lead/profile`, { credentials: "include" }),
          fetch(`${BASE_URL}/lead/members`, { credentials: "include" }),
          fetch(`${BASE_URL}/lead/unassigned`, { credentials: "include" }),
        ]);

        if (pRes.ok) {
          const data = await pRes.json();
          console.log("PROFILE:", data);
          setProfile(data);
        } else {
          console.error("PROFILE FAILED", pRes.status);
        }

        if (mRes.ok) {
          const data = await mRes.json();
          console.log("MEMBERS:", data);
          setMembers(data);
        } else {
          console.error("MEMBERS FAILED", mRes.status);
        }

        if (uRes.ok) {
          const data = await uRes.json();
          console.log("UNASSIGNED:", data);
          setUnassigned(data);
        } else {
          console.error("UNASSIGNED FAILED", uRes.status);
        }

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    init();
  }, []);

  const loadMemberParticipants = async (id) => {
    setSelectedMember(id);

    const res = await fetch(
      `${BASE_URL}/lead/member/${id}/participants`,
      { credentials: "include" }
    );

    const data = await res.json();
    setParticipants(data);
  };

  const assignParticipant = async (participantId, memberId) => {
    const formData = new FormData();
    formData.append("participant_id", participantId);
    formData.append("member_id", memberId);

    const res = await fetch(`${BASE_URL}/lead/assign`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    if (res.ok) {
      alert("Assigned!");
      setUnassigned((prev) =>
        prev.filter((p) => p.participant_id !== participantId)
      );

      if (selectedMember === memberId) {
        loadMemberParticipants(memberId);
      }
    }
  };

  if (loading) return <p className="p-6">Loading...</p>;

  return (
    <div className="p-6 bg-slate-50 min-h-screen">

      {/* PROFILE */}
      <div className="bg-white p-6 rounded-xl shadow mb-6 flex items-center gap-4">
        {profile && (
          <img
            src={`${BASE_URL}/${profile.photo}`}
            className="w-16 h-16 rounded-full"
          />
        )}
        <div>
          <h2 className="text-xl font-bold">{profile?.name}</h2>
          <p className="text-sm text-slate-500">{profile?.email}</p>
        </div>
      </div>

      {/* MEMBERS */}
      <h2 className="text-lg font-semibold mb-3">Team Members</h2>

      <div className="grid md:grid-cols-3 gap-4 mb-6">
        {members.map((m) => (
          <div
            key={m.id}
            onClick={() => loadMemberParticipants(m.id)}
            className={`p-4 bg-white rounded-xl shadow cursor-pointer ${
              selectedMember === m.id ? "border-2 border-blue-500" : ""
            }`}
          >
            <img
              src={`${BASE_URL}/${m.photo}`}
              className="w-12 h-12 rounded-full mb-2"
            />
            <h3 className="font-semibold">{m.name}</h3>
          </div>
        ))}
      </div>

      {/* PARTICIPANTS */}
      {selectedMember && (
        <>
          <h2 className="text-lg font-semibold mb-3">Assigned Participants</h2>

          <div className="bg-white rounded-xl shadow overflow-hidden mb-6">
            <table className="w-full text-sm">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-3">Badge</th>
                  <th>Name</th>
                  <th>Visa Status</th>
                </tr>
              </thead>

              <tbody>
                {participants.map((p) => (
                  <tr key={p.participant_id} className="border-t text-center">
                    <td>{p.badge_id}</td>
                    <td>{p.name}</td>
                    <td>{p.visa_status || "Pending"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ALLOCATION */}
      <h2 className="text-lg font-semibold mb-3">Participant Allocation</h2>

      <div className="bg-white p-4 rounded-xl shadow">
        {unassigned.map((p) => (
          <div
            key={p.participant_id}
            className="flex justify-between items-center border-b py-2"
          >
            <span>
              {p.name} ({p.badge_id})
            </span>

            <select
              onChange={(e) =>
                assignParticipant(p.participant_id, e.target.value)
              }
              className="border px-2 py-1 rounded"
            >
              <option>Select Member</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TeamLeadDashboard;