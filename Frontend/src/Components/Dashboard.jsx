import React from "react";
import { useAuth } from "../context/AuthContext";

// Import all specific dashboards
import ParticipantDashboard from "./Participant/ParticipantDashboard";
import AdminDashboard from "./Admin/AdminDashboard";
import VisaTeamLeadDashboard from "./VisaTeamLead/VisaTeamLeadDashboard";
import VisaTeamMemberDashboard from "./VisaTeamMember/VisaTeamMemberDashboard";

const Dashboard = () => {
  const { user } = useAuth();
  if (!user) return <p>Loading...</p>;
  console.log(user);

  const renderDashboard = () => {
    // Normalize properties for safe comparison
    const role = user.role ? user.role : null;
    const team = user.team ? user.team : null;

    // 1. High-Level Admin Check
    if (role === "Admin") {
      return <AdminDashboard />;
    }

    if (role === "participant") {
      return <ParticipantDashboard />;
    }

    // ✅ TEAM LEADS
    if (role === "Team Lead" && team === "Visa") {
      return <VisaTeamLeadDashboard />;
    }

    // if (role === "Team Lead" && team === "travel") {
    //   return <TravelLeadDashboard />;
    // }

    // if (role === "Team Lead" && team === "accomodation") {
    //   return <AccommodationLeadDashboard />;
    // }

    // // ✅ TEAM MEMBERS
    if (role === "Team Member" && team === "Visa") {
      return <VisaTeamMemberDashboard />;
    }

    // if (role === "Team Member" && team === "travel") {
    //   return <TravelDashboard />;
    // }

    // if (role === "Team Member" && team === "accomodation") {
    //   return <AccommodationDashboard />;
    // }
  };

  return <main className="">{renderDashboard()}</main>;
};

export default Dashboard;
