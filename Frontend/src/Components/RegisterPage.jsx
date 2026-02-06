import React, { useState } from "react";
import RoleSelectionModal from "./RoleSelectionModal"; // Adjust path as needed
import KaryakartaRegistrationForm from "./KaryakartaRegistrationForm";
import ParticipantRegistrationForm from "./ParticipantRegistrationForm";

const RegisterPage = () => {
  // State to track the selected role
  // null = no selection yet (show modal)
  // 'participant' or 'karyakarta' = selection made (show form)
  const [userRole, setUserRole] = useState(null);

  const handleRoleSelect = (role) => {
    setUserRole(role);
  };

  return (
    <>
      {/* CONDITIONAL RENDERING LOGIC */}

      {/* 1. If no role is selected, show the Modal */}
      {!userRole && <RoleSelectionModal onSelect={handleRoleSelect} />}

      {/* 2. If a role IS selected, show the Form and pass the role down */}
      {userRole === "karyakarta" && <KaryakartaRegistrationForm />}
      {userRole === "participant" && <ParticipantRegistrationForm />}
    </>
  );
};

export default RegisterPage;
