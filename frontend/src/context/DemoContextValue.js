import { createContext, useContext } from "react";

export const DemoContext = createContext(null);

export function useDemoApplications() {
  return useContext(DemoContext);
}
