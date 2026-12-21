import type { ReactNode } from "react";
import { ContourPad } from "@/components/melody-diffuser/ContourPad";
import { OttoRiver } from "./OttoRiver";

/**
 * Projects with something live to show on the home page. Any project not
 * listed here shows the `media` from its entry in lib/projects.ts.
 */
export const VISUALS: Record<string, ReactNode> = {
  "melody-diffuser": <ContourPad />,
  otto: <OttoRiver />,
};
