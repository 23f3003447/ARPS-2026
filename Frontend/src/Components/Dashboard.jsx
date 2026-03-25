import React from "react";
import { useAuth } from "../context/AuthContext";

// Import all specific dashboards
import ParticipantDashboard from "./Participant/ParticipantDashboard";
import AdminDashboard from "./AdminDashboard"
import TeamLeadDashboard from "./TeamLeadDashboard";
import TeamMemberDashboard from "./TeamMemberDashboard";

const Dashboard = () => {
  const { user } = useAuth();
console.log(user)
  if (!user) return <p>Loading...</p>;

  const renderDashboard = () => {
    // Normalize properties for safe comparison
    const role = user.role?.toLowerCase();
    const team = user.team?.toLowerCase();

    // 1. High-Level Admin Check
    if (role === "admin") {
      return <AdminDashboard />;
    }

    if (role === "participant") {
      return <ParticipantDashboard />;
    }

    // ✅ TEAM LEADS
    if (role === "team lead" && team === "visa") {
      return <TeamLeadDashboard />;
    }

    // if (role === "Team Lead" && team === "travel") {
    //   return <TravelLeadDashboard />;
    // }

    // if (role === "Team Lead" && team === "accomodation") {
    //   return <AccommodationLeadDashboard />;
    // }

    // // ✅ TEAM MEMBERS
    if (role === "team member" && team === "visa") {
      return <TeamMemberDashboard />;
    }

    // if (role === "Team Member" && team === "travel") {
    //   return <TravelDashboard />;
    // }

    // if (role === "Team Member" && team === "accomodation") {
    //   return <AccommodationDashboard />;
    // }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <main className="flex-1 p-8">{renderDashboard()}</main>
    </div>
  );
};

export default Dashboard;
