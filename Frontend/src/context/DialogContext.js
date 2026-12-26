import { createContext, useContext } from "react";

export const DialogContext = createContext(null);

export const useDialog = () => {
  const context = useContext(DialogContext);

  if (!context) {
    throw new Error("useDialog must be used inside DialogProvider");
  }

  return context;
};
