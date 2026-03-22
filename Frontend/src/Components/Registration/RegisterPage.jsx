import React, { useState } from "react";
import RoleSelectionModal from "../RoleSelectionModal"; // Adjust path as needed
import VyasthaRegistrationForm from "./VyasthaRegistrationForm";
import ParticipantRegistrationForm from "./ParticipantRegistrationForm";

const RegisterPage = () => {
  const [userRole, setUserRole] = useState(null);

  const handleRoleSelect = (role) => {
    setUserRole(role);
  };

  return (
    <>
      {!userRole && <RoleSelectionModal onSelect={handleRoleSelect} />}

      {userRole === "karyakarta" && <VyasthaRegistrationForm />}
      {userRole === "participant" && <ParticipantRegistrationForm />}
    </>
  );
};

export default RegisterPage;
