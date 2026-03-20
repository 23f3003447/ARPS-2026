import React from "react";
import { useParams } from "react-router-dom";
import VisaDepartmentDashboard from "./VisaDepartmentDashboard";

const TeamMemberUsers = () => {
  const { memberId } = useParams();

  // Later: fetch users using memberId

  return <VisaDepartmentDashboard />;
};

export default TeamMemberUsers;
