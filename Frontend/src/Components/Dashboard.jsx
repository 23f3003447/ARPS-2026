import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";

import ParticipantDashboard from "./Participant/ParticipantDashboard";
import AdminDashboard from "./Admin/AdminDashboard";
import VisaTeamLeadDashboard from "./VisaTeamLead/VisaTeamLeadDashboard";
import VisaTeamMemberDashboard from "./VisaTeamMember/VisaTeamMemberDashboard";

// import RoleSelectionModal from "../components/RoleSelectionModal";

const Dashboard = () => {
  const { user, setUser } = useAuth();

  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (user && Array.isArray(user.role)) {
      setShowModal(true);
    }
  }, [user]);

  if (!user) return <p>Loading...</p>;

  const handleRoleSelect = (selectedRole) => {
    setUser({
      ...user,
      role: selectedRole,
      team: ["participant", "Admin", "Master"].includes(selectedRole)
        ? null
        : user.team,
    });

    setShowModal(false);
  };

  const renderDashboard = () => {
    const role = user.role;
    const team = user.team;
    // if (role === "Team Lead") {
    //   return (
    //     <div className="min-h-screen bg-slate-50 p-6">
    //       <div className="max-w-5xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
    //         <h1 className="text-2xl font-bold text-slate-900">
    //           {team || "Team"} Lead Dashboard
    //         </h1>

    //         <p className="mt-3 text-slate-600">
    //           You have been assigned as the Team Lead for {team || "your team"}.
    //         </p>

    //         <p className="mt-2 text-sm text-slate-500">
    //           Your team management modules will be available once they are
    //           implemented.
    //         </p>
    //       </div>
    //     </div>
    //   );
    // }

    // ✅ ADMIN
    if (role === "Master" || role === "Admin") {
      return <AdminDashboard />;
    }

    // ✅ PARTICIPANT
    if (role === "participant") {
      return <ParticipantDashboard />;
    }

    // ✅ TEAM LEAD
    if (role === "Team Lead" && team === "Visa") {
      return <VisaTeamLeadDashboard />;
    }

    // ✅ TEAM MEMBER
    if (role === "Team Member" && team === "Visa") {
      return <VisaTeamMemberDashboard />;
    }

    return <p>No dashboard available</p>;
  };

  return (
    <main>
      {/* 🔥 ROLE SELECTION MODAL */}
      {showModal && (
        <RoleSelectionModal roles={user.role} onSelect={handleRoleSelect} />
      )}

      {/* DASHBOARD */}
      {!showModal && renderDashboard()}
    </main>
  );
};

const RoleSelectionModal = ({ roles, onSelect }) => {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-[350px] text-center animate-fadeIn">
        <h2 className="text-2xl font-semibold mb-6 text-gray-800">
          Select Your Role
        </h2>

        <div className="flex flex-col gap-3">
          {roles.map((role) => (
            <button
              key={role}
              onClick={() => onSelect(role)}
              className="w-full py-2 px-4 rounded-xl bg-blue-500 text-white font-medium
                         hover:bg-blue-600 transition duration-200
                         active:scale-95"
            >
              {role}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
