import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

const BASE_URL = import.meta.env.VITE_BACKEND_URL;

const MemberParticipants = () => {
  const { id } = useParams();
  const [participants, setParticipants] = useState([]);

  const fetchData = async () => {
    const res = await fetch(
      `${BASE_URL}/admin/teams/visa/member/${id}`,
      { credentials: "include" }
    );
    const data = await res.json();
    setParticipants(data);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleVisaUpload = async (e, participantId) => {
    const file = e.target.files[0];

    if (!file || file.type !== "application/pdf") {
      alert("Only PDF allowed");
      return;
    }

    const formData = new FormData();
    formData.append("participant_id", participantId);
    formData.append("visaFile", file);

    const res = await fetch(`${BASE_URL}/admin/upload-visa`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    if (res.ok) {
      alert("Visa uploaded!");
      fetchData(); // 🔥 refresh without reload
    }
  };

  return (
<div className="grid gap-4">
  {participants.map((p) => (
    <div className="bg-white p-5 rounded-xl shadow flex justify-between items-center">
      
      {/* LEFT */}
      <div className="flex items-center gap-4">
        <img
          src={`${BASE_URL}/${p.photo}`}
          className="w-12 h-12 rounded-full"
        />
        <div>
          <h3 className="font-semibold">{p.name}</h3>
          <p className="text-xs text-slate-500">{p.badge_id}</p>
        </div>
      </div>

      {/* RIGHT ACTIONS */}
      <div className="flex gap-2 items-center">

        <a
          href={`${BASE_URL}/admin/download-photo/${p.photo.split("/").pop()}`}
          target="_blank"
        >
          <button className="btn">Photo</button>
        </a>

        {p.passport_file && (
          <a
            href={`${BASE_URL}/admin/download-passport/${p.passport_file.split("/").pop()}`}
            target="_blank"
          >
            <button className="btn">Passport</button>
          </a>
        )}

        {p.visa_file ? (
          <a
            href={`${BASE_URL}/admin/download-visa/${p.visa_file.split("/").pop()}`}
            target="_blank"
          >
            <button className="bg-green-500 text-white px-3 py-1 rounded">
              Visa
            </button>
          </a>
        ) : (
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => handleVisaUpload(e, p.participant_id)}
          />
        )}
      </div>
    </div>
  ))}
</div>
  );
};

export default MemberParticipants;