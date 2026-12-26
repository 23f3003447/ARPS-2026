import { useEffect } from "react";
import { useAuth } from "../context/AuthContext";

import ParticipantDashboard from "./Participant/ParticipantDashboard";
import AdminDashboard from "./Admin/AdminDashboard";
import VisaTeamLeadDashboard from "./VisaTeamLead/VisaTeamLeadDashboard";
import VisaTeamMemberDashboard from "./VisaTeamMember/VisaTeamMemberDashboard";

const Dashboard = () => {
  const { user, switchRole } = useAuth();

  // ==========================================
  // AUTOMATIC ROLE SELECTION
  // ==========================================

  useEffect(() => {
    if (!user || !Array.isArray(user.role)) {
      return;
    }

    // Prioritize the volunteer role.

    const preferredRole =
      user.role.find((role) => role === "Team Lead") ||
      user.role.find((role) => role === "Team Member") ||
      user.role.find((role) => role !== "participant") ||
      user.role[0];

    if (preferredRole) {
      switchRole(preferredRole);
    }
  }, [user, switchRole]);

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (!user || Array.isArray(user.role)) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-blue-100 border-t-blue-600 animate-spin" />

          <p className="text-sm text-slate-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const role = user.role;
  const team = user.team;

  // ==========================================
  // MASTER AND ADMIN
  // ==========================================

  if (role === "Master" || role === "Admin") {
    return <AdminDashboard />;
  }

  // ==========================================
  // PARTICIPANT
  // ==========================================

  if (role === "participant") {
    return <ParticipantDashboard />;
  }

  // ==========================================
  // VISA TEAM LEAD
  // ==========================================

  if (role === "Team Lead" && team === "Visa") {
    return <VisaTeamLeadDashboard />;
  }

  // ==========================================
  // VISA TEAM MEMBER
  // ==========================================

  if (role === "Team Member" && team === "Visa") {
    return <VisaTeamMemberDashboard />;
  }

  // ==========================================
  // FALLBACK
  // ==========================================

  return (
    <div className="p-8 text-center text-sm text-slate-500">
      No dashboard available for this role.
    </div>
  );
};

export default Dashboard;
